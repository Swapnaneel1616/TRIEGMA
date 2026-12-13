#!/usr/bin/env python3
"""
Hours-scale QLoRA SFT for Triegma Architect on Cerberus (1x V100 16GB).

Model default: Qwen/Qwen3-8B (14B OOMs on 16GB V100)
Data default: curated chat JSONL (~10k train) — see curate-finetune-corpus.mjs

Usage (on cluster, after modules + venv):
  export HF_TOKEN=...          # do NOT commit the token
  export MODEL_ID=Qwen/Qwen3-8B
  export MAX_SEQ_LENGTH=768
  export MAX_STEPS=2000
  python train_qlora.py \\
    --train-file /path/to/train.curated.sft.jsonl \\
    --eval-file /path/to/val.curated.sft.jsonl \\
    --output-dir ./outputs/triegma-architect-qwen3-8b-qlora
"""
from __future__ import annotations

import argparse
import os
from pathlib import Path

import torch
from datasets import load_dataset
from peft import LoraConfig, prepare_model_for_kbit_training
from transformers import (
    AutoModelForCausalLM,
    AutoTokenizer,
    BitsAndBytesConfig,
)
from trl import SFTConfig, SFTTrainer


def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(description="Triegma Architect QLoRA SFT")
    p.add_argument(
        "--model-id",
        default=os.environ.get("MODEL_ID", "Qwen/Qwen3-8B"),
        help="HF model id",
    )
    p.add_argument("--train-file", required=True, type=Path)
    p.add_argument("--eval-file", type=Path, default=None)
    p.add_argument(
        "--output-dir",
        type=Path,
        default=Path("./outputs/triegma-architect-qwen3-8b-qlora"),
    )
    p.add_argument("--max-seq-length", type=int, default=int(os.environ.get("MAX_SEQ_LENGTH", "768")))
    p.add_argument("--num-train-epochs", type=float, default=float(os.environ.get("NUM_EPOCHS", "1")))
    # Cap wall time on V100; curated ~10k ≈ 625 steps/epoch at eff batch 16
    p.add_argument("--max-steps", type=int, default=int(os.environ.get("MAX_STEPS", "2000")))
    p.add_argument("--per-device-train-batch-size", type=int, default=1)
    p.add_argument("--gradient-accumulation-steps", type=int, default=16)
    p.add_argument("--learning-rate", type=float, default=1e-4)
    p.add_argument("--lora-r", type=int, default=16)
    p.add_argument("--lora-alpha", type=int, default=32)
    p.add_argument("--logging-steps", type=int, default=20)
    p.add_argument("--save-steps", type=int, default=500)
    p.add_argument("--eval-steps", type=int, default=1000)
    p.add_argument("--seed", type=int, default=42)
    p.add_argument(
        "--attn-implementation",
        default=os.environ.get("ATTN_IMPLEMENTATION", "sdpa"),
        choices=["sdpa", "eager", "flash_attention_2"],
    )
    return p.parse_args()


def main() -> None:
    args = parse_args()
    token = os.environ.get("HF_TOKEN") or os.environ.get("HUGGING_FACE_HUB_TOKEN")
    if not token:
        print(
            "WARNING: HF_TOKEN not set. Public downloads may work; gated models will fail. "
            "export HF_TOKEN=... on Cerberus (never commit the token)."
        )

    if not args.train_file.exists():
        raise FileNotFoundError(f"Missing train file: {args.train_file}")

    print("cuda available:", torch.cuda.is_available())
    if torch.cuda.is_available():
        print("device:", torch.cuda.get_device_name(0))
        print("vram_gb:", round(torch.cuda.get_device_properties(0).total_memory / 1e9, 2))

    bnb = BitsAndBytesConfig(
        load_in_4bit=True,
        bnb_4bit_quant_type="nf4",
        bnb_4bit_use_double_quant=True,
        bnb_4bit_compute_dtype=torch.float16,  # V100: fp16 (no bf16)
    )

    tokenizer = AutoTokenizer.from_pretrained(
        args.model_id,
        token=token,
        trust_remote_code=True,
    )
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token
    tokenizer.padding_side = "right"

    model = AutoModelForCausalLM.from_pretrained(
        args.model_id,
        token=token,
        quantization_config=bnb,
        device_map="auto",
        torch_dtype=torch.float16,
        trust_remote_code=True,
        attn_implementation=args.attn_implementation,
    )
    model = prepare_model_for_kbit_training(model)
    model.config.use_cache = False

    lora = LoraConfig(
        r=args.lora_r,
        lora_alpha=args.lora_alpha,
        lora_dropout=0.05,
        bias="none",
        task_type="CAUSAL_LM",
        target_modules=[
            "q_proj",
            "k_proj",
            "v_proj",
            "o_proj",
            "gate_proj",
            "up_proj",
            "down_proj",
        ],
    )

    data_files = {"train": str(args.train_file)}
    if args.eval_file and args.eval_file.exists():
        data_files["validation"] = str(args.eval_file)
    ds = load_dataset("json", data_files=data_files)

    def to_text(example: dict) -> dict:
        messages = example.get("messages")
        if not messages:
            raise ValueError("Each row must include messages[]")
        try:
            text = tokenizer.apply_chat_template(
                messages,
                tokenize=False,
                add_generation_prompt=False,
                enable_thinking=False,  # Qwen3 non-thinking JSON SFT
            )
        except TypeError:
            text = tokenizer.apply_chat_template(
                messages,
                tokenize=False,
                add_generation_prompt=False,
            )
        return {"text": text}

    cols = ds["train"].column_names
    train_ds = ds["train"].map(to_text, remove_columns=cols)
    eval_ds = None
    if "validation" in ds:
        eval_ds = ds["validation"].map(to_text, remove_columns=ds["validation"].column_names)

    args.output_dir.mkdir(parents=True, exist_ok=True)

    # V100: disable AMP GradScaler (fp16/bf16 AMP hits BFloat16 unscale bug)
    sft_args = SFTConfig(
        output_dir=str(args.output_dir),
        num_train_epochs=args.num_train_epochs,
        max_steps=args.max_steps if args.max_steps and args.max_steps > 0 else -1,
        per_device_train_batch_size=args.per_device_train_batch_size,
        per_device_eval_batch_size=1,
        gradient_accumulation_steps=args.gradient_accumulation_steps,
        learning_rate=args.learning_rate,
        lr_scheduler_type="cosine",
        logging_steps=args.logging_steps,
        save_steps=args.save_steps,
        eval_strategy="steps" if eval_ds is not None else "no",
        eval_steps=args.eval_steps if eval_ds is not None else None,
        save_total_limit=3,
        bf16=False,
        fp16=False,
        gradient_checkpointing=True,
        gradient_checkpointing_kwargs={"use_reentrant": False},
        optim="paged_adamw_8bit",
        max_grad_norm=0.3,
        seed=args.seed,
        report_to="none",
        dataset_text_field="text",
        max_length=args.max_seq_length,
        packing=False,
        dataloader_num_workers=2,
    )

    trainer = SFTTrainer(
        model=model,
        args=sft_args,
        train_dataset=train_ds,
        eval_dataset=eval_ds,
        processing_class=tokenizer,
        peft_config=lora,
    )

    # PEFT may still create bf16 LoRA weights; cast before train (V100)
    for name, p in trainer.model.named_parameters():
        if p.requires_grad and p.dtype == torch.bfloat16:
            p.data = p.data.to(torch.float16)

    trainer.train()
    trainer.save_model(str(args.output_dir))
    tokenizer.save_pretrained(str(args.output_dir))
    print("Saved adapter to", args.output_dir.resolve())


if __name__ == "__main__":
    main()