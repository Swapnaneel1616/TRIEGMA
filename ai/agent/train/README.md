# Cerberus hours-scale QLoRA — Triegma Architect

**Model:** `Qwen/Qwen3-8B` (QLoRA NF4 + LoRA)  
**GPU:** 1× V100 16GB  
**Data:** curated GraphPatch-first SFT (~10k / ~1k), not the full ~140k merge

## Previous vs now

| | Previous (full merge) | Now (curated) |
|---|---|---|
| Train rows | **139,143** | **10,000** |
| Val rows | **15,810** | **1,000** |
| Mix | synthetic + external spice | 3.5k evolve / 3k interview / 2.5k critique / 1k external |
| Seq length | 1024 (earlier 2048) | **768** |
| Steps | ~8,700 / epoch | **max 2,000** (~625 / epoch on 10k) |
| Wall time | ~1–3 days | **~few hours** |
| LoRA r / α | 16 / 32 | same |
| LR / eff batch | 1e-4 / 16 | same |

Build curated files locally:

```bash
node ai/agent/eval/curate-finetune-corpus.mjs
```

## Security

- **Do not** put Hugging Face tokens in git, screenshots, or chat.
- On Cerberus: `export HF_TOKEN=...` or put it in **`ai/.env`** (gitignored).

## Upload to Cerberus

```bash
# code
scp ai/agent/train/train_qlora.py ai/agent/train/jobscript.sh \
  USER@HOST:~/Triegma/ai/agent/train/

# curated data only (small)
scp ai/agent/eval/datasets/architect/train.curated.sft.jsonl \
    ai/agent/eval/datasets/architect/val.curated.sft.jsonl \
    ai/agent/eval/datasets/architect/curated.stats.json \
  USER@HOST:~/Triegma/ai/agent/eval/datasets/architect/
```

Use the same `HOST` as your working `ssh` (VPN required). On Cerberus you can also paste via `nano` if `scp` DNS fails.

## Submit

```bash
cd ~/Triegma/ai/agent/train
export PROJECT_ROOT=$HOME/Triegma
# HF_TOKEN from ai/.env or:
# export HF_TOKEN=...
sbatch --export=ALL jobscript.sh
squeue -u $USER
tail -f triegma_architect_<JOBID>.err
```

Defaults baked into the jobscript: `MODEL_ID=Qwen/Qwen3-8B`, `MAX_SEQ_LENGTH=768`, `MAX_STEPS=2000`.

## Outputs

`ai/agent/train/outputs/triegma-architect-qwen3-8b-qlora/`

## Knobs

| Symptom | Change |
|---------|--------|
| Still too slow | `MAX_STEPS=1200` or `MAX_SEQ_LENGTH=512` |
| Want fuller pass | `MAX_STEPS=-1` (runs full curated epoch(s)) |
| Full 140k again | point jobscript at `train.merged.sft.jsonl` + raise time/steps |
