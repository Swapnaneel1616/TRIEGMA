# `tools`

Deterministic helpers (no LLM). Prefer these for anything that must be correct.

## Now (V1)

| File | Purpose |
|------|---------|
| `graph_digest.py` | Compress board → inventory / gaps (V1.2) |
| `patch_validator.py` | Dry-apply GraphPatches on a copy (V1.4) |

## Future

- Cost / latency estimators, catalog lookup
- **Backend:** same tools in workers
- **Frontend:** may call a subset via API for client-side preview dry-runs
