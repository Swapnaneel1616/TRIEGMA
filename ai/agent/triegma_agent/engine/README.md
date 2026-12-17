# `engine`

Orchestration layer — owns control flow, not domain advice.

## Now (V1)

| File | Purpose |
|------|---------|
| `graph.py` | LangGraph `StateGraph` (nodes + edges) |
| `router.py` | Intent + context-path helpers (`has_board`, mode → next node) |

### Context paths (do not always call Librarian)

| Flow | Condition | Path |
|------|-----------|------|
| **A — Board-grounded** | `len(nodes) > 0` | `intake → librarian → critic \| advisor → explainer` |
| **B — Greenfield / build** | Empty or missing board + design ask | `intake → advisor` (later `guided_build` / architect) → `explainer` |
| **D — Chat** | `intent == other` | `intake → explainer` |
| **C — Codebase → diagram** | Uploaded repo (V2+) | `intake → repo_librarian → architect → explainer` |

**Rule:** Board Librarian runs **only** on Flow A. Do not digest empty boards. Codebase upload is a different edge (not `graph_digest`).

### History

- **V1.1:** linear `intake → advisor → explainer`
- **V1.2:** grounded advise with optional `--graph` (bridge; librarian may still be linear)
- **V1.3+:** conditional edges for Flows A / B / D + Critic

Full design: [`../../../ARCHITECTURE.md`](../../../ARCHITECTURE.md) §2.3.

## Future

- Checkpoints / HITL interrupts for Guided Build (V2)
- Streaming events to the client (V2)
- **Backend:** run graph in worker processes / queue
- **Frontend:** subscribe to run progress via SSE/WebSocket
