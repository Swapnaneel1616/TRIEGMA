"""Conditional edges for Flows A / B / D + Architect (V1.4)."""

from __future__ import annotations

from triegma_agent.protocols.intents import (
    effective_label,
    has_board,
    normalize_intent,
    wants_critic,
)


def route_after_intake(state: dict) -> str:
    """Pick next node after Intake: explainer | librarian | advisor | critic."""
    if normalize_intent(state.get("intent")) == "other":
        return "explainer"

    if has_board(state):
        return "librarian"

    return "critic" if wants_critic(state) else "advisor"


def route_after_librarian(state: dict) -> str:
    """Pick next node after Librarian: critic | advisor."""
    return "critic" if wants_critic(state) else "advisor"


def wants_architect(state: dict) -> bool:
    """Evolve/repair always propose patches. Empty board design asks can too."""
    label = effective_label(state)
    if label in {"evolve", "repair"}:
        return True
    if not has_board(state) and normalize_intent(state.get("intent")) != "other":
        return True
    return False


def route_after_specialist(state: dict) -> str:
    """After Advisor or Critic: architect | explainer."""
    return "architect" if wants_architect(state) else "explainer"