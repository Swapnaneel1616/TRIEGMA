/**
 * Merge synthetic Architect SFT + external spice into final train/val SFT (streaming).
 *   node ai/agent/eval/merge-finetune-corpus.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.join(__dirname, 'datasets', 'architect')
const EXT_CAP = Number(process.env.EXT_MERGE_CAP || 25000)

async function* iterJsonl(file) {
  if (!fs.existsSync(file)) return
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
      /* skip */
    }
  }
}

function stripMeta(row) {
  const { meta, ...rest } = row
  return rest
}

async function main() {
  const trainPath = path.join(outDir, 'train.merged.sft.jsonl')
  const valPath = path.join(outDir, 'val.merged.sft.jsonl')
  const trainFd = fs.openSync(trainPath, 'w')
  const valFd = fs.openSync(valPath, 'w')

  let syntheticTrain = 0
  let syntheticVal = 0
  let externalTrain = 0
  let externalVal = 0
  let externalSeen = 0

  for await (const row of iterJsonl(path.join(outDir, 'train.sft.jsonl'))) {
    fs.writeSync(trainFd, JSON.stringify(row) + '\n')
    syntheticTrain++
  }
  for await (const row of iterJsonl(path.join(outDir, 'val.sft.jsonl'))) {
    fs.writeSync(valFd, JSON.stringify(row) + '\n')
    syntheticVal++
  }

  for await (const row of iterJsonl(path.join(outDir, 'external.sft.jsonl'))) {
    if (externalSeen >= EXT_CAP) break
    externalSeen++
    const hex = createHash('sha1').update(String(row.id)).digest('hex').slice(0, 2)
    const line = JSON.stringify(stripMeta(row)) + '\n'
    if (Number.parseInt(hex, 16) % 10 === 0) {
      fs.writeSync(valFd, line)
      externalVal++
    } else {
      fs.writeSync(trainFd, line)
      externalTrain++
    }
  }

  fs.closeSync(trainFd)
  fs.closeSync(valFd)

  const stats = {
    generatedAt: new Date().toISOString(),
    syntheticTrain,
    syntheticVal,
    externalTotal: externalSeen,
    externalTrain,
    externalVal,
    mergedTrain: syntheticTrain + externalTrain,
    mergedVal: syntheticVal + externalVal,
    extCap: EXT_CAP,
    paths: { train: trainPath, val: valPath },
    cerberusCopy: [
      'train.merged.sft.jsonl',
      'val.merged.sft.jsonl',
      'stats.json',
      'external.stats.json',
      'merged.stats.json',
    ],
  }
  fs.writeFileSync(path.join(outDir, 'merged.stats.json'), JSON.stringify(stats, null, 2))
  console.log(JSON.stringify(stats, null, 2))
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
