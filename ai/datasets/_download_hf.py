"""Download Hugging Face sources into ai/datasets/. Run from repo root."""
from __future__ import annotations

import json
from pathlib import Path

from datasets import load_dataset

ROOT = Path(__file__).resolve().parent
INSTRUCT_OUT = ROOT / "instruct" / "ai-system-design-instruct.jsonl"
ARCH_OUT = ROOT / "architectures" / "technical-architectures-large.sample-50k.jsonl"
ARCH_META = ROOT / "architectures" / "sample-meta.json"
SAMPLE_N = 50_000
SEED = 42


def write_jsonl(path: Path, rows) -> int:
    path.parent.mkdir(parents=True, exist_ok=True)
    n = 0
    with path.open("w", encoding="utf-8") as f:
        for row in rows:
            f.write(json.dumps(dict(row), ensure_ascii=False) + "\n")
            n += 1
    return n


def main() -> None:
    print("Loading devpkprajapati/ai-system-design-instruct …")
    instruct = load_dataset("devpkprajapati/ai-system-design-instruct")
    split = "train" if "train" in instruct else list(instruct.keys())[0]
    n_instruct = write_jsonl(INSTRUCT_OUT, instruct[split])
    print(f"  wrote {n_instruct} → {INSTRUCT_OUT}")

    print("Loading ajibawa-2023/Technical-Architectures-Large (sample) …")
    arch = load_dataset("ajibawa-2023/Technical-Architectures-Large", split="train")
    total = len(arch)
    take = min(SAMPLE_N, total)
    sample = arch.shuffle(seed=SEED).select(range(take))
    n_arch = write_jsonl(ARCH_OUT, sample)
    ARCH_META.write_text(
        json.dumps(
            {
                "source": "ajibawa-2023/Technical-Architectures-Large",
                "total_upstream": total,
                "sample_n": n_arch,
                "seed": SEED,
                "note": "Full dump omitted; regenerate with SAMPLE_N=total if disk allows.",
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"  upstream={total} sampled={n_arch} → {ARCH_OUT}")
    print("done")


if __name__ == "__main__":
    main()
