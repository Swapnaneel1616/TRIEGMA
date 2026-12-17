# `agents`

Specialist workers. Each module = one responsibility (microservice-style).

## Roster

| Agent | Flow | Role | V1 step |
|-------|------|------|---------|
| `intake.py` | All | Classify intent + brief (front door) | V1.1 |
| `librarian.py` | **A only** | Board digest via `graph_digest` | V1.2 |
| `advisor.py` | A, B | What’s better / tradeoffs / greenfield | V1.1 |
| `explainer.py` | All | User-facing reply | V1.1 |
| `critic.py` | A (critique/repair) | Findings / risks | V1.3 |
| `architect.py` | A / B / C | GraphPatch proposals | V1.4 |
| `judge.py` | Post-proposal | LLM-as-judge rubric | V1.5 |
| `repo_librarian` (later) | **C only** | Codebase → inventory for diagram gen | V2+ |

## Rules

- Call LLMs only through `adapters.llm`
- Read/write `foundation.state` fields only via return dicts for LangGraph
- No cross-imports between agent modules
- **Librarian must not run** unless Flow A (`has_board`) was selected by the engine router

## Future

- Guided Build decision agent (Flow B HITL, V2)
- Interview agent, alternatives agent
- **Backend:** scale hot agents independently if split into services
- **Frontend:** maps agent outputs to bot UI sections (advice vs patches vs decision steps)
