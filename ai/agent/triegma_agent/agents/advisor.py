"""Advisor mode -> system-design advice from the intake brief"""

from __future__ import annotations

from triegma_agent.adapters.llm import chat
from triegma_agent.foundation.state import AgentState
from triegma_agent.prompts import load_prompt

_SYSTEM = load_prompt("advisor")


def advisor_node(state:AgentState) -> dict:
    """Langgraph node: brief -> advice"""

    brief = (state.get("brief") or "").strip()
    message = (state.get("message") or "").strip()
    #V1.2 -> Librarian 
    digest_text = (state.get("digest_text") or "No canvas graph attached. ").strip()
    run_id = state.get("run_id")

    user = (
        f"Brief: {brief}\n\n"
        f"Original message: {message}\n\n"
        f"Graph digest:\n{digest_text}"
    )
    text , record = chat(
        "advisor",
        system = _SYSTEM,
        user = user,
        run_id = run_id
    )

    usage = list(state.get("usage")or [])
    usage.append(record)

    return {
        "advice": text.strip(),
        "usage": usage,
    }


    """Real Architecture recommendation (what to build why tradeoffs risks next steps)
        Reads the brief+message calls Sol(smarter/more expensive mode) and fills state['advice] with the structured design answer"""