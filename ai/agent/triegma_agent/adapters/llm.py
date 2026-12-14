"""LLM adapters for the triegma Agent
    Providing a function for calling LLM for one graph node
    and logging the usage also to a file
    usage file will be in the logs directory
    
"""
from __future__ import annotations

import json
import time
import uuid
from pathlib import Path
from typing import Any

from langchain.chat_models import init_chat_model  
from langchain_core.messages import HumanMessage , SystemMessage

from triegma_agent.foundation import config
from triegma_agent.foundation.state import UsageRecord

__LOG_PATH = Path(__file__).resolve().parents[1] / "logs" / "usage.jsonl"

def _est_usd(model_id: str , input_tokens: int, output_tokens: int)-> float:
    p = config.pricing_for(model_id)
    return (input_tokens / 1_000_000) * p["input"] + (output_tokens / 1_000_000) * p["output"]


def _append_usage(record: UsageRecord)-> None:
    __LOG_PATH.parent.mkdir(parents= True, exist_ok= True)
    with __LOG_PATH.open("a", encoding = "utf-8") as f:
        f.write(json.dumps(record)+ "\n")

def chat(
    node: str,
    *,
    system: str,
    user: str,
    run_id: str| None = None,
) -> tuple[str, UsageRecord]:
    """Calling OpenAI for one graph node. returning (assistant text , usage_recoprd)"""

    config.require_openai_key()
    model_id = config.model_for(node)
    run_id = run_id or str(uuid.uuid4())

    llm = init_chat_model(f"openai:{model_id}")
    t0 = time.perf_counter()
    resp = llm.invoke(
        [SystemMessage(content = system), HumanMessage(content = user)]
    )

    latency_ms = (time.perf_counter()- t0) * 1000

    text = resp.content if isinstance(resp.content , str) else str(resp.content)

    meta = getattr(resp , "usage_metadata", None) or {}

    in_tok = int(meta.get("input_tokens") or 0)

    out_tok = int(meta.get("output_tokens") or 0)

    record: UsageRecord = {
        "run_id": run_id,
        "node": node,
        "model": model_id,
        "input_tokens": in_tok,
        "output_tokens": out_tok,
        "latency_ms": latency_ms,
        "est_usd": round(_est_usd(model_id, in_tok, out_tok), 6),
    }
    _append_usage(record)

    return text, record