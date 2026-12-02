# Legacy paths

These folders were used before the Client / Server / AI split. Prefer:

| Old | New |
|-----|-----|
| `apps/web`, `web/` | `client/` |
| `services/api`, `services/workers` | `server/api`, `server/workers` |
| `services/agent` | `ai/agent` |

You can delete `apps/`, `web/`, and `services/` once `client` runs cleanly.
