"""CLI entry: python -m triegma_agent.forge "question" [--graph board.json] [--mode repair]."""

from __future__ import annotations

import argparse
import json
import uuid
from pathlib import Path
from typing import Any

from triegma_agent.engine.graph import build_graph
from triegma_agent.foundation import config


def _load_graph(path_str: str | None) -> dict[str, Any] | None:
    if not path_str:
        return None
    path = Path(path_str)
    if not path.is_file():
        raise FileNotFoundError(f"Graph file not found: {path}")
    return json.loads(path.read_text(encoding="utf-8"))


def main() -> None:
    parser = argparse.ArgumentParser(description="Triegma Architect (V1.4 proposals)")
    parser.add_argument("message", nargs="+", help="User question")
    parser.add_argument(
        "--graph",
        dest="graph_path",
        default=None,
        help="Path to ArchitectureGraph JSON",
    )
    parser.add_argument(
        "--mode",
        dest="mode",
        default=None,
        choices=["advise", "critique", "evolve", "repair"],
        help="Override Intake intent for routing (e.g. force Critic with critique)",
    )
    args = parser.parse_args()

    config.require_openai_key()
    message = " ".join(args.message).strip()
    graph = _load_graph(args.graph_path)
    run_id = str(uuid.uuid4())

    initial_state: dict[str, Any] = {
        "run_id": run_id,
        "message": message,
        "usage": [],
        "errors": [],
    }
    if graph is not None:
        initial_state["graph"] = graph
    if args.mode:
        initial_state["mode"] = args.mode

    app = build_graph()
    result = app.invoke(initial_state)

    print("\n=== Reply ===\n")
    print(result.get("reply") or "(no reply)")
    print("\n=== Meta ===")
    print(f"run_id:     {run_id}")
    print(f"mode:       {result.get('mode') or args.mode or '(from intake)'}")
    print(f"intent:     {result.get('intent')}")
    print(f"brief:      {result.get('brief')}")
    print(f"has_digest: {bool(result.get('digest'))}")
    digest = result.get("digest") or {}
    stats = digest.get("stats") or {}
    print(
        f"graph:      {stats.get('nodeCount', 0)} nodes, "
        f"{stats.get('edgeCount', 0)} edges, "
        f"warnings={len(digest.get('warnings') or [])}"
    )
    usage = result.get("usage") or []
    nodes = [u.get("node") for u in usage]
    total = sum(float(u.get("est_usd") or 0) for u in usage)
    print(f"llm_nodes:  {nodes}")
    print(f"calls:      {len(usage)}  est_usd: ${total:.6f}")

    if "proposal_ok" in result:
        proposal = result.get("proposal") or {}
        patches = proposal.get("patches") or []
        print("\n=== Proposal ===")
        print(f"proposal_ok: {result.get('proposal_ok')}")
        print(f"summary:     {proposal.get('summary') or '(none)'}")
        print(f"patches:     {len(patches)}")
        for i, patch in enumerate(patches):
            print(f"  [{i}] {json.dumps(patch)}")
        preview = result.get("proposal_preview") or {}
        if result.get("proposal_ok"):
            print(
                f"preview:     {len(preview.get('nodes') or [])} nodes, "
                f"{len(preview.get('edges') or [])} edges"
            )

    errors = result.get("errors") or []
    if errors:
        print("\n=== Errors ===")
        for err in errors:
            print(f"- {err}")


if __name__ == "__main__":
    main()