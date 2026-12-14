"""Loading the secrets from .env and reads models.yaml file"""

from __future__ import annotations

import os
from pathlib import Path
from typing import Any

import yaml
from dotenv import load_dotenv


#Foundation/-> triegma_agent/ -> agent/ -> ai
__AI_ROOT = Path(__file__).resolve().parents[3]
_MODELS_PATH = Path(__file__).resolve().parent / "models.yaml"

_models_cfg : dict[str, Any] | None = None


def load_env() -> None:
    """Load the OpenAI API Key"""
    env_path = __AI_ROOT / ".env"
    if env_path.is_file():
        load_dotenv(env_path)
    else:
        load_dotenv() #Fallback

def models_config() -> dict[str, Any]:
    """Parse models.yaml (cached after first read)"""
    global _models_cfg
    if _models_cfg is None:
        with _MODELS_PATH.open(encoding="utf-8") as f:
            _models_cfg = yaml.safe_load(f) or {}

    return _models_cfg


def model_for(node: str)-> str:
    """
    Resolve a graph node name -> OpenAI model id

    routes[node] -> alias(luna/sol/astra) -> models[alias] 
    """
    cfg = models_config()
    alias = cfg.get("routes", {}).get(node)
    if not alias:
        raise KeyError(f"No route for node '{node}' in models.yaml")

    model_id = cfg.get("models", {}).get(alias)
    if not model_id:
        raise KeyError(f"No model for alias '{alias}' in models.yaml")

    return str(model_id) 


def pricing_for(model_id: str)-> dict[str, float]:
    """Return {input, output} $/Mtokens for a model id """
    raw = models_config().get("pricing_per_mtok", {}).get(model_id) or {}
    return {
        "input": float(raw.get("input", 0.0)),
        "output": float(raw.get("output", 0.0)),
    }

def require_openai_key() -> str:
    """Confirming that OPENAI_API_KEY is set"""
    load_env()
    key = os.getenv("OPENAI_API_KEY", "").strip()
    if not key:
        raise RuntimeError("API KEY is missing. Put it in ai/.env(Don't commit the file)")

    return key