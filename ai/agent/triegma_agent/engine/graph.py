"""Advise Graph : intake -> advisor -> explainer"""

from __future__ import annotations
from langgraph.graph import StateGraph , START , END

from triegma_agent.agents.intake import intake_node
from triegma_agent.agents.advisor import advisor_node
from triegma_agent.agents.explainer import explainer_node
from triegma_agent.foundation.state import AgentState
#v1.2
from triegma_agent.agents.librarian import librarian_node


def build_graph():

    """Compile the advise pipeline"""

    graph = StateGraph(AgentState)
    graph.add_node("intake",intake_node)
    graph.add_node("advisor",advisor_node)
    graph.add_node("explainer",explainer_node)
    graph.add_node("librarian",librarian_node)

    graph.add_edge(START, "intake")
    graph.add_edge("intake", "librarian")
    graph.add_edge("librarian", "advisor")
    graph.add_edge("advisor", "explainer")
    graph.add_edge("explainer", END)

    return graph.compile()