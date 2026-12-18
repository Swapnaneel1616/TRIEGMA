"""Identify intent for the message whether someone wants to design it -> advise or some wants some critique"""

from __future__ import annotations

INTENTS = frozenset({"advise", "critique", "evolve", "repair", "clarify", "other"})
MODES = frozenset({"advise", "critique", "evolve", "repair"})
CRITIC_LABELS = frozenset({"critique", "repair"})


def normalize_intent(raw:str | None) -> str:
    value = (raw or "").strip().lower()

    return value if value in INTENTS else "other"


def normalize_mode(raw:str | None) -> str|None:
    if raw is None:
        return None
    value = raw.strip().lower()
    return value if value in MODES else None


def effective_label(state:dict)-> str:
    """CLI --mode wins ; else Inatake Intent. """
    mode = normalize_mode(state.get("mode"))
    if mode:
        return mode
    return normalize_intent(state.get("intent"))

def wants_critic(state:dict)->bool:
    return effective_label(state) in CRITIC_LABELS


def has_board(state:dict)-> bool:
    graph = state.get("graph") or {}
    nodes = graph.get("nodes") or []

    return len(nodes) > 0