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

## Run (later)

```bash
cd server/api
# npm install && npm run dev
```
