# `adapters`

External I/O boundary — **only** place that talks to OpenAI / LangSmith / disk cache.

> This is application code. It is **not** ignored by git (unlike ML LoRA “adapter” weight dumps under train outputs).

## Now (V1)

| File | Purpose |
|------|---------|
| `llm.py` | `init_chat_model` / chat helper + usage records + LangSmith metadata |
| `cache.py` | Exact/semantic cache (V1.6) |
| `langsmith_meta.py` | Trace tags/helpers (optional) |

## Future

- Extra providers (failover) in V5
- **Backend:** inject credentials from secret manager, not local `.env`
- **Frontend:** never holds the OpenAI key; always calls your API
