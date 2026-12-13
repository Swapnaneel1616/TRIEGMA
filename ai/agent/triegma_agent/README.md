# `triegma_agent`

Modular **multi-agent** Python package for Triegma (microservice-style boundaries, one process in V1).

**Pattern:** Orchestrator–worker LangGraph + intent router + generator–judge + tool validation.

Full design (patterns, methods, V1–V5): [`../../ARCHITECTURE.md`](../../ARCHITECTURE.md).

## Layout

| Package | Role |
|---------|------|
| [`foundation/`](./foundation/README.md) | State, config, `models.yaml` |
| [`protocols/`](./protocols/README.md) | Shared schemas between agents |
| [`engine/`](./engine/README.md) | LangGraph graph + routing |
| [`agents/`](./agents/README.md) | Specialist agents |
| [`adapters/`](./adapters/README.md) | OpenAI, LangSmith, cache |
| [`tools/`](./tools/README.md) | Deterministic helpers |
| [`security/`](./security/README.md) | Guardrails / redact |
| [`strategy/`](./strategy/README.md) | Complexity → model tier |
| [`memory/`](./memory/README.md) | Long-term memory (V2+) |
| [`scenarios/`](./scenarios/README.md) | Fixtures + evals |
| `forge.py` | CLI entrypoint |

## V1 modes

`advise` · `critique` · `evolve` · `repair`

## Rules

1. Agents never call OpenAI directly — only via `adapters/`.
2. Agents do not import each other — only shared state via `engine/`.
3. Patches never auto-apply to the user board.
4. Keep model IDs in `foundation/models.yaml` (update when providers ship new ones).

## Run

```powershell
cd ai/agent
.\.venv\Scripts\Activate.ps1
python -m triegma_agent.forge "What's better for this design?"
```

## Frontend / backend later

- **Frontend:** consumes JSON `{ user_reply, advice?, proposal?, usage, run_id }`.
- **Backend:** hosts or proxies this package; Go API can wrap HTTP later.
