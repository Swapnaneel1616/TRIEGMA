"""Architect graph with Flows A / B / D + proposals (V1.4)."""

from __future__ import annotations

from langgraph.graph import END, START, StateGraph

from triegma_agent.agents.advisor import advisor_node
from triegma_agent.agents.architect import architect_node
from triegma_agent.agents.critic import critic_node
from triegma_agent.agents.explainer import explainer_node
from triegma_agent.agents.intake import intake_node
from triegma_agent.agents.librarian import librarian_node
from triegma_agent.engine.router import (
    route_after_intake,
    route_after_librarian,
    route_after_specialist,
)
from triegma_agent.foundation.state import AgentState


def build_graph():
    """Compile the V1.4 pipeline."""
    graph = StateGraph(AgentState)

    graph.add_node("intake", intake_node)
    graph.add_node("librarian", librarian_node)
    graph.add_node("advisor", advisor_node)
    graph.add_node("critic", critic_node)
    graph.add_node("architect", architect_node)
    graph.add_node("explainer", explainer_node)

    graph.add_edge(START, "intake")

    graph.add_conditional_edges(
        "intake",
        route_after_intake,
        {
            "explainer": "explainer",
            "librarian": "librarian",
            "advisor": "advisor",
            "critic": "critic",
        },
    )
    graph.add_conditional_edges(
        "librarian",
        route_after_librarian,
        {
            "advisor": "advisor",
            "critic": "critic",
        },
    )
    graph.add_conditional_edges(
        "advisor",
        route_after_specialist,
        {
            "architect": "architect",
            "explainer": "explainer",
        },
    )
    graph.add_conditional_edges(
        "critic",
        route_after_specialist,
        {
            "architect": "architect",
            "explainer": "explainer",
        },
    )
    graph.add_edge("architect", "explainer")
    graph.add_edge("explainer", END)

    return graph.compile()