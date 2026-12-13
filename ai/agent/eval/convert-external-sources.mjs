/**
 * Convert external corpora → Triegma Architect SFT spice rows.
 * Run: node ai/agent/eval/convert-external-sources.mjs
 *
 * Writes: ai/agent/eval/datasets/architect/external.sft.jsonl
 *         ai/agent/eval/datasets/architect/external.stats.json
 */
import fs from 'node:fs'
import path from 'node:path'
import readline from 'node:readline'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '../../..')
const outDir = path.join(__dirname, 'datasets', 'architect')
const sourcesRoot = path.join(repoRoot, 'ai', 'datasets')

const MAX_ADR = Number(process.env.EXT_MAX_ADR || 8000)
const MAX_MERMAID = Number(process.env.EXT_MAX_MERMAID || 12000)
const MAX_AWESOME = Number(process.env.EXT_MAX_AWESOME || 2000)
const MAX_INSTRUCT = Number(process.env.EXT_MAX_INSTRUCT || 500)
const MAX_NODES = 22

function makeId(parts) {
  return createHash('sha1').update(parts.join('|')).digest('hex').slice(0, 16)
}

function sftRow(id, mode, userPayload, proposal) {
  return {
    id,
    messages: [
      {
        role: 'system',
        content:
          'You are Triegma Architect. Propose GraphPatch ops grounded in the board. Include concrete tradeoffs (chose/rejected/why). Never silently assume apply.',
      },
      {
        role: 'user',
        content: JSON.stringify({
          mode,
          ...userPayload,
          instruction:
            'Return ONLY valid JSON for ArchitectProposal: summary, rationale, tradeoffs, patches, risksCalledOut, alignmentToBrief, optional newVersionSuggestion. Prefer GraphPatch ops.',
        }),
      },
      { role: 'assistant', content: JSON.stringify(proposal) },
    ],
    meta: { source: userPayload.sourceTag },
  }
}

function tradeoffFromText(chose, rejected, why) {
  return [{ chose, rejected, why }]
}

async function* readJsonl(filePath) {
  if (!fs.existsSync(filePath)) return
  const rl = readline.createInterface({
    input: fs.createReadStream(filePath, { encoding: 'utf8' }),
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

function slugId(label, i) {
  const base = String(label)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 28)
  return `${base || 'node'}_${i}`
}

/** Extract compact nodes/edges from Mermaid flowchart text */
function mermaidToGraph(mermaid, maxNodes = MAX_NODES) {
  const nodes = new Map()
  const edges = []
  const lines = String(mermaid || '').split(/\r?\n/)

  const ensure = (rawId, label) => {
    const id = slugId(rawId, nodes.size)
    if (!nodes.has(rawId) && nodes.size < maxNodes) {
      const clean = (label || rawId).replace(/\\n/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 48)
      nodes.set(rawId, {
        id,
        label: clean,
        topic: /client|ui|mobile|web/i.test(clean)
          ? 'frontend'
          : /redis|cache|db|sql|postgres|cosmos|kafka|queue|s3|blob/i.test(clean)
            ? 'backend'
            : /cdn|dns|waf|gateway|alb|lb/i.test(clean)
              ? 'frontend'
              : 'backend',
      })
    }
    return nodes.get(rawId)
  }

  for (const line of lines) {
    const def =
      line.match(/^\s*([A-Za-z][\w]*)\s*\[\s*([^\]]+)\]/) ||
      line.match(/^\s*([A-Za-z][\w]*)\s*\(\[\s*([^\]]+)\]\)/) ||
      line.match(/^\s*([A-Za-z][\w]*)\s*\(\s*([^)]+)\)/)
    if (def) ensure(def[1], def[2])

    const edge = line.match(
      /([A-Za-z][\w]*)\s*(?:-->|---|==>|-\.-|==)\s*(?:\|[^|]*\|\s*)?([A-Za-z][\w]*)/,
    )
    if (edge) {
      const a = ensure(edge[1], edge[1])
      const b = ensure(edge[2], edge[2])
      if (a && b) {
        let kind = 'http'
        const mid = line.toLowerCase()
        if (/sql|db|cosmos|postgres/.test(mid)) kind = 'sql'
        else if (/cache|redis/.test(mid)) kind = 'cache'
        else if (/kafka|event|async|queue|publish/.test(mid)) kind = 'async'
        else if (/cdn|dns/.test(mid)) kind = 'cdn'
        else if (/store|s3|blob/.test(mid)) kind = 'store'
        edges.push({ source: a.id, target: b.id, label: kind })
      }
    }
  }

  const nodeList = [...nodes.values()]
  if (nodeList.length < 3 || nodeList.length > maxNodes) return null

  // layout
  const positioned = nodeList.map((n, i) => ({
    id: n.id,
    type: 'service',
    position: { x: 40 + (i % 5) * 180, y: 60 + Math.floor(i / 5) * 120 },
    data: {
      catalogId: n.id,
      label: n.label,
      category: n.topic,
      topic: n.topic,
      mono: true,
    },
  }))
  const edgeList = []
  const seen = new Set()
  for (const e of edges) {
    const k = `${e.source}|${e.target}|${e.label}`
    if (seen.has(k)) continue
    if (!positioned.find((n) => n.id === e.source) || !positioned.find((n) => n.id === e.target))
      continue
    seen.add(k)
    edgeList.push({
      id: `e-${e.source}-${e.target}-${edgeList.length}`,
      source: e.source,
      target: e.target,
      label: e.label,
    })
  }
  if (edgeList.length < 2) return null
  return { nodes: positioned, edges: edgeList }
}

function graphToPatches(graph) {
  const patches = []
  for (const n of graph.nodes) patches.push({ op: 'add_node', node: structuredClone(n) })
  for (const e of graph.edges) patches.push({ op: 'add_edge', edge: structuredClone(e) })
  return patches
}

function proposalShell({ summary, rationale, tradeoffs, patches, alignment }) {
  return {
    proposalId: `prop_${makeId([summary.slice(0, 40), String(patches.length)])}`,
    summary,
    rationale: Array.isArray(rationale) ? rationale : [rationale],
    tradeoffs,
    patches,
    risksCalledOut: ['External-sourced example — validate catalog ids before apply'],
    alignmentToBrief: alignment,
    newVersionSuggestion: {
      name: 'External design (AI)',
      description: summary.slice(0, 160),
      basedOnVersionId: 'external-empty',
    },
  }
}

async function convertAdr(rows) {
  const out = []
  const paths = [
    path.join(sourcesRoot, 'adr', 'adrs_parsed.jsonl'),
    path.join(sourcesRoot, 'adr', 'draft', 'train.jsonl'),
    path.join(sourcesRoot, 'adr', 'draft', 'val.jsonl'),
    path.join(sourcesRoot, 'adr', 'draft', 'test.jsonl'),
  ]
  for (const p of paths) {
    for await (const row of readJsonl(p)) {
      const context = row.context || row.Context || ''
      const decision = row.decision || row.Decision || ''
      const title = row.title || row.Title || 'ADR'
      if (!context || !decision || context.length < 40 || decision.length < 40) continue
      const id = `ext_adr_${makeId([title, context.slice(0, 80)])}`
      const tradeoffs = tradeoffFromText(
        decision.slice(0, 180),
        'Leave the decision undocumented / implicit in tribal knowledge',
        context.slice(0, 220),
      )
      // Tradeoff-only critique: empty patches not allowed — emit a no-op-safe documentation node pair tip via update-style rationale with minimal patches on empty board
      // Use a tiny "ADR note" node so GraphPatch remains valid.
      const noteId = `adr_note_${makeId([id]).slice(0, 8)}`
      const patches = [
        {
          op: 'add_node',
          node: {
            id: noteId,
            type: 'service',
            position: { x: 120, y: 120 },
            data: {
              catalogId: noteId,
              label: `ADR: ${String(title).slice(0, 40)}`,
              category: 'devops',
              topic: 'devops',
              badge: 'decision',
              mono: true,
            },
          },
        },
      ]
      const proposal = proposalShell({
        summary: `Capture architecture decision: ${String(title).slice(0, 80)}`,
        rationale: [
          'External ADR → Triegma tradeoff practice.',
          context.slice(0, 300),
          `Decision: ${decision.slice(0, 300)}`,
        ],
        tradeoffs,
        patches,
        alignment: ['Document decisions as first-class board context', 'Chose/rejected/why discipline'],
      })
      out.push(
        sftRow(
          id,
          'critique',
          {
            sourceTag: 'adr',
            brief: {
              problemStatement: `Architecture decision coaching. Context: ${context.slice(0, 500)}`,
              functionalRequirements: ['Document the decision on the board'],
              nonFunctionalRequirements: ['Traceability', 'Team alignment'],
              constraints: ['Prefer GraphPatch', 'Include tradeoffs'],
              targetTier: 'unspecified',
            },
            digest: { tierGuess: 'unspecified', nodes: [], edges: [], stats: {}, warnings: [] },
            nodes: [],
            edges: [],
          },
          proposal,
        ),
      )
      if (out.length >= MAX_ADR) return out
    }
  }
  return out
}

