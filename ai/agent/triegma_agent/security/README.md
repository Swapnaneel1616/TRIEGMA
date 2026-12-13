# `security`

Policy gates before user-visible output.

## Now (V1)

| File | Purpose |
|------|---------|
| `guardrails.py` | Schema / max patches / no silent apply (V1.4) |
| `redact.py` | Strip secrets from prompts/logs |

## Future

- Prompt-injection checks, PII policies, audit trail (V3+)
- **Backend:** enforce authz before runs; rate limits
- **Frontend:** never display raw secrets from model output
