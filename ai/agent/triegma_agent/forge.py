"""CLI entry: python -m triegma_agent.forge \"your question\"."""

from __future__ import annotations

import argparse
import uuid

from triegma_agent.engine.graph import build_graph
from triegma_agent.foundation import config


def main() -> None:
    parser = argparse.ArgumentParser(description="Triegma Architect (V1.1 advise)")
    parser.add_argument("message", nargs="+", help="User question")
    args = parser.parse_args()

    config.require_openai_key()
    message = " ".join(args.message).strip()
    run_id = str(uuid.uuid4())

    app = build_graph()
    result = app.invoke(
        {
            "run_id": run_id,
            "message": message,
            "usage": [],
            "errors": [],
        }
    )

    print("\n=== Reply ===\n")
    print(result.get("reply") or "(no reply)")
    print("\n=== Meta ===")
    print(f"run_id:  {run_id}")
    print(f"intent:  {result.get('intent')}")
    print(f"brief:   {result.get('brief')}")
    usage = result.get("usage") or []
    total = sum(float(u.get("est_usd") or 0) for u in usage)
    print(f"calls:   {len(usage)}  est_usd: ${total:.6f}")


if __name__ == "__main__":
    main()