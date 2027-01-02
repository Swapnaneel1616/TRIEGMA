"""Explainer node: turn advice/critique/proposal into a short user-facing reply."""

from __future__ import annotations

import json

from triegma_agent.adapters.llm import chat
from triegma_agent.foundation.state import AgentState
from triegma_agent.prompts import load_prompt

_SYSTEM = load_prompt("explainer")


def _proposal_section(state: AgentState) -> str:
    """Describe the proposal for Explainer. Only valid proposals are passed on."""
    if "proposal_ok" not in state:
        return "Proposal: none (no canvas changes were requested)"

    proposal = state.get("proposal")
    if state.get("proposal_ok") and proposal:
        # Only the actual edits, so the reply cannot claim changes that are not in the patches
        digest = state.get("digest") or {}
        edits = {
            "existing_nodes": {n["id"]: n["label"] for n in digest.get("nodes") or []},
            "existing_edges": digest.get("edges") or [],
            "patches": proposal.get("patches") or [],
        }
        return (
            "Proposal status: VALID (preview only, not applied)\n"
            f"Proposal:\n{json.dumps(edits, indent=2)}"
        )

    errors = "\n".join(f"- {e}" for e in (state.get("errors") or []))
    return (
        "Proposal status: BLOCKED (nothing was applied)\n"
        f"Reasons:\n{errors or '- unknown'}"
    )


def explainer_node(state: AgentState) -> dict:
    """LangGraph node: specialist output (+ optional proposal) -> reply."""
    advice = (state.get("advice") or "").strip()
    critique = (state.get("critique") or "").strip()
    brief = (state.get("brief") or "").strip()
    message = (state.get("message") or "").strip()
    run_id = state.get("run_id")

    body = critique or advice or "(no specialist output — answer briefly from the brief)"

    user = (
        f"Brief: {brief}\n\n"
        f"Original message: {message}\n\n"
        f"Specialist output:\n{body}\n\n"
        f"{_proposal_section(state)}"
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