# Architect eval / fine-tune data

Synthetic GraphPatch examples (Local → Dockerized → Cloud, repairs, interviews) plus capped external spice (ADR, Mermaid, Primer, awesome-system-design).

## Build (full corpus)

```bash
node ai/agent/eval/generate-architect-dataset.mjs
node ai/agent/eval/convert-external-sources.mjs
node ai/agent/eval/merge-finetune-corpus.mjs
```

Hours-scale curated sample (after SFT files exist):

```bash
node ai/agent/eval/curate-finetune-corpus.mjs
```

Smoke test:

```bash
ARCHITECT_QUICK=1 node ai/agent/eval/generate-architect-dataset.mjs
```

## Outputs (`datasets/architect/`)

| File | Purpose |
|------|---------|
| `train.jsonl` / `val.jsonl` | Full `ArchitectTrainExample` records |
| `train.sft.jsonl` / `val.sft.jsonl` | Synthetic chat SFT |
| `external.sft.jsonl` | Converted external spice |
| `train.merged.sft.jsonl` / `val.merged.sft.jsonl` | Full merge (~139k / ~16k) — multi-day train |
| `train.curated.sft.jsonl` / `val.curated.sft.jsonl` | **Use these on Cerberus** (~10k / ~1k) |
| `stats.json`, `external.stats.json`, `merged.stats.json`, `curated.stats.json` | Counts |

## Cerberus / HPC

Copy only (hours-scale):

- `train.curated.sft.jsonl`
- `val.curated.sft.jsonl`
- `curated.stats.json` (optional)

Keep base model weights on the cluster. Do not commit JSONL (gitignored).

**Train kit (QLoRA / Qwen3-8B):** see [`../train/README.md`](../train/README.md).

## Env knobs

| Var | Default | Meaning |
|-----|---------|---------|
| `ARCHITECT_TARGET` | `160000` | Soft unique synthetic cap |
| `ARCHITECT_QUICK` | unset | Tiny smoke set |
| `EXT_MAX_MERMAID` | `12000` | Mermaid spice rows |
| `EXT_MAX_ADR` | `8000` | ADR spice rows |
| `EXT_MERGE_CAP` | `25000` | External rows merged into final SFT |
| `CURATE_TRAIN` | `10000` | Curated train size |
| `CURATE_VAL` | `1000` | Curated val size |
| `CURATE_SEED` | `42` | Reservoir RNG seed |
