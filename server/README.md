# Server

Backend for Triegma — HTTP API and background workers.

```text
server/
  api/       REST API (workspaces, auth later, graph persistence)
  workers/   Async jobs (exports, catalog refresh, notifications)
```

**Status:** stubs. The client still uses `localStorage` in v1.

## Planned API surface

| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/workspaces` | Create workspace |
| `GET` | `/workspaces` | List workspaces |
| `GET` | `/workspaces/:id` | Get workspace + versions |
| `PUT` | `/workspaces/:id` | Save graph / metadata |
| `DELETE` | `/workspaces/:id` | Delete workspace |

Shared contracts live in `packages/shared` (`Workspace`, `ArchitectureGraph`, …).

## AI touchpoints (future)

| When | What the server does |
|------|----------------------|
| **V1** | Not required for agent CLI |
| **V2+** | Persist workspaces; optionally proxy `POST /agent/run` to Python runtime |
| **V3–V4** | Auth, quotas, async jobs, audit of agent runs |
| **V5** | Org policies, multi-tenant isolation |

Agent implementation lives in [`../ai/agent/triegma_agent/`](../ai/agent/triegma_agent/). Roadmap: [`../ai/README.md`](../ai/README.md).

## Run (later)

```bash
cd server/api
# npm install && npm run dev
# Planned language direction: Go API — keep contracts aligned with @triegma/shared
```
