# `ai/agent`

Home of the Triegma AI **runtime package**, eval data tooling, and optional train kit.

```text
ai/agent/
  triegma_agent/   ← LangGraph multi-agent package (V1 product path)
  eval/            ← dataset generators + architect JSONL
  train/           ← optional QLoRA / HPC (parked for V1 product delivery)
  requirements.txt ← Python deps for triegma_agent
  .venv/           ← local venv (gitignored)
```

## Run (V1)

```powershell
cd ai/agent
.\.venv\Scripts\Activate.ps1
pip install -U -r requirements.txt
python -m triegma_agent.forge "What's better: Redis on the API or managed cache?"
```

Requires `ai/.env`: `OPENAI_API_KEY`, `LANGSMITH_TRACING`, `LANGSMITH_API_KEY`, `LANGSMITH_PROJECT`.

## Docs

- Package map: [`triegma_agent/README.md`](./triegma_agent/README.md)
- AI versions V1–V5: [`../README.md`](../README.md)
- Eval data: [`eval/README.md`](./eval/README.md)

## Frontend / backend (later)

- **Frontend:** calls agent HTTP API (V2); renders advice + Accept/Reject.
- **Backend:** may auth/proxy and persist runs (V2–V4).
- **This folder:** owns agent logic; keep it callable from CLI first.
