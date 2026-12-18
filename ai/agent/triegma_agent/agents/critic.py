"""Critic node : findings / risks from brief + digest"""

from __future__ import annotations
from triegma_agent.adapters.llm import chat
from triegma_agent.foundation.state import AgentState
from triegma_agent.prompts import load_prompt

_SYSTEM = load_prompt("critic")


def critic_node(state:AgentState) -> dict:
    """LangGraph node: brief + digest -> critique"""
    brief = (state.get("brief") or "").strip()
    message = (state.get("message") or "").strip()

    digest_text = (state.get("digest_text") or "No canvas graph attached").strip()
    run_id = state.get("run_id")

    user = (
        f"Brief: {brief}\n\n"
        f"Original Message: {message}\n\n"
        f"Graph digest: \n{digest_text}"
    )

    text , record = chat(
        "critic",
        system = _SYSTEM,
        user = user,
        run_id = run_id,
    )

    usage = list(state.get("usage")or [])
    usage.append(record)

    return {
        "critique": text.strip(),
        "usage": usage,
    }