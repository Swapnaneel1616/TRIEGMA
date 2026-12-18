"""Advise graph with Flows A / B / D (V1.3)."""

from __future__ import annotations

from langgraph.graph import END, START, StateGraph

from triegma_agent.agents.advisor import advisor_node
from triegma_agent.agents.critic import critic_node
from triegma_agent.agents.explainer import explainer_node
from triegma_agent.agents.intake import intake_node
from triegma_agent.agents.librarian import librarian_node
from triegma_agent.engine.router import route_after_intake, route_after_librarian
from triegma_agent.foundation.state import AgentState


def build_graph():
    """Compile the conditional Architect pipeline."""
    graph = StateGraph(AgentState)

    # Register every agent that can run
    graph.add_node("intake", intake_node)
    graph.add_node("librarian", librarian_node)
    graph.add_node("advisor", advisor_node)
    graph.add_node("critic", critic_node)
    graph.add_node("explainer", explainer_node)

    # Always start at Intake
    graph.add_edge(START, "intake")

    # After Intake: Flow D / A / B
    graph.add_conditional_edges(
        "intake",
        route_after_intake,
        {
            "explainer": "explainer",  # Flow D
            "librarian": "librarian",  # Flow A
            "advisor": "advisor",      # Flow B (advise path)
            "critic": "critic",        # Flow B (critique path)
        },
    )

    # After Librarian: Advisor or Critic (still Flow A)
    graph.add_conditional_edges(
        "librarian",
        route_after_librarian,
        {
            "advisor": "advisor",
            "critic": "critic",
        },
    )

    # Specialists always hand off to Explainer
    graph.add_edge("advisor", "explainer")
    graph.add_edge("critic", "explainer")
    graph.add_edge("explainer", END)

    return graph.compile()