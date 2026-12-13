# @triegma/client

Vite + React + React Flow frontend for Triegma.

```bash
npm install
npm run dev
```

Shared types: `@triegma/shared` → `../packages/shared`.

See the [root README](../README.md) for monorepo overview.

## AI touchpoints (future)

| When | What the client does |
|------|----------------------|
| **V1** | No hard dependency — AI runs via CLI in `ai/agent` |
| **V2+** | TriegmaBot UI calls agent API with `{ message, graph, tier }` |
| **V2+** | Shows advice / critique; **Accept / Reject** applies `GraphPatch` locally |
| Never | Hold `OPENAI_API_KEY` in the browser |

See [`../ai/README.md`](../ai/README.md) for V1–V5 AI roadmap.