async function convertMermaid(rows) {
  const out = []
  const file = path.join(
    sourcesRoot,
    'architectures',
    'technical-architectures-large.sample-50k.jsonl',
  )
  for await (const row of readJsonl(file)) {
    const complexity = String(row.target_complexity || '')
    if (complexity === 'Enterprise') continue
    const n = Number(row.nodes || 0)
    if (n && (n > 40 || n < 3)) continue
    const graph = mermaidToGraph(row.mermaid, MAX_NODES)
    if (!graph) continue
    const patches = graphToPatches(graph)
    const domain = row.domain || 'Software'
    const style = row.style || 'Microservices'
    const cloud = row.cloud || 'AWS'
    const constraints = Array.isArray(row.constraints) ? row.constraints : []
    const id = `ext_mm_${makeId([String(row.id), domain, style])}`
    const proposal = proposalShell({
      summary: `${domain} ${style} architecture on ${cloud} (interview seed)`,
      rationale: [
        `Domain=${domain}; style=${style}; cloud=${cloud}.`,
        `Constraints: ${constraints.join('; ') || 'n/a'}`,
        'Converted from filtered Mermaid — keep Triegma-compact node count.',
      ],
      tradeoffs: tradeoffFromText(
        `Adopt ${style} topology for ${domain}`,
        'Monolith-everything or unfiltered enterprise soup',
        'Matches stated constraints while staying board-readable.',
      ),
      patches,
      alignment: constraints.slice(0, 3).map((c) => `Constraint: ${c}`),
    })
    out.push(
      sftRow(
        id,
        'interview',
        {
          sourceTag: 'mermaid_filtered',
          brief: {
            problemStatement: `Design a ${complexity || 'Small'} ${style} system for ${domain} on ${cloud}. Constraints: ${constraints.join('; ')}`,
            functionalRequirements: [`Support ${domain} workloads`],
            nonFunctionalRequirements: constraints.slice(0, 4),
            constraints: [`Target complexity ${complexity}`, 'Keep ≤22 nodes'],
            targetTier: /aws|azure|gcp|multi/i.test(cloud) ? 'cloud' : 'dockerized',
          },
          digest: {
            tierGuess: 'empty',
            nodes: [],
            edges: [],
            stats: { nodeCount: 0, edgeCount: 0 },
            warnings: [],
          },
          nodes: [],
          edges: [],
        },
        proposal,
      ),
    )
    if (out.length >= MAX_MERMAID) return out
  }
  return out
}

