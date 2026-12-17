"""Intake node: classify intent + write a short brief (V1.2)."""

from __future__ import annotations

from triegma_agent.adapters.llm import chat
from triegma_agent.foundation.state import AgentState
from triegma_agent.prompts import load_prompt

_SYSTEM = load_prompt("intake")


def intake_node(state: AgentState) -> dict:
    """LangGraph node: message (+ optional board count) -> intent + brief."""
    message = (state.get("message") or "").strip()
    run_id = state.get("run_id")

    graph = state.get("graph") or {}
    node_count = len(graph.get("nodes") or [])

    user_input = message or "(empty message)"
    if node_count > 0:
        user_input += (
            f"\n\n[Context: user attached an architecture board with {node_count} nodes.]"
        )

    text, record = chat(
        "intake",
        system=_SYSTEM,
        user=user_input,
        run_id=run_id,
    )

    intent = "other"
    brief = text.strip()
    for line in text.splitlines():
        line = line.strip()
        if line.upper().startswith("INTENT:"):
            intent = line.split(":", 1)[1].strip().lower() or "other"
        elif line.upper().startswith("BRIEF:"):
            brief = line.split(":", 1)[1].strip() or brief

    usage = list(state.get("usage") or [])
    usage.append(record)

    return {
        "intent": intent,
        "brief": brief,
        "usage": usage,
    }

#First agent user message -> intent + brief via Luna (Front door of the graph)
#Only answers what kind of ask is this and whats the one sentence goal so later notes dont re-interpret from scratch
#For V2  Intake -> Librarian

