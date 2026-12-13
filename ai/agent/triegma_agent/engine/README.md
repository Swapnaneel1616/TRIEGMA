# `engine`

Orchestration layer — owns control flow, not domain advice.

## Now (V1)

| File | Purpose |
|------|---------|
| `graph.py` | LangGraph `StateGraph` (nodes + edges) |
| `router.py` | Intent / complexity branching helpers |

V1.1 graph: `intake → advisor → explainer`.  
Later: critic, architect, validator, guardrails, judge, revise loops.

## Future

- Checkpoints / HITL interrupts (V2)
- Streaming events to the client (V2)
- **Backend:** run graph in worker processes / queue
- **Frontend:** subscribe to run progress via SSE/WebSocket
