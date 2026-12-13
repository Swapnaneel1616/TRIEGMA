#!/bin/bash
# Cerberus hours-scale QLoRA — Triegma Architect / Qwen3-8B (V100 16GB)
# Data: curated ~10k train / ~1k val (not full ~140k merge)
#
# Submit:
#   export PROJECT_ROOT=$HOME/Triegma
#   export HF_TOKEN=...   # or ai/.env
#   sbatch --export=ALL jobscript.sh
#
# Optional overrides:
#   MODEL_ID MAX_SEQ_LENGTH MAX_STEPS NUM_EPOCHS

#SBATCH -J triegma_architect_qlora
#SBATCH -t 12:00:00
#SBATCH -p gpu
#SBATCH --gres=gpu:v100:1
#SBATCH --cpus-per-gpu=4
#SBATCH --mem-per-gpu=32G
#SBATCH -o triegma_architect_%j.out
#SBATCH -e triegma_architect_%j.err
#SBATCH --mail-user=swapnaneel.chatterjee@gwu.edu
#SBATCH --mail-type=all

set -eu
export TERM=dumb

PROJECT_ROOT="${PROJECT_ROOT:-$HOME/Triegma}"
TRAIN_DIR="${PROJECT_ROOT}/ai/agent/train"
DATA_DIR="${PROJECT_ROOT}/ai/agent/eval/datasets/architect"
OUT_DIR="${PROJECT_ROOT}/ai/agent/train/outputs/triegma-architect-qwen3-8b-qlora"
VENV_DIR="${TRAIN_DIR}/.venv"

module purge
# Pixi pytorch without `pixi shell` (avoids "Not a tty")
export PATH="/modules/apps/pixi/0.42.1/envs/pytorch-gpu/.pixi/envs/default/bin:${PATH}"

# CUDA toolkit headers/libs (bitsandbytes / cuda.h)
module load cuda/12.9
export CUDA_PATH=/modules/apps/cuda/12.9
export CUDA_HOME=/modules/apps/cuda/12.9
export PATH="${CUDA_HOME}/bin:${PATH}"
export LD_LIBRARY_PATH="${CUDA_HOME}/lib64:${LD_LIBRARY_PATH:-}"
export LIBRARY_PATH="${CUDA_HOME}/lib64:${LIBRARY_PATH:-}"
export CPATH="${CUDA_HOME}/include:${CPATH:-}"
ls "$CUDA_HOME/include/cuda.h"

cd "$TRAIN_DIR"

load_env_file() {
  _f="$1"
  if [ -f "$_f" ]; then
    set +e
    set -a
    # shellcheck disable=SC1090
    . "$_f"
    set +a
    set -e
    echo "Loaded env from $_f (values not printed)"
  fi
}
load_env_file "${PROJECT_ROOT}/ai/.env"
load_env_file "${TRAIN_DIR}/.env"

if [ -z "${HF_TOKEN:-}" ] && [ -z "${HUGGING_FACE_HUB_TOKEN:-}" ]; then
  echo "ERROR: HF_TOKEN missing. Put it in ai/.env or export HF_TOKEN=...; sbatch --export=ALL ..."
  exit 1
fi
echo "HF_TOKEN is set (length ${#HF_TOKEN} chars; value not printed)"

export MODEL_ID="${MODEL_ID:-Qwen/Qwen3-8B}"
export MAX_SEQ_LENGTH="${MAX_SEQ_LENGTH:-768}"
export NUM_EPOCHS="${NUM_EPOCHS:-1}"
export MAX_STEPS="${MAX_STEPS:-2000}"

TRAIN_FILE="${DATA_DIR}/train.curated.sft.jsonl"
VAL_FILE="${DATA_DIR}/val.curated.sft.jsonl"
if [ ! -f "$TRAIN_FILE" ]; then
  echo "ERROR: missing $TRAIN_FILE — copy curated JSONL or run curate-finetune-corpus.mjs"
  exit 1
fi

python -c "import torch; print('cuda', torch.cuda.is_available(), torch.cuda.get_device_name(0) if torch.cuda.is_available() else None)"

if [ ! -d "$VENV_DIR" ]; then
  python -m venv "$VENV_DIR"
fi
# shellcheck disable=SC1091
. "$VENV_DIR/bin/activate"
python -m pip install -U pip
python -m pip install -r requirements.txt

mkdir -p "$OUT_DIR"

echo "Train file: $TRAIN_FILE"
echo "Val file:   $VAL_FILE"
echo "MODEL_ID=$MODEL_ID MAX_SEQ_LENGTH=$MAX_SEQ_LENGTH MAX_STEPS=$MAX_STEPS NUM_EPOCHS=$NUM_EPOCHS"

python train_qlora.py \
  --model-id "$MODEL_ID" \
  --train-file "$TRAIN_FILE" \
  --eval-file "$VAL_FILE" \
  --output-dir "$OUT_DIR" \
  --max-seq-length "$MAX_SEQ_LENGTH" \
  --num-train-epochs "$NUM_EPOCHS" \
  --max-steps "$MAX_STEPS" \
  --per-device-train-batch-size 1 \
  --gradient-accumulation-steps 16 \
  --learning-rate 1e-4 \
  --lora-r 16 \
  --lora-alpha 32

echo "DONE adapter at $OUT_DIR"
