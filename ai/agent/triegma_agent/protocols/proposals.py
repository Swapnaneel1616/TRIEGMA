"""Architect Proposal + Graph Patch contracts"""

from __future__ import annotations

from typing import Annotated, Any , Literal, Union

from pydantic import BaseModel , Field

class Position(BaseModel):
    x: float
    y: float

class PatchNode(BaseModel):
    id: str
    type: Literal["service"] = "service"
    position: Position
    data: dict[str, Any]


class PatchEdge(BaseModel):
    id: str
    source: str
    target: str
    label: str | None = None
    data: dict[str, Any] = Field(default_factory=dict)


class AddNode(BaseModel):
    op: Literal["add_node"]
    node: PatchNode

class RemoveNode(BaseModel):
    op: Literal["remove_node"]
    nodeId: str

class UpdateNode(BaseModel):
    op: Literal["update_node"]
    nodeId: str
    data: dict[str, Any] | None = None
    position: Position | None = None

class AddEdge(BaseModel):
    op: Literal["add_edge"]
    edge: PatchEdge

class RemoveEdge(BaseModel):
    op: Literal["remove_edge"]
    edgeId: str

class UpdateEdge(BaseModel):
    op: Literal["update_edge"]
    edgeId: str
    label: str| None = None
    data: dict[str,Any] | None = None


GraphPatch = Annotated[
    Union[AddNode , RemoveNode , UpdateNode, AddEdge , RemoveEdge , UpdateEdge],
    Field(discriminator="op")
]

class Tradeoff(BaseModel):
    chose: str
    rejected: str
    why: str


class ArchitectProposal(BaseModel):
    proposalId: str = ""
    summary: str
    rationale: list[str] = Field(default_factory=list)
    tradeoffs: list[Tradeoff] = Field(default_factory=list)
    patches: list[GraphPatch] = Field(default_factory=list)
    risksCalledOut: list[str] = Field(default_factory=list)
    alignmentToBrief: list[str] = Field(default_factory=list)