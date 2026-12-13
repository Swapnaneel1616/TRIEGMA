# `protocols`

Contracts between agents — the only shared **data shapes** (keep stable).

## Now (V1)

| File | Purpose |
|------|---------|
| `intents.py` | `advise` \| `critique` \| `evolve` \| `repair` |
| `advice.py` | Advisor / critic report shapes |
| `proposals.py` | ArchitectProposal / GraphPatch-aligned types (fill in V1.4) |

Align with `@triegma/shared` (`ArchitectureGraph`, `GraphPatch`) as you harden schemas.

## Future

- Versioned protocol (`v1`, `v2`) for API compatibility
- **Backend:** OpenAPI / protobuf generated from these shapes
- **Frontend:** TypeScript types from shared package, not Python imports
