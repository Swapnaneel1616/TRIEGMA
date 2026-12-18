"""Explainer node: turn advice/critique into a short user-facing reply."""

from __future__ import annotations

from triegma_agent.adapters.llm import chat
from triegma_agent.foundation.state import AgentState
from triegma_agent.prompts import load_prompt

_SYSTEM = load_prompt("explainer")


def explainer_node(state: AgentState) -> dict:
    """LangGraph node: specialist output -> reply."""
    advice = (state.get("advice") or "").strip()
    critique = (state.get("critique") or "").strip()
    brief = (state.get("brief") or "").strip()
    message = (state.get("message") or "").strip()
    run_id = state.get("run_id")

    body = critique or advice or "(no specialist output — answer briefly from the brief)"

    user = (
        f"Brief: {brief}\n\n"
        f"Original message: {message}\n\n"
        f"Specialist output:\n{body}"
    )

    text, record = chat(
        "explainer",
        system=_SYSTEM,
        user=user,
        run_id=run_id,
    )

    usage = list(state.get("usage") or [])
    usage.append(record)

    return {
        "reply": text.strip(),
        "usage": usage,
    }