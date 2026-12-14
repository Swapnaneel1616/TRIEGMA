"""Explainer node: turn advice into a short user-facing reply"""

from __future__ import annotations

from triegma_agent.adapters.llm import chat
from triegma_agent.foundation.state import AgentState
from triegma_agent.prompts import load_prompt

_SYSTEM = load_prompt("explainer")


def explainer_node(state:AgentState)-> dict:
    """LangGraph node: advice -> reply"""

    advice = (state.get("advice") or "").strip()
    brief = (state.get("brief") or "").strip()
    message = (state.get("message") or "").strip()
    run_id = state.get("run_id")

    user = (
        f"Brief: {brief}\n\n"
        f"Original message: {message}\n\n"
        f"Advice: \n{advice or '(no advice)'}"
    )

    text , record = chat(
        "explainer",
        system = _SYSTEM,
        user = user,
        run_id = run_id
    )

    usage = list(state.get("usage")or [])
    usage.append(record)

    return {
        "reply": text.strip(),
        "usage": usage,
    }