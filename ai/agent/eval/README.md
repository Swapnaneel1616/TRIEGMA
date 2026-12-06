# Architect eval / fine-tune data

Generated from Triegma demo gold graphs (Local → Dockerized → Cloud) plus repair variants.

## Regenerate

```bash
node ai/agent/eval/generate-architect-dataset.mjs
```

## Outputs (`datasets/architect/`)

| File | Purpose |
|------|---------|
| `train.jsonl` | Full examples (`ArchitectTrainExample`) |
| `val.jsonl` | ~10% holdout |
| `train.sft.jsonl` | Chat messages format for QLoRA trainers |
| `val.sft.jsonl` | Holdout SFT |
| `stats.json` | Counts by demo / mode / source |

## Example shape (train.jsonl)

Each line: `brief` + `digest` + `inputGraph` → `proposal` (`patches`, `tradeoffs`, `rationale`).

Use **`train.sft.jsonl`** on the V100 (standard `messages` chat template).

## HPC note

Copy only these JSONL files to the cluster (MBs). Keep base model weights on the HPC — do not download them to your laptop.
