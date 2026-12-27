"""Safety limits on Architect proposals (V1.4). No LLM."""

from __future__ import annotations

from typing import Any

from triegma_agent.protocols.proposals import ArchitectProposal

MAX_PATCHES = 12


def check_guardrails(
    original_graph: dict[str, Any] | None,
    proposal: ArchitectProposal,
    preview_graph: dict[str, Any] | None,
) -> dict[str, Any]:
    """Return {ok, errors} for policy checks after the validator."""
    errors: list[str] = []

    summary = (proposal.summary or "").strip()
    if not summary:
        errors.append("Proposal summary is empty.")

    n = len(proposal.patches)
    if n == 0:
        errors.append("Proposal has no patches.")
    elif n > MAX_PATCHES:
        errors.append(f"Too many patches ({n}). Max is {MAX_PATCHES}.")

    before = len((original_graph or {}).get("nodes") or [])
    after = len((preview_graph or {}).get("nodes") or [])
    if before > 0 and after == 0:
        errors.append("Proposal would remove every node on the board.")

    return {"ok": len(errors) == 0, "errors": errors}