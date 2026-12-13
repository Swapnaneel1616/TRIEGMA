/**
 * Stratified sample for hours-scale Cerberus QLoRA (not full ~140k merge).
 *
 * Targets (override with env):
 *   CURATE_TRAIN=10000  CURATE_VAL=1000
 *   CURATE_EVOLVE / CURATE_INTERVIEW / CURATE_CRITIQUE / CURATE_EXTERNAL
 *   CURATE_SEED=42
 *
 * Reads:  train.sft.jsonl, val.sft.jsonl, external.sft.jsonl
 * Writes: train.curated.sft.jsonl, val.curated.sft.jsonl, curated.stats.json
 *
 *   node ai/agent/eval/curate-finetune-corpus.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.join(__dirname, 'datasets', 'architect')

const SEED = Number(process.env.CURATE_SEED || 42)
const TRAIN_TOTAL = Number(process.env.CURATE_TRAIN || 10000)
const VAL_TOTAL = Number(process.env.CURATE_VAL || 1000)

/** Default mix ≈ 35% evolve / 30% interview / 25% critique / 10% external */
const TRAIN_QUOTAS = {
  evolve: Number(process.env.CURATE_EVOLVE || Math.round(TRAIN_TOTAL * 0.35)),
  interview: Number(process.env.CURATE_INTERVIEW || Math.round(TRAIN_TOTAL * 0.3)),
  critique: Number(process.env.CURATE_CRITIQUE || Math.round(TRAIN_TOTAL * 0.25)),
  external: Number(process.env.CURATE_EXTERNAL || Math.round(TRAIN_TOTAL * 0.1)),
}

const VAL_QUOTAS = {
  evolve: Math.max(1, Math.round(VAL_TOTAL * 0.35)),
  interview: Math.max(1, Math.round(VAL_TOTAL * 0.3)),
  critique: Math.max(1, Math.round(VAL_TOTAL * 0.25)),
  external: Math.max(1, Math.round(VAL_TOTAL * 0.1)),
}

/** Mulberry32 — deterministic RNG for reservoir ties */
function mulberry32(a) {
  return function rand() {
    let t = (a += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

async function* iterJsonl(file) {
  if (!fs.existsSync(file)) {
    throw new Error(`Missing file: ${file}`)
  }
  const rl = readline.createInterface({
    input: fs.createReadStream(file, { encoding: 'utf8' }),
    crlfDelay: Infinity,
  })
  for await (const line of rl) {
    const t = line.trim()
    if (!t) continue
    try {
      yield JSON.parse(t)
    } catch {
      /* skip bad lines */
    }
  }
}

function modeFromSft(row) {
  try {
    const user = row.messages?.find((m) => m.role === 'user')
    if (!user?.content) return 'unknown'
    const parsed = JSON.parse(user.content)
    const m = parsed.mode
    if (m === 'evolve' || m === 'interview' || m === 'critique') return m
    return 'unknown'
  } catch {
    return 'unknown'
  }
}

function stripMeta(row) {
  const { meta, ...rest } = row
  return rest
}

/** Classic reservoir sample of size k */
function makeReservoir(k, rand) {
  const bucket = []
  let seen = 0
  return {
    get seen() {
      return seen
    },
    get items() {
      return bucket
    },
    push(item) {
      if (k <= 0) return
      seen++
      if (bucket.length < k) {
        bucket.push(item)
        return
      }
      const j = Math.floor(rand() * seen)
      if (j < k) bucket[j] = item
    },
  }
}

async function sampleSynthetic(file, quotas, rand) {
  const reservoirs = {
    evolve: makeReservoir(quotas.evolve, rand),
    interview: makeReservoir(quotas.interview, rand),
    critique: makeReservoir(quotas.critique, rand),
  }
  const scanned = { evolve: 0, interview: 0, critique: 0, unknown: 0 }

  for await (const row of iterJsonl(file)) {
    const mode = modeFromSft(row)
    if (!reservoirs[mode]) {
      scanned.unknown++
      continue
    }
    scanned[mode]++
    reservoirs[mode].push({ id: row.id, messages: row.messages })
  }

  return { reservoirs, scanned }
}

async function sampleExternal(file, k, rand) {
  const preferred = makeReservoir(k, rand)
  const fallback = makeReservoir(k, rand)
  let preferredSeen = 0
  let otherSeen = 0

  for await (const row of iterJsonl(file)) {
    const src = row.meta?.source || 'unknown'
    const clean = stripMeta(row)
    if (src === 'adr' || src === 'mermaid_filtered') {
      preferredSeen++
      preferred.push(clean)
    } else {
      otherSeen++
      fallback.push(clean)
    }
  }

  const out = preferred.items.slice()
  if (out.length < k) {
    for (const item of fallback.items) {
      if (out.length >= k) break
      out.push(item)
    }
  }
  return { items: out, preferredSeen, otherSeen }
}

function shuffle(arr, rand) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function writeJsonl(file, rows) {
  const fd = fs.openSync(file, 'w')
  for (const row of rows) {
    fs.writeSync(fd, JSON.stringify(row) + '\n')
  }
  fs.closeSync(fd)
}

async function main() {
  const rand = mulberry32(SEED)
  console.log('Curating hours-scale SFT…')
  console.log('Train quotas', TRAIN_QUOTAS)
  console.log('Val quotas', VAL_QUOTAS)

  const trainSyn = await sampleSynthetic(
    path.join(outDir, 'train.sft.jsonl'),
    TRAIN_QUOTAS,
    rand,
  )
  const valSyn = await sampleSynthetic(
    path.join(outDir, 'val.sft.jsonl'),
    VAL_QUOTAS,
    rand,
  )

  const trainExt = await sampleExternal(
    path.join(outDir, 'external.sft.jsonl'),
    TRAIN_QUOTAS.external,
    rand,
  )
  const valExt = await sampleExternal(
    path.join(outDir, 'external.sft.jsonl'),
    VAL_QUOTAS.external,
    rand,
  )

  // Avoid val external overlapping train external by id when possible
  const trainExtIds = new Set(trainExt.items.map((r) => r.id))
  const valExtFiltered = valExt.items.filter((r) => !trainExtIds.has(r.id))
  while (valExtFiltered.length < VAL_QUOTAS.external && valExt.items.length) {
    const extra = valExt.items.find((r) => !valExtFiltered.includes(r))
    if (!extra) break
    valExtFiltered.push(extra)
  }

  const trainRows = shuffle(
    [
      ...trainSyn.reservoirs.evolve.items,
      ...trainSyn.reservoirs.interview.items,
      ...trainSyn.reservoirs.critique.items,
      ...trainExt.items,
    ],
    rand,
  )
  const valRows = shuffle(
    [
      ...valSyn.reservoirs.evolve.items,
      ...valSyn.reservoirs.interview.items,
      ...valSyn.reservoirs.critique.items,
      ...valExtFiltered.slice(0, VAL_QUOTAS.external),
    ],
    rand,
  )

  const trainPath = path.join(outDir, 'train.curated.sft.jsonl')
  const valPath = path.join(outDir, 'val.curated.sft.jsonl')
  writeJsonl(trainPath, trainRows)
  writeJsonl(valPath, valRows)

  const countModes = (rows) => {
    const o = { evolve: 0, interview: 0, critique: 0, external: 0, unknown: 0 }
    for (const r of rows) {
      if (String(r.id || '').startsWith('ext_')) {
        o.external++
        continue
      }
      const m = modeFromSft(r)
      if (o[m] !== undefined) o[m]++
      else o.unknown++
    }
    return o
  }

  const stats = {
    generatedAt: new Date().toISOString(),
    seed: SEED,
    previousMerged: { train: 139143, val: 15810 },
    quotas: { train: TRAIN_QUOTAS, val: VAL_QUOTAS },
    scanned: { train: trainSyn.scanned, val: valSyn.scanned },
    externalScan: {
      trainPreferred: trainExt.preferredSeen,
      trainOther: trainExt.otherSeen,
      valPreferred: valExt.preferredSeen,
      valOther: valExt.otherSeen,
    },
    curatedTrain: trainRows.length,
    curatedVal: valRows.length,
    byModeTrain: countModes(trainRows),
    byModeVal: countModes(valRows),
    approxStepsAtEffBatch16: Math.ceil(trainRows.length / 16),
    recommended: {
      MODEL_ID: 'Qwen/Qwen3-8B',
      MAX_SEQ_LENGTH: 768,
      MAX_STEPS: 2000,
      NUM_EPOCHS: 1,
      note: 'MAX_STEPS caps wall time; ~10k/16 ≈ 625 steps/epoch',
    },
    paths: { train: trainPath, val: valPath },
    cerberusCopy: [
      'train.curated.sft.jsonl',
      'val.curated.sft.jsonl',
      'curated.stats.json',
    ],
  }

  fs.writeFileSync(path.join(outDir, 'curated.stats.json'), JSON.stringify(stats, null, 2))
  console.log(JSON.stringify(stats, null, 2))
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
