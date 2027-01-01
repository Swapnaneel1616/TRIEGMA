from __future__ import annotations
from typing import Any , TypedDict

class UsageRecord(TypedDict , total = False):
    """One LLM call's accounting row"""
    run_id: str
    node: str
    model: str
    input_tokens: int
    output_tokens: int
    latency_ms: float
    est_usd: float

class AgentState(TypedDict, total = False):
    """
    Blackboard passed intake -> (librarian) ->advisor|critic -> explainer.

    total = false: fields can be missing until a node is filling them 
    """

    #Identity -> Unique id for the CLI runs
    run_id: str
    #messsage -> User's query 
    message: str

    #intake outputs(Label for advise/clarify or anything else)
    intent: str
    #Cleaned summary of user's request
    brief: str

    #adviosr output(Recommendation or advice)
    advice: str

    #Critic output(findings / risks)
    critique: str

    # Architect outputs (V1.4) — proposals only; never auto-applied
    proposal: dict[str, Any]
    proposal_ok: bool
    proposal_preview: dict[str, Any]

    #expaliner output(Short user facing answers for the query)
    reply: str

    #observability(List of token/$ spent on each LLM Call)
    usage: list[UsageRecord]

    # soft errors(Warnings without crashing the graphs)
    errors: list[str]

    graph: dict[str , Any]
    mode: str

    #Librarian outputs
    digest: dict[str, Any]
    digest_text: str