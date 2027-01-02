"""Deterministic ARchitecture Graph -> GraphDigest tool(no LLM)
Matches the Typescript contracts in index.ts 
-ArchitectureGraph -> {nodes , edges}
-GraphDigest -> {tierGuess , nodes , edges , stats , warnings}

Making sure the LLM gets the json format cleanly since while sending the Json from the UI will have noise
And we dont want to deal with the noise in the LL and increase the token usage
"""

from __future__ import annotations
from typing import Any

_CACHE_HINTS = ("redis", "memcached", "cache", "elasticache", "cdn")
_QUEUE_HINTS = ("kafka", "rabbit", "sqs", "pubsub", "queue", "broker", "nats", "event")
_DB_HINTS = ("postgres", "mysql", "mongo", "cassandra", "dynamo", "neon", "supabase", "db", "sql", "rds")
_API_HINTS = ("api", "gateway", "server", "backend", "service", "worker", "express", "fastapi", "go", "node")


#Merging a node's id, catalogId, label, topic, provider, badge into one lowercase string so keyword heuristics
def _blob(node:dict[str,Any]) -> str:
    """Lowercase searchable string from one ArchitectureNode's metadata"""
    data = node.get("data") or {}
    parts = [
        str(node.get("id") or ""),
        str(data.get("catalogId") or ""),
        str(data.get("label") or ""),
        str(data.get("category") or ""),
        str(data.get("topic") or ""),
        str(data.get("subtopic") or ""),
        str(data.get("provider") or ""),
        str(data.get("badge") or ""),
    ]
    return " ".join(parts).lower()

#Helper function if any keyword like(postgres , redis) appears in the string
def _has_any(text: str , hints: tuple[str, ...]) -> bool:
    return any(h in text for h in hints)

#Main Function -> Loops through all nodes and edges, strips UI junk, counts APIs/DBs/caches/queues, catches broken edges, orphan (unconnected) nodes, and single-node DBs
def digest_graph(graph: dict[str, Any] | None) -> dict[str, Any]:
    """
    Compress raw React Flow / ArchitectureGraph JSON into a factual digest dict.
    Pure Python: strips UI noise (x/y positions, icons), counts components,
    and flags deterministic structural warnings (orphans, broken edges, SPOFs).
    """
    if not graph or not isinstance(graph, dict):
        return {
            "nodes": [],
            "edges": [],
            "stats": {
                "nodeCount": 0,
                "edgeCount": 0,
                "cacheCount": 0,
                "queueCount": 0,
                "dbCount": 0,
                "apiCount": 0,
            },
            "warnings": ["No architecture graph provided."],
        }
    raw_nodes = graph.get("nodes") or []
    raw_edges = graph.get("edges") or []
    digest_nodes: list[dict[str, Any]] = []
    node_ids: set[str] = set()
    cache_count = 0
    queue_count = 0
    db_count = 0
    api_count = 0
    warnings: list[str] = []
    for n in raw_nodes:
        nid = str(n.get("id") or "").strip()
        if not nid:
            continue
        node_ids.add(nid)
        data = n.get("data") or {}
        text = _blob(n)
        is_db = bool(data.get("database")) or _has_any(text, _DB_HINTS)
        is_cache = _has_any(text, _CACHE_HINTS)
        is_queue = _has_any(text, _QUEUE_HINTS)
        is_api = (not is_db and not is_cache and not is_queue) and (
            _has_any(text, _API_HINTS) or data.get("topic") == "backend"
        )
        if is_cache:
            cache_count += 1
        if is_queue:
            queue_count += 1
        if is_db:
            db_count += 1
        if is_api:
            api_count += 1
        db_cfg = data.get("database") or {}
        if isinstance(db_cfg, dict) and db_cfg.get("replication") == "none":
            warnings.append(
                f"Database '{data.get('label', nid)}' has replication='none' (potential SPOF)."
            )
        internals = data.get("internals") or {}
        has_internals = bool(
            isinstance(internals, dict)
            and (internals.get("designed") or internals.get("services"))
        )
        digest_nodes.append(
            {
                "id": nid,
                "label": str(data.get("label") or nid),
                "topic": data.get("topic"),
                "catalogId": str(data.get("catalogId") or "unknown"),
                "badge": data.get("badge"),
                "hasInternals": has_internals,
            }
        )
    digest_edges: list[dict[str, Any]] = []
    connected_ids: set[str] = set()
    for e in raw_edges:
        eid = str(e.get("id") or "").strip()
        src = str(e.get("source") or "").strip()
        tgt = str(e.get("target") or "").strip()
        edata = e.get("data") or {}
        kind = str(edata.get("kind") or e.get("label") or "generic")
        if src not in node_ids or tgt not in node_ids:
            warnings.append(
                f"Broken edge '{eid}': references missing node ({src} -> {tgt})."
            )
            continue
        connected_ids.add(src)
        connected_ids.add(tgt)
        digest_edges.append(
            {
                "id": eid,
                "source": src,
                "target": tgt,
                "kind": kind,
            }
        )
    if len(node_ids) > 1:
        orphans = sorted(node_ids - connected_ids)
        if orphans:
            warnings.append(f"Disconnected (orphan) nodes: {', '.join(orphans)}.")
    if api_count > 0 and db_count == 0:
        warnings.append("Backend/API node(s) detected with no database node.")
    if len(node_ids) >= 3 and cache_count == 0:
        warnings.append(
            "No cache layer detected (fine for small workloads; review if read-heavy)."
        )
    return {
        "nodes": digest_nodes,
        "edges": digest_edges,
        "stats": {
            "nodeCount": len(digest_nodes),
            "edgeCount": len(digest_edges),
            "cacheCount": cache_count,
            "queueCount": queue_count,
            "dbCount": db_count,
            "apiCount": api_count,
        },
        "warnings": warnings,
    }

def format_digest_text(digest: dict[str, Any]) -> str:
    """Turn a GraphDigest dict into a compact, readable block for LLM prompts."""
    stats = digest.get("stats") or {}
    if stats.get("nodeCount", 0) == 0:
        return "No canvas graph attached."
    lines = [
        (
            f"Stats: {stats.get('nodeCount', 0)} nodes, {stats.get('edgeCount', 0)} edges "
            f"(api={stats.get('apiCount', 0)}, db={stats.get('dbCount', 0)}, "
            f"cache={stats.get('cacheCount', 0)}, queue={stats.get('queueCount', 0)})"
        ),
        "",
        "Nodes:",
    ]
    id_to_label: dict[str, str] = {}
    for n in digest.get("nodes") or []:
        id_to_label[n["id"]] = n["label"]
        extras = [n.get("catalogId") or ""]
        if n.get("topic"):
            extras.append(f"topic={n['topic']}")
        if n.get("hasInternals"):
            extras.append("has_internals")
        lines.append(
            f"- [{n['id']}] {n['label']} ({', '.join(x for x in extras if x)})"
        )
    lines.append("")
    lines.append("Edges:")
    for e in digest.get("edges") or []:
        s_lbl = id_to_label.get(e["source"], e["source"])
        t_lbl = id_to_label.get(e["target"], e["target"])
        lines.append(
            f"- [{e['id']}] {s_lbl} ({e['source']}) --[{e['kind']}]--> {t_lbl} ({e['target']})"
        )
    warnings = digest.get("warnings") or []
    if warnings:
        lines.append("")
        lines.append("Deterministic warnings:")
        for w in warnings:
            lines.append(f"- {w}")
    return "\n".join(lines)
