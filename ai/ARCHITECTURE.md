# Triegma AI — Architecture & Methods

**Living design doc** for the multi-agent system that powers TriegmaBot / Architect advice on the board.

Keep model IDs and library versions **current** (re-check [OpenAI models](https://developers.openai.com/api/docs/models) and LangGraph docs when upgrading). Do not hardcode stale model names in agent code — use `foundation/models.yaml`.

Related:

- High-level AI index: [`README.md`](./README.md)
- Package map: [`agent/triegma_agent/README.md`](./agent/triegma_agent/README.md)
- Shared graph types: `packages/shared` (`ArchitectureGraph`, `GraphPatch`)

---

## 1. What we are building

### 1.1 Product context

**Triegma** is a system-design playground: **Draw · Develop · Deploy**.

| Piece | Owns |
|-------|------|
| **Frontend** (`client/`) | React Flow canvas, Local → Dockerized → Cloud versions, microservice designer, workspaces |
| **Backend** (`server/`, Go direction) | Persist workspaces/graphs; later auth + proxy to AI |
| **AI** (`ai/agent/triegma_agent/`) | Multi-agent brain: advise, critique, propose canvas diffs |
| **Shared** (`packages/shared`) | Contracts both UI and AI respect |

### 1.2 What the AI does vs the app

| App does | AI does |
|----------|---------|
| Stores and renders the graph | Reads a digest / copy of the graph |
| User edits nodes and edges | Suggests **what’s better**, finds risks, proposes **GraphPatch** ops |
| Applies patches **only after Accept** | Never silent-applies to the live board |
| UX / demos / localStorage (v1) | Orchestrates specialists, judges quality, meters tokens |

**One line:** the app is the design surface; the AI is a proposal engine with consent.

### 1.3 V1 modes (locked)

| Mode | User intent | AI behavior |
|------|-------------|-------------|
| **`advise`** | “What’s better?” compare options | Tradeoffs, recommendation; patches optional |
| **`critique`** | “What’s wrong?” | Findings / SPOFs / gaps; may lead to patches |
| **`evolve`** | Local → Docker → Cloud | Structured migration as GraphPatches |
| **`repair`** | Fix missing / broken pieces | Targeted GraphPatches |

Interview / free chat = later versions.

---

## 2. Named architecture

### 2.1 Official name (use this in docs / resume)

> **Orchestrated multi-agent workflow (LangGraph)**  
> with **intent routing**, **blackboard state**, **generator–critic**, and **tool-verified graph patches**.

**Package style:** modular monolith — microservice-style folders (`agents`, `adapters`, `engine`, …), **one process** in V1. True split deployables come later if needed.

### 2.2 Topology

```text
                    ┌────────────┐
                    │   START    │
                    └─────┬──────┘
                          ▼
                    ┌────────────┐
                    │   Intake   │  intent + brief
                    └─────┬──────┘
                          ▼
                 ┌──────────────────┐
                 │ Context Librarian│  graph digest (V1.2+)
                 └────────┬─────────┘
                          ▼
                 ┌──────────────────┐
                 │ Complexity /     │  model tier (V1.6+)
                 │ Intent Router    │
                 └────────┬─────────┘
          ┌───────────────┼───────────────┐
          ▼               ▼               ▼
     advise path    critique path   evolve/repair
          │               │               │
          ▼               ▼               ▼
      ┌───────┐      ┌───────┐       ┌────────┐
      │Advisor│      │Critic │       │ Critic │
      └───┬───┘      └───┬───┘       └───┬────┘
          │              ▼               ▼
          │         ┌───────┐       ┌─────────┐
          │         │Advisor│       │Architect│
          │         └───┬───┘       └────┬────┘
          └──────┬──────┘                │
                 ▼                       ▼
        ┌────────────────┐    ┌────────────────────┐
        │ Tradeoffs (opt)│    │ Patch Validator    │  pure Python
        └────────┬───────┘    └─────────┬──────────┘
                 │                      ▼
                 │            ┌────────────────────┐
                 │            │ Guardrails         │
                 └────────────┴─────────┬──────────┘
                                        ▼
                              ┌────────────────────┐
                              │ Judge (LLM-as-judge)│
                              └─────────┬──────────┘
                         pass / revise (max 2)
                                        ▼
                              ┌────────────────────┐
                              │ Explainer          │
                              └─────────┬──────────┘
                                        ▼
                              Usage report + END
```

### 2.3 Control principles

1. **Engine owns edges** — agents do not call each other.
2. **Adapters own I/O** — agents never call OpenAI directly.
3. **Tools are deterministic** — validation is code, not “trust the model.”
4. **Hard caps** — max revises, max patches, max cost/run (when enabled).
5. **Human consent** — proposals only until the UI accepts patches (V2+).

---

## 3. Agentic patterns — catalog and our choices

### 3.1 Patterns we evaluated

| Pattern | Idea | Triegma choice |
|---------|------|----------------|
| **ReAct** | Thought → Action (tool) → Observation → loop | Optional **inside** a hard node; **not** the global architecture |
| **Plan-and-Execute** | Plan steps, then run them | Lightly via **fixed staged graph**, not a free planner |
| **Orchestrator–worker** | Supervisor assigns specialists | **Primary** |
| **Router / intent** | Classify then branch | **Primary** (4 modes) |
| **Generator–critic** | Propose then score/revise | **Primary** (Advisor/Architect → Judge) |
| **Reflection** | Same model self-critiques | Prefer **separate Judge** + code validator |
| **Debate / swarm** | Agents argue / hand off freely | **Not V1** (cost, flakiness) |
| **Blackboard** | Shared mutable state | **Yes** = LangGraph `AgentState` |
| **Tool-calling agent** | LLM picks tools from schema | **Yes** for digest/validate; bounded |
| **RAG agent** | Retrieve then answer | **V2+** |
| **Best-of-N / ensemble** | Several proposals, pick best | **V2+** on hard evolve |
| **HITL** | Pause for human input | **V2+** (interview / approvals) |

### 3.2 Why not “pure ReAct” as the product?

- Triegma needs **predictable modes** and **schema-valid GraphPatches**.
- Unbounded ReAct loops burn tokens and are hard to eval.
- We still allow ReAct-style tool loops **inside** a specialist when useful.

---

## 4. Methods & practices (how we work)

### 4.1 Orchestration

| Method | Implementation |
|--------|----------------|
| Graph API | LangGraph `StateGraph`, `START` / `END`, conditional edges |
| State | TypedDict / Pydantic in `foundation/state.py` |
| Entry | CLI `python -m triegma_agent.forge` (V1); HTTP later (V2) |

### 4.2 LLM access

| Method | Implementation |
|--------|----------------|
| Gateway | `adapters/llm.py` only |
| Client API | LangChain `init_chat_model("openai:<id>")` (or equivalent current API) |
| Config | `foundation/models.yaml` — **update IDs when OpenAI ships new ones** |
| Secrets | `ai/.env` — `OPENAI_API_KEY`, never commit |

### 4.3 Model routing (keep current)

Default tiers (verify on OpenAI docs before release):

| Tier | Example ID | Typical nodes |
|------|------------|---------------|
| Efficient | `gpt-6-luna` | Intake, Explainer, high-volume |
| Default | `gpt-6.2-sol` | Advisor, Critic, Architect (normal) |
| Flagship | `gpt-6.3-astra` | Judge; Architect on high complexity / revise |

Also available when useful: `gpt-6.1-terra`, `gpt-6.2-astra`. Prefer **config**, not hardcoding in prompts.

### 4.4 Quality & safety

| Method | Role |
|--------|------|
| Structured output | Advice objects + ArchitectProposal / GraphPatch JSON |
| Patch validator | Dry-apply on a **copy** of the graph in Python |
| Guardrails | Schema, max ops, redact secrets, deny auto-apply |
| LLM-as-judge | Rubric: grounding, validity, usefulness, risk honesty |
| Revise loop | On judge fail, back to Architect/Advisor, **max 2** |
| Evals | Golden cases per mode; pass-rate + cost/latency |

### 4.5 Observability

| Method | Role |
|--------|------|
| LangSmith | Traces per node/run (`LANGSMITH_TRACING`, API key, project) |
| Usage accountant | Per call: `run_id`, node, model, tokens, latency, est. $ |
| Local log | `triegma_agent/logs/usage.jsonl` (gitignored contents) |

### 4.6 Efficiency (V1.6+)

| Method | Role |
|--------|------|
| Exact cache | Key = hash(node, model, graph digest, message) |
| Complexity strategy | low → Luna/Sol; high → Astra |
| Budget killswitch | Abort if projected cost > `MAX_RUN_USD` |

### 4.7 Frontend / backend methods (later)

| Layer | Method |
|-------|--------|
| Frontend | Feature-based React SPA; TriegmaBot feature calls API; apply GraphPatch on Accept |
| Backend | REST for workspaces; proxy/auth agent runs; Go API aligned with `@triegma/shared` |
| Contracts | Prefer GraphPatch over full graph rewrite |

---

## 5. Package map (`triegma_agent/`)

| Package | Responsibility | Now vs later |
|---------|----------------|--------------|
| `foundation/` | State, config, `models.yaml` | V1 |
| `protocols/` | Intents, advice, proposals | V1 (schemas harden over steps) |
| `engine/` | LangGraph + routing | V1 |
| `agents/` | Intake, Advisor, Explainer, Critic, Architect, Judge, Librarian | V1.1→V1.5 |
| `adapters/` | OpenAI, LangSmith, cache | V1 (`llm`); cache V1.6 |
| `tools/` | Digest, patch validator | V1.2 / V1.4 |
| `security/` | Guardrails, redact | V1.4 |
| `strategy/` | Complexity → tier | V1.6 |
| `memory/` | Cross-run prefs | V2–V3 |
| `scenarios/` | Fixtures + evals | V1.2 / V1.7 |
| `forge.py` | CLI | V1 |
| `logs/` | Usage JSONL | V1 |

**Rules:** agents never import agents; all LLM I/O through adapters; tools stay pure Python.

---

## 6. Agent roster (in depth)

| Agent | Responsibility | Typical model tier |
|-------|----------------|--------------------|
| **Intake** | Intent + brief; sanitize | Luna |
| **Librarian** | Graph digest, inventory, gaps | Luna / Terra |
| **Advisor** | What’s better; tradeoffs | Sol (Astra if hard) |
| **Critic** | Risks, SPOFs, missing pieces | Sol |
| **Architect** | ArchitectProposal + GraphPatches | Sol → Astra on escalate |
| **Alternatives** (optional) | Competing designs | Sol |
| **Judge** | Rubric accept/revise | Astra (or Sol in cheap eval mode) |
| **Explainer** | Human-facing summary | Luna / Sol |
| **Usage** | Aggregate meters | Code |

---

## 7. Data & fine-tuning stance

| Asset | Role |
|-------|------|
| `ai/agent/eval/` | Generators + SFT/eval JSONL tooling |
| `ai/datasets/` | Raw dumps (gitignored) |
| `ai/agent/train/` | Optional QLoRA / HPC kit |

**V1 product path does not depend on fine-tuning.** Diverged HPC runs are not the delivery vehicle. Reuse a **tiny** golden slice for evals. Optional specialized fine-tune = **V4** consideration only, still behind the orchestrator.

---

## 8. Version roadmap — what we will be doing

### V1 — Foundation (current)

**Achieve:** Brain works from CLI; four modes; safe proposals; traces + tokens.

| Step | What we do |
|------|------------|
| **V1.0** | Env + LangSmith + modes locked |
| **V1.1** | `intake → advisor → explainer` + usage + traces |
| **V1.2** | Librarian + fixtures; grounded advice |
| **V1.3** | Router + critic; all four modes |
| **V1.4** | Architect + validator + guardrails |
| **V1.5** | Judge + revise ≤ 2 |
| **V1.6** | Cache + complexity routing + budget |
| **V1.7** | Mini eval harness |
| **V1.8** | Checklist → **V1 complete** |

**Out of V1:** full interview, RAG, best-of-N, React wiring required, fine-tune required.

### V2 — Product integration

**Achieve:** Brain in the app.

- FastAPI (or Go → Python): `POST /agent/run`
- React TriegmaBot: advice + patch Accept/Reject
- RAG over catalog / guides
- HITL interrupts
- Best-of-N on hard evolve
- Dev/prod LangSmith projects

**Exit:** Board demo — ask → accept → canvas updates.

### V3 — Reliability & depth

**Achieve:** Measured and harder to regress.

- Larger evals + CI gates
- Heuristic simulators (SPOF, cache/queue, tier rules)
- Memory (prefs, past accepts)
- Budgets, audit, stronger security
- Interview / compare-tiers polished

### V4 — Scale & specialization

**Achieve:** Multi-user, cost-efficient.

- Optional fine-tuned GraphPatch head (orchestrator remains owner)
- Multi-tenant auth/quotas
- Async long jobs
- Skill plugins, prompt A/B

### V5 — Platform

**Achieve:** Org-ready AI layer.

- Org policies, SSO, compliance exports
- Skill marketplace, portfolio insights
- SLOs, multi-provider failover
- Long-horizon redesign with human checkpoints

```text
V1  Brain works (CLI)
V2  Brain in the app
V3  Brain is trustworthy & measured
V4  Brain is efficient & multi-user
V5  Brain is a platform
```

---

## 9. Frontend & backend architecture (companion)

### 9.1 Frontend (already)

- **Feature-based** Vite + React + React Flow SPA
- Context for theme / bot / board callbacks
- localStorage workspaces until server lands
- AI UI lives under `features/triegma-bot` (wire in V2)

### 9.2 Backend (planned)

- Persist `Workspace` / versions / graphs
- Later: auth, quotas, agent run proxy
- Language direction: **Go** API with shared contracts
- Must not embed OpenAI keys in the browser

### 9.3 Request/response shape (target)

```text
Request:  { run_id?, message, graph, tier, mode? }
Response: { run_id, intent, user_reply, advice?, critique?, proposal?, judge?, usage[] }
```

`proposal.patches` align with `GraphPatch` in `@triegma/shared`.

---

## 10. Security & secrets

- Keys only in `ai/.env` (gitignored)
- Never commit `.env`, never paste keys in chat
- Redact secrets before LLM prompts / logs
- Rotate any key that was exposed
- Judge + guardrails treat model output as untrusted until validated

---

## 11. Non-goals (explicit)

- Single mega-prompt “do all of Triegma”
- Unbounded multi-agent debate as default
- Silent mutation of the user’s board
- Shipping diverged fine-tune adapters as the V1 product
- Browser-held OpenAI keys

---

## 12. Success criteria

| Gate | Signal |
|------|--------|
| V1.1 | CLI advice + usage + LangSmith trace |
| V1.8 | All four modes; validator; judge; evals smoke-green |
| V2 | Accept patch on board updates canvas |
| V3 | CI eval threshold holds across prompt changes |

---

## 13. Document maintenance

When you change orchestration, modes, or model policy:

1. Update this file.
2. Update `foundation/models.yaml` IDs from current OpenAI docs.
3. Keep package READMEs in sync with real folders.

**Status:** Design locked for V1; implementation starts at **V1.1** (`forge` + intake/advisor/explainer + `adapters/llm`).
