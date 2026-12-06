# ai/agent

LLM / multi-agent runtime for Triegma.

**Status:** dataset + contracts started; orchestrator still stub.

Will share `@triegma/shared` graph types with `client` and `server`.

## Architect fine-tune data

See [eval/README.md](./eval/README.md). Regenerate:

```bash
node ai/agent/eval/generate-architect-dataset.mjs
```

Upload `eval/datasets/architect/train.sft.jsonl` (+ `val.sft.jsonl`) to the HPC for QLoRA — not the base model to your laptop.