async function convertInstruct(rows) {
  const out = []
  const file = path.join(sourcesRoot, 'instruct', 'ai-system-design-instruct.jsonl')
  for await (const row of readJsonl(file)) {
    const q = row.question || ''
    const completion = row.completion || ''
    if (!q || completion.length < 200) continue
    // Extract a crude component list from markdown headings / backticks flow
    const comps = []
    const flow = completion.match(/Client[\s\S]{0,200}?Warehouse|API Gateway[\s\S]{0,120}?Cache/i)
    const labels = [
      'Client',
      'API Gateway',
      'Auth',
      'Orchestrator',
      'Feature Store',
      'Model Serving',
      'Redis Cache',
      'Kafka',
      'Object Store',
      'Warehouse',
    ]
    for (const lab of labels) {
      if (completion.toLowerCase().includes(lab.toLowerCase().split(' ')[0].toLowerCase())) {
        comps.push(lab)
      }
    }
    const uniq = [...new Set(comps)].slice(0, 10)
    if (uniq.length < 4) continue
    const nodes = uniq.map((label, i) => ({
      id: slugId(label, i),
      type: 'service',
      position: { x: 40 + (i % 5) * 180, y: 80 + Math.floor(i / 5) * 140 },
      data: {
        catalogId: slugId(label, i),
        label,
        category: /client/i.test(label) ? 'frontend' : 'backend',
        topic: /client/i.test(label) ? 'frontend' : 'backend',
        mono: true,
      },
    }))
    const edges = []
    for (let i = 0; i < nodes.length - 1; i++) {
      edges.push({
        id: `e-${nodes[i].id}-${nodes[i + 1].id}-${i}`,
        source: nodes[i].id,
        target: nodes[i + 1].id,
        label: /cache|redis/i.test(nodes[i + 1].data.label)
          ? 'cache'
          : /kafka|queue/i.test(nodes[i + 1].data.label)
            ? 'async'
            : 'http',
      })
    }
    const graph = { nodes, edges }
    const patches = graphToPatches(graph)
    const id = `ext_ins_${makeId([String(row.id || q.slice(0, 40))])}`
    const why = completion.match(/## 18\. Trade-offs[\s\S]{0,600}/)?.[0]?.slice(0, 280) ||
      'Balance latency, cost, and reliability for the stated QPS/SLO.'
    const proposal = proposalShell({
      summary: `Interview architecture for: ${q.slice(0, 100)}`,
      rationale: [
        'Derived from end-to-end system design instruct completion (components only).',
        q,
      ],
      tradeoffs: tradeoffFromText(
        'Layered gateway → orchestrator → serving/cache with async logging',
        'Single monolith process with no cache or admission control',
        why,
      ),
      patches,
      alignment: ['Match stated QPS/latency', 'Include failure modes in rationale'],
    })
    out.push(
      sftRow(
        id,
        'interview',
        {
          sourceTag: 'instruct',
          brief: {
            problemStatement: q,
            functionalRequirements: ['Serve inference/API requests', 'Observe and log'],
            nonFunctionalRequirements: ['Meet stated latency/QPS', 'Safe degradation'],
            constraints: ['Compact Triegma board', 'GraphPatch only'],
            targetTier: 'cloud',
          },
          digest: { tierGuess: 'empty', nodes: [], edges: [], stats: {}, warnings: [] },
          nodes: [],
          edges: [],
        },
        proposal,
      ),
    )
    if (out.length >= MAX_INSTRUCT) return out
  }
  return out
}

function parseAwesomeSolution(md, fileBase) {
  const title = (md.match(/^#\s+(.+)$/m) || [, fileBase])[1].trim()
  const fr = [...md.matchAll(/^- (.+)$/gm)]
    .map((m) => m[1])
    .filter((l) => !/auth/i.test(l))
    .slice(0, 6)
  const nfrSection = md.split(/## Non-functional requirements/i)[1]?.split(/## /)[0] || ''
  const nfr = [...nfrSection.matchAll(/^- (.+)$/gm)].map((m) => m[1].replace(/&lt;/g, '<')).slice(0, 8)
  const comps =
    [...(md.split(/### Components/i)[1]?.split(/## /)[0] || '').matchAll(/\*\*(.+?)\*\*/g)].map(
      (m) => m[1].trim(),
    ) || []
  const problem =
    (md.match(/^A .+?\.\s*$/m) || [, `Design ${title}`])[1] ||
    md.split('\n').find((l) => l && !l.startsWith('#') && !l.startsWith('<') && l.length > 40) ||
    `Design ${title}`
  return {
    title: title.replace(/^Design an?\s+/i, ''),
    problem: String(problem).slice(0, 300),
    fr: fr.length ? fr : ['Core user flows'],
    nfr: nfr.length ? nfr : ['Availability', 'Latency'],
    components: comps.slice(0, 12),
  }
}

function convertAwesome() {
  const out = []
  const dir = path.join(sourcesRoot, 'awesome', 'awesome-system-design-master', 'solutions')
  if (!fs.existsSync(dir)) return out
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'README.md')
  let para = 0
  for (const file of files) {
    const md = fs.readFileSync(path.join(dir, file), 'utf8')
    const parsed = parseAwesomeSolution(md, file.replace(/\.md$/, ''))
    if (parsed.components.length < 3) continue
    const nodes = parsed.components.map((label, i) => ({
      id: slugId(label, i),
      type: 'service',
      position: { x: 40 + (i % 4) * 200, y: 80 + Math.floor(i / 4) * 140 },
      data: {
        catalogId: slugId(label, i),
        label: label.slice(0, 48),
        category: /user|client|cdn/i.test(label) ? 'frontend' : 'backend',
        topic: /user|client|cdn/i.test(label) ? 'frontend' : 'backend',
        mono: true,
      },
    }))
    const edges = []
    for (let i = 0; i < nodes.length - 1; i++) {
      edges.push({
        id: `e-${nodes[i].id}-${nodes[i + 1].id}-${i}`,
        source: nodes[i].id,
        target: nodes[i + 1].id,
        label: /cache|redis/i.test(nodes[i + 1].data.label)
          ? 'cache'
          : /queue|kafka|worker/i.test(nodes[i + 1].data.label)
            ? 'async'
            : 'http',
      })
    }
    const graph = { nodes, edges }
    const patches = graphToPatches(graph)
    const paraphrases = [
      `Interview: ${parsed.problem}`,
      `Blank board — design ${parsed.title}. NFRs: ${parsed.nfr.slice(0, 3).join('; ')}`,
      `System design: ${parsed.title}. FR: ${parsed.fr.slice(0, 3).join('; ')}`,
      `TriegmaBot: seed ${parsed.title} cloud architecture from public solution notes.`,
      `From scratch ${parsed.title} with components grounded in known patterns.`,
    ]
    for (const brief of paraphrases) {
      const id = `ext_aw_${makeId([file, brief.slice(0, 60), String(para++)])}`
      const proposal = proposalShell({
        summary: `Design ${parsed.title}`,
        rationale: [parsed.problem, `Components from awesome-system-design: ${parsed.components.join(', ')}`],
        tradeoffs: tradeoffFromText(
          `Use ${parsed.components.slice(0, 3).join(' + ')} core path`,
          'Single-process toy architecture',
          parsed.nfr[0] || 'Meet stated non-functionals',
        ),
        patches,
        alignment: parsed.fr.slice(0, 3),
      })
      out.push(
        sftRow(
          id,
          'interview',
          {
            sourceTag: 'awesome_solutions',
            brief: {
              problemStatement: brief,
              functionalRequirements: parsed.fr,
              nonFunctionalRequirements: parsed.nfr,
              constraints: ['Compact board', 'Catalog-like names'],
              targetTier: 'cloud',
            },
            digest: { tierGuess: 'empty', nodes: [], edges: [], stats: {}, warnings: [] },
            nodes: [],
            edges: [],
          },
          proposal,
        ),
      )
      if (out.length >= MAX_AWESOME) return out
    }
  }

  // Primer solutions READMEs
  const primerRoot = path.join(
    sourcesRoot,
    'primer',
    'system-design-primer-master',
    'solutions',
    'system_design',
  )
  if (fs.existsSync(primerRoot)) {
    for (const dirName of fs.readdirSync(primerRoot)) {
      const readme = path.join(primerRoot, dirName, 'README.md')
      if (!fs.existsSync(readme)) continue
      const md = fs.readFileSync(readme, 'utf8')
      const title = dirName.replace(/_/g, ' ')
      const labels = [
        'Client',
        'Web Server',
        'App Server',
        'Cache',
        'Database',
        'Object Store',
        'Queue',
        'Worker',
      ].filter((l) => md.toLowerCase().includes(l.split(' ')[0].toLowerCase()))
      const use = labels.length >= 4 ? labels : ['Client', 'API', 'Cache', 'Database', 'CDN']
      const nodes = use.slice(0, 8).map((label, i) => ({
        id: slugId(label, i),
        type: 'service',
        position: { x: 40 + i * 160, y: 140 },
        data: {
          catalogId: slugId(label, i),
          label,
          category: /client|cdn|web/i.test(label) ? 'frontend' : 'backend',
          topic: /client|cdn|web/i.test(label) ? 'frontend' : 'backend',
          mono: true,
        },
      }))
      const edges = []
      for (let i = 0; i < nodes.length - 1; i++) {
        edges.push({
          id: `e-${nodes[i].id}-${nodes[i + 1].id}-${i}`,
          source: nodes[i].id,
          target: nodes[i + 1].id,
          label: /cache/i.test(nodes[i + 1].data.label)
            ? 'cache'
            : /queue|worker/i.test(nodes[i + 1].data.label)
              ? 'async'
              : 'http',
        })
      }
      const patches = graphToPatches({ nodes, edges })
      for (const brief of [
        `Primer interview: design ${title}`,
        `Blank board from System Design Primer — ${title}`,
        `Evolve discussion into a ${title} topology`,
      ]) {
        const id = `ext_pr_${makeId([dirName, brief])}`
        out.push(
          sftRow(
            id,
            'interview',
            {
              sourceTag: 'primer',
              brief: {
                problemStatement: brief,
                functionalRequirements: [`Core flows for ${title}`],
                nonFunctionalRequirements: ['Scale', 'Availability'],
                constraints: ['GraphPatch', 'Compact'],
                targetTier: 'cloud',
              },
              digest: { tierGuess: 'empty', nodes: [], edges: [], stats: {}, warnings: [] },
              nodes: [],
              edges: [],
            },
            proposalShell({
              summary: `Design ${title}`,
              rationale: [`Based on donnemartin/system-design-primer solutions/${dirName}`],
              tradeoffs: tradeoffFromText(
                'Layered web/app/cache/db (and queue when needed)',
                'Single SQLite process for all concerns',
                'Primer scaling path emphasizes separation of concerns.',
              ),
              patches,
              alignment: [`Primer solution: ${title}`],
            }),
          ),
        )
        if (out.length >= MAX_AWESOME) return out
      }
    }
  }
  return out
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true })
  const rows = []
  console.log('Converting ADR…')
  rows.push(...(await convertAdr()))
  console.log('Converting Mermaid sample…')
  rows.push(...(await convertMermaid()))
  console.log('Converting instruct…')
  rows.push(...(await convertInstruct()))
  console.log('Converting awesome + primer…')
  rows.push(...convertAwesome())

  const byId = new Map()
  for (const r of rows) byId.set(r.id, r)
  const unique = [...byId.values()]

  const outPath = path.join(outDir, 'external.sft.jsonl')
  fs.writeFileSync(outPath, unique.map((e) => JSON.stringify(e)).join('\n') + '\n')

  const stats = {
    generatedAt: new Date().toISOString(),
    total: unique.length,
    bySource: unique.reduce((o, r) => {
      const s = r.meta?.source || 'unknown'
      o[s] = (o[s] || 0) + 1
      return o
    }, {}),
    path: outPath,
    caps: { MAX_ADR, MAX_MERMAID, MAX_AWESOME, MAX_INSTRUCT, MAX_NODES },
  }
  fs.writeFileSync(path.join(outDir, 'external.stats.json'), JSON.stringify(stats, null, 2))
  console.log(JSON.stringify(stats, null, 2))
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
