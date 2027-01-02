"""Dry-apply GraphPatches on a copy of the graph (V1.4). No LLM.
This is the safety check before the user is even asked to Accept

Like -> If we applied the changes to the exact board would the board still make sense? 

Architect writes a proposal 

"""

from __future__ import annotations

from copy import deepcopy
from typing import Any

from triegma_agent.protocols.proposals import (
    AddEdge,
    AddNode,
    ArchitectProposal,
    RemoveEdge,
    RemoveNode,
    UpdateEdge,
    UpdateNode,
)


def _node_ids(graph: dict[str, Any]) -> set[str]:
    return {str(n.get("id")) for n in (graph.get("nodes") or []) if n.get("id")}


def _edge_ids(graph: dict[str, Any]) -> set[str]:
    return {str(e.get("id")) for e in (graph.get("edges") or []) if e.get("id")}


def validate_patches(graph: dict[str, Any] | None, proposal: ArchitectProposal) -> dict[str, Any]:
    """
    Try every patch on a copy of graph.
    Returns {ok, errors, graph} — graph is the would-be result if ok, else the original copy.
    """
    working = deepcopy(graph or {"nodes": [], "edges": []})
    working.setdefault("nodes", [])
    working.setdefault("edges", [])
    errors: list[str] = []

    for i, patch in enumerate(proposal.patches):
        prefix = f"patch[{i}] {patch.op}"

        if isinstance(patch, AddNode):
            nid = patch.node.id
            if nid in _node_ids(working):
                errors.append(f"{prefix}: node id '{nid}' already exists")
                continue
            working["nodes"].append(patch.node.model_dump(exclude_none=True))

        elif isinstance(patch, RemoveNode):
            nid = patch.nodeId
            if nid not in _node_ids(working):
                errors.append(f"{prefix}: node '{nid}' not found")
                continue
            working["nodes"] = [n for n in working["nodes"] if n.get("id") != nid]
            working["edges"] = [
                e
                for e in working["edges"]
                if e.get("source") != nid and e.get("target") != nid
            ]

        elif isinstance(patch, UpdateNode):
            nid = patch.nodeId
            if nid not in _node_ids(working):
                errors.append(f"{prefix}: node '{nid}' not found")
                continue
            for node in working["nodes"]:
                if node.get("id") != nid:
                    continue
                if patch.data is not None:
                    node["data"] = {**(node.get("data") or {}), **patch.data}
                if patch.position is not None:
                    node["position"] = patch.position.model_dump()

        elif isinstance(patch, AddEdge):
            eid = patch.edge.id
            src, tgt = patch.edge.source, patch.edge.target
            ids = _node_ids(working)
            if eid in _edge_ids(working):
                errors.append(f"{prefix}: edge id '{eid}' already exists")
                continue
            if src not in ids or tgt not in ids:
                errors.append(f"{prefix}: source/target missing ({src} -> {tgt})")
                continue
            working["edges"].append(patch.edge.model_dump(exclude_none=True))

        elif isinstance(patch, RemoveEdge):
            eid = patch.edgeId
            if eid not in _edge_ids(working):
                errors.append(f"{prefix}: edge '{eid}' not found")
                continue
            working["edges"] = [e for e in working["edges"] if e.get("id") != eid]

        elif isinstance(patch, UpdateEdge):
            eid = patch.edgeId
            if eid not in _edge_ids(working):
                errors.append(f"{prefix}: edge '{eid}' not found")
                continue
            for edge in working["edges"]:
                if edge.get("id") != eid:
                    continue
                if patch.label is not None:
                    edge["label"] = patch.label
                if patch.data is not None:
                    edge["data"] = {**(edge.get("data") or {}), **patch.data}

        else:
            errors.append(f"{prefix}: unsupported patch type")

    return {
        "ok": len(errors) == 0,
        "errors": errors,
        "graph": working,
    }