# `foundation`

Shared primitives for the agent runtime.

## Now (V1)

| File | Purpose |
|------|---------|
| `state.py` | LangGraph `AgentState` (message, intent, advice, critique, graph, digest, digest_text, usage, …) |
| `config.py` | Load `ai/.env` + `models.yaml` |
| `models.yaml` | Model IDs (Luna / Sol / Astra) + per-node routes + optional pricing |

`graph` / `digest` / `digest_text` are used on **Flow A** (board attached). Empty or missing `graph` means skip board Librarian (Flows B/D).

## Future

- Feature flags per env (dev/staging/prod)
- Typed settings via Pydantic Settings
- **Backend:** same config shape for deployed Agent Server
- **Frontend:** does not import this package; only sees API DTOs
