"""Architect node: advice/critique -> validated GraphPatch proposal (V1.4)."""

from __future__ import annotations

import json
import re
import uuid

from triegma_agent.adapters.llm import chat
from triegma_agent.foundation.state import AgentState
from triegma_agent.prompts import load_prompt
from triegma_agent.protocols.intents import effective_label
from triegma_agent.protocols.proposals import ArchitectProposal
from triegma_agent.security.guardrails import check_guardrails
from triegma_agent.tools.patch_validator import validate_patches

_SYSTEM = load_prompt("architect")


def _extract_json(text: str) -> str:
    raw = (text or "").strip()
    if raw.startswith("```"):
        raw = re.sub(r"^```(?:json)?\s*", "", raw)
        raw = re.sub(r"\s*```$", "", raw)
    return raw.strip()


def architect_node(state: AgentState) -> dict:
    brief = (state.get("brief") or "").strip()
    message = (state.get("message") or "").strip()
    digest_text = (state.get("digest_text") or "No canvas graph attached.").strip()
    advice = (state.get("advice") or "").strip()
    critique = (state.get("critique") or "").strip()
    mode = effective_label(state)
    run_id = state.get("run_id")

    specialist = critique or advice or "(no specialist output)"
    user = (
        f"Brief: {brief}\n\n"
        f"Original message: {message}\n\n"
        f"Mode: {mode}\n\n"
        f"Graph digest:\n{digest_text}\n\n"
        f"Specialist output:\n{specialist}"
    )

    text, record = chat(
        "architect",
        system=_SYSTEM,
        user=user,
        run_id=run_id,
    )

    usage = list(state.get("usage") or [])
    usage.append(record)
    errors = list(state.get("errors") or [])

    try:
        payload = json.loads(_extract_json(text))
        proposal = ArchitectProposal.model_validate(payload)
        if not proposal.proposalId:
            proposal.proposalId = str(uuid.uuid4())
    except Exception as exc:
        errors.append(f"Architect JSON invalid: {exc}")
        return {
            "proposal": None,
            "proposal_ok": False,
            "usage": usage,
            "errors": errors,
        }

    graph = state.get("graph") or {"nodes": [], "edges": []}
    validation = validate_patches(graph, proposal)
    rails = check_guardrails(graph, proposal, validation.get("graph"))

    ok = bool(validation.get("ok")) and bool(rails.get("ok"))
    if not validation.get("ok"):
        errors.extend(validation.get("errors") or [])
    if not rails.get("ok"):
        errors.extend(rails.get("errors") or [])

    return {
        "proposal": proposal.model_dump(exclude_none=True),
        "proposal_ok": ok,
        "proposal_preview": validation.get("graph"),
        "usage": usage,
        "errors": errors,
    }