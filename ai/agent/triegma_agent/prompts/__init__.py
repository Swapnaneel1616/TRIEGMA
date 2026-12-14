"""Load system prompts from markdown files beside this package."""

from __future__ import annotations

from pathlib import Path

_DIR = Path(__file__).resolve().parent


def load_prompt(name: str) -> str:
    """Return prompts/<name>.md text (e.g. load_prompt('intake'))."""
    path = _DIR / f"{name}.md"
    if not path.is_file():
        raise FileNotFoundError(f"Missing prompt file: {path}")
    return path.read_text(encoding="utf-8").strip()