# `agents`

Specialist workers. Each module = one responsibility (microservice-style).

## Roster

| Agent | Role | V1 step |
|-------|------|---------|
| `intake.py` | Classify intent + brief | V1.1 |
| `advisor.py` | What’s better / tradeoffs | V1.1 |
| `explainer.py` | User-facing reply | V1.1 |
| `librarian.py` | Graph digest | V1.2 |
| `critic.py` | Findings / risks | V1.3 |
| `architect.py` | GraphPatch proposals | V1.4 (add file if missing) |
| `judge.py` | LLM-as-judge rubric | V1.5 |

## Rules

- Call LLMs only through `adapters.llm`
- Read/write `foundation.state` fields only via return dicts for LangGraph
- No cross-imports between agent modules

## Future

- Interview agent, alternatives agent
- **Backend:** scale hot agents independently if split into services
- **Frontend:** maps agent outputs to bot UI sections (advice vs patches)
