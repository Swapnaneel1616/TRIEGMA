# `tools`

Deterministic helpers (no LLM). Prefer these for anything that must be correct.

## Board tools (Flow A only)

| File | Purpose |
|------|---------|
| `graph_digest.py` | Compress board → inventory / gaps. **Only invoked when the router selects Flow A (canvas has ≥1 node).** |
| `patch_validator.py` | Dry-apply GraphPatches on a copy (V1.4) |

### Rules

- Do **not** call `graph_digest` on empty boards or for “digest returned false” as a control-flow signal — **skip the Librarian edge** instead.
- Do **not** use `graph_digest` for codebase uploads — that belongs in a future `repo_*` tool + `repo_librarian` (Flow C).
- No version-name / “local vs cloud” tier guessing from user-defined version labels.

## Future

- Repo inventory helpers (Flow C)
- Cost / latency estimators, catalog lookup
- **Backend:** same tools in workers
- **Frontend:** may call a subset via API for client-side preview dry-runs
