"""Conditional edges fpr Flows A/B/D (v1.3)"""

from __future__ import annotations

from triegma_agent.protocols.intents import has_board , normalize_intent , wants_critic


def route_after_intake(state:dict)-> str:
    """Pick next node after Intake: explainer | librarian | advisor | critic. """

    if normalize_intent(state.get("intent")) == "other":
        return "explainer"


    if has_board(state):
        return "librarian"


    return "critic" if wants_critic(state) else "advisor"



def route_after_librarian(state:dict)-> str:
    """Pick next node after Librarian: critic|advisor"""
    return "critic" if wants_critic(state) else "advisor"