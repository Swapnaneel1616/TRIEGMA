"""Librarian node : Turn raw ArchitectureGraph into grounded context"""

from __future__ import annotations

from triegma_agent.foundation.state import AgentState
from triegma_agent.tools.graph_digest import digest_graph , format_digest_text


def librarian_node(state: AgentState) -> dict:
    """Librarian node: Graph -> digest + digest_text"""
    graph = state.get("graph")
    digest = digest_graph(graph)
    digest_text = format_digest_text(digest)

    return {
        "digest": digest,
        "digest_text": digest_text,
    }