# Triegma AI

Multi-agent system-design brain for the Triegma board (**Draw · Develop · Deploy**).

The **app** (`client/`) owns the canvas. The **AI** proposes advice and optional `GraphPatch` ops — never silent-apply without user consent.

```text
ai/
  agent/           LangGraph package (triegma_agent) + eval/train tooling
  datasets/        Raw corpora for optional SFT / eval goldens (gitignored dumps)
```

**Status:** V1.2 grounded advise works (`forge --graph`); next is **V1.3** conditional Flows A/B/D + Critic.

Secrets live in `ai/.env` (gitignored): `OPENAI_API_KEY`, `LANGSMITH_*`. Never commit or paste keys.

---

## Architecture (pattern)

**Orchestrated multi-agent workflow (LangGraph)** with:

- Intent routing (`advise` | `critique` | `evolve` | `repair`)
- **Context flows** (board / greenfield / codebase / chat) — Librarian only when the canvas has nodes
- Shared blackboard state
- Generator → critic / judge
- Deterministic tools (digest, patch validator)
- Single LLM gateway (`adapters/`) + LangSmith traces

**Routing model:** Librarian runs only on **Flow A** (canvas has nodes). Empty-board design (**Flow B**), codebase→diagram (**Flow C**, V2+), and chat-only (**Flow D**) are separate edges — see [`ARCHITECTURE.md`](./ARCHITECTURE.md) §2.3.

Not a single free-form ReAct bot as the product core.

---

## Version roadmap

### V1 — Foundation (current)

**Achieve:** Working multi-agent advisor from CLI; modes work; safe proposals; traces + token usage.

| Include | Exclude (later) |
|---------|-----------------|
| Modes: advise, critique, evolve, repair | Interview (full), free chat |
| `triegma_agent/` modular package | Must-have React wiring |
| OpenAI via config (Luna / Sol / Astra — keep IDs current) | RAG |
| LangSmith + local usage logs | Best-of-N |
| Validator + guardrails + judge + revise | Fine-tune required |
| Mini eval suite | Go API required |

**Internal build steps:** V1.0 setup → V1.1 advise skeleton → V1.2 board digest + `--graph` → V1.3 **conditional** router (Flows A/B/D) + Critic + four modes → V1.4 patches → V1.5 judge → V1.6 cache/routing → V1.7 evals → **V1.8 checklist = V1 done**.

**Exit:** `python -m triegma_agent.forge "…"` works; patches proposed only; LangSmith shows runs.

---

### V2 — Product integration

**Achieve:** Brain in the product — board asks AI; user Accept/Reject patches.

- FastAPI (or Go → Python): `POST /agent/run`
- React TriegmaBot panel + apply `GraphPatch` on accept
- **Guided Build (Flow B):** step-by-step choices + tradeoff `(i)` popups (HITL)
- Start **Flow C** (codebase → diagram)
- RAG over catalog / guides
- Best-of-N on hard `evolve`
- Dev/prod LangSmith projects

**Exit:** Demo: ask on board → accept patch → canvas updates; guided empty-board build works.

---

### V3 — Reliability & depth

**Achieve:** Measured, remembered, harder to regress.

- Larger evals + CI gates
- Heuristic simulators (SPOF, missing cache/queue, tier rules)
- Memory (prefs, past accepts)
- Budget policies, stronger security/audit
- Polished interview / compare-tiers modes

**Exit:** Eval bar green; fewer prompt regressions.

---

### V4 — Scale & specialization

**Achieve:** Multi-user, cost-efficient, optional specialists.

- Optional fine-tuned patch JSON head (orchestrator still owns flow)
- Multi-tenant auth/quotas
- Async long jobs
- Skill plugins, A/B prompts

**Exit:** Shared workspaces; predictable unit cost.

---

### V5 — Platform

**Achieve:** Org-ready AI layer.

- Org model/mode policies, SSO, compliance exports
- Skill marketplace, portfolio insights
- SLOs, multi-provider failover
- Long-horizon redesign with human checkpoints

**Exit:** Enterprise-ready Draw · Develop · Deploy AI.

---

## How app layers connect (future)

| Layer | Role with AI |
|-------|----------------|
| **Frontend (`client/`)** | Board + TriegmaBot UI; send graph + message; apply patches on accept (V2+) |
| **Backend (`server/`)** | Persist workspaces; later proxy/auth to agent API (V2–V4) |
| **AI (`ai/agent/triegma_agent/`)** | Orchestrate agents; return advice + proposals + usage |
| **Shared (`packages/shared`)** | `ArchitectureGraph`, `GraphPatch` contracts |

---

## Quick links

- **Full architecture & methods:** [`ARCHITECTURE.md`](./ARCHITECTURE.md)
- Runtime package: [`agent/triegma_agent/README.md`](./agent/triegma_agent/README.md)
- Eval / datasets: [`agent/eval/README.md`](./agent/eval/README.md)
- Train (optional / parked for V1 product path): [`agent/train/README.md`](./agent/train/README.md)
