# `protocols`

Contracts between agents — the only shared **data shapes** (keep stable).

## Now (V1)

| File | Purpose |
|------|---------|
| `intents.py` | Modes + intents (`advise` \| `critique` \| `evolve` \| `repair` \| `clarify` \| `other`); normalize helpers (V1.3) |
| `advice.py` | Advisor / critic report shapes |
| `proposals.py` | ArchitectProposal / GraphPatch-aligned types (fill in V1.4) |

Modes are orthogonal to **context flows** (A board / B greenfield / C codebase / D chat) — see `ARCHITECTURE.md` §2.3.

Align with `@triegma/shared` (`ArchitectureGraph`, `GraphPatch`, future `DecisionStep` for Guided Build) as you harden schemas.

## Future

- Versioned protocol (`v1`, `v2`) for API compatibility
- **Backend:** OpenAPI / protobuf generated from these shapes
- **Frontend:** TypeScript types from shared package, not Python imports
