"""Intake mode -> State us the the intent of the query + write a short brief"""

from __future__ import annotations

from triegma_agent.adapters.llm import chat
from triegma_agent.foundation.state import AgentState


_SYSTEM = """You are Triegma Intake.
Given the user's message, reply with EXACTLY two lines:
INTENT: <one of: advise | clarify | other>
BRIEF: <one short sentence summarizing what they want>
No other text."""


def intake_node(state:AgentState) -> dict:
    """LangGraph Node: message -> intent + brief"""

    message = (state.get("message") or "").strip()
    run_id = state.get("run_id")


    text , record = chat(
        "intake",
        system = _SYSTEM,
        user = message or "(empty message)",
        run_id = run_id
    )

    intent = "other"
    brief = text.strip()
    for line in text.splitlines():
        line = line.strip()
        if line.upper().startswith("INTENT:"):
            intent = line.split(":", 1)[1].strip().lower() or "other"

        elif line.upper().startswith("BRIEF:"):
            brief = line.split(":", 1)[1].strip() or brief

    usage = list(state.get("usage")or [])
    usage.append(record)

    return {
        "intent": intent,
        "brief": brief,
        "usage": usage,
    }

#First agent user message -> intent + brief via Luna (Front door of the graph)
#Only answers what kind of ask is this and whats the one sentence goal so later notes dont re-interpret from scratch

