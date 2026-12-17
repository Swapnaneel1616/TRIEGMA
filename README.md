# Triegma

<p align="center">
  <img src="assets/triegma-logo-still.jpg" alt="Triegma" width="280" />
</p>

<p align="center">
  <strong>Draw · Develop · Deploy</strong><br />
  System design playground + <strong>TriegmaBot</strong> — your architecture co-pilot
</p>

Design microservice architectures on a Figma-like board, break APIs into real services, compare versions, and get **AI advice grounded in your canvas** — with patches applied **only when you Accept**.

---

## See it in action

Product flow — entry → board → versions → **inner microservices** → TriegmaBot. One screen per step.

### 1 · Enter Triegma

![Home](docs/demo/frames/01-home.png)

### 2 · Pick a workspace

![Workspaces](docs/demo/frames/02-workspaces.png)

### 3 · Board — Cloud version

![Board Cloud](docs/demo/frames/03-board-cloud.png)

### 4 · Flip versions — Local

![Board Local](docs/demo/frames/04-board-local.png)

### 5 · Inside an API — microservices architecture

Open a node → Design your way. Cart · Order · Payment · Inventory, HTTP + ASYNC edges, codebase hooks.

![Inner architecture](docs/demo/frames/05-inner-architecture.png)

### 6 · TriegmaBot on the canvas

Ask about edges, versions, or what’s missing — coaching grounded in *this* board.

![TriegmaBot on board](docs/demo/frames/06-triegmabot-on-board.png)

---

### TriegmaBot — incoming

Architecture co-pilot for your canvas. **Advise · critique · evolve · repair** — patches land only when you **Accept**.

<p align="center">
  <video src="docs/demo/triegma-bot-promo.mp4" controls width="720"></video>
</p>

<p align="center"><em>Something big is landing on the board.</em> · <a href="docs/demo/triegma-bot-promo.mp4">Open promo</a></p>

Live artboards (optional): `npm run dev` → [Product Flow](http://localhost:5173/design/Triegma-v1-Product-Flow.html) · [frame stills](docs/demo/frames/)

---

## TriegmaBot (USP)

| Without TriegmaBot | With TriegmaBot |
|--------------------|-----------------|
| You drag boxes alone | Co-pilot advises, critiques, proposes diffs |
| Generic chat paste | Grounded on **your** nodes, edges, warnings |
| One-shot “optimal” dump | Modes: **advise · critique · evolve · repair** |
| Silent AI mutations | **Accept / Reject** only |

### How the bot routes (context flows)

```text
Intake
  ├─ D  chat / off-topic          → short reply
  ├─ B  empty board + build       → greenfield advise (Guided Build later)
  ├─ A  canvas has nodes          → Librarian digest → advise / critique
  └─ C  codebase upload (later)   → repo inventory → diagram proposal
```

Details: [`ai/ARCHITECTURE.md`](ai/ARCHITECTURE.md) §2.3.

### Try TriegmaBot now (CLI)

```powershell
cd ai/agent
.\.venv\Scripts\Activate.ps1
$env:PYTHONPATH = (Get-Location).Path
python -m triegma_agent.forge "What is missing or risky in my current architecture?" --graph triegma_agent/scenarios/fixtures/sample_board.json
```

---

## Index

1. [See it in action](#see-it-in-action)
2. [TriegmaBot (USP)](#triegmabot-usp)
3. [Live pages](#live-pages)
4. [What you can do on the board](#what-you-can-do-on-the-board)
5. [Repository layout](#repository-layout)
6. [How to run](#how-to-run)
7. [License](#license)

---

## Live pages

With the client running (`npm run dev`):

| Page | URL |
|------|-----|
| **Home** | [http://localhost:5173/](http://localhost:5173/) |
| **Workspaces** | [http://localhost:5173/workspaces](http://localhost:5173/workspaces) |
| **Board** | `http://localhost:5173/board/:id` |
| **Product flow** | [http://localhost:5173/design/Triegma-v1-Product-Flow.html](http://localhost:5173/design/Triegma-v1-Product-Flow.html) |

Typical path: **Home → Enter Triegma → Demo or New workspace → Board → ask TriegmaBot**.

---

## What you can do on the board

| Piece | What you do |
|--------|-------------|
| **Palette** | Add AWS / Azure / brand / custom services |
| **Canvas** | Connect nodes (http, sql, cache…). Delete with ✕ or keyboard |
| **Versions** | Switch or create versions (names are yours — not locked to Local/Docker/Cloud) |
| **Infra nodes** | Redis, LB, DB, rate limiter — tradeoffs + cloud alternatives |
| **API → Design your way** | Microservices, classes, DB engine, custom attachments |
| **TriegmaBot** | Grounded advice / critique; Accept patches (UI panel wires in V2) |

Data for v1 lives in the browser (`localStorage` key `triegma.workspaces.v2`) until `server/api` is wired.

---

## Repository layout

```text
triegma/
├── client/                 # Vite + React + React Flow
├── server/                 # API + workers (stubs → V2)
├── ai/agent/triegma_agent/ # TriegmaBot (LangGraph)
├── packages/shared/        # ArchitectureGraph, GraphPatch
├── design/                 # Interactive product-flow HTML
├── docs/demo/              # Promo + (optional) UI walkthrough capture
├── assets/
├── README.md
└── LICENSE
```

| Area | Responsibility |
|------|----------------|
| **client** | Board, demos, workspaces |
| **ai** | TriegmaBot — advise / critique / evolve / repair |
| **server** | Persist workspaces; proxy agent runs (later) |
| **packages/shared** | Shared graph contracts |

### Roadmap

1. **Playground** — Client board, versions, demos  
2. **AI foundation** — V1.2 grounded CLI done; V1.3+ conditional flows + Critic  
3. **Server + TriegmaBot UI** — Bot panel; Accept patches on canvas  
4. **Guided Build + codebase→diagram** — Step-by-step `(i)` tradeoffs; repo upload  

---

## How to run

### Client

**Node.js 20+**

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

### TriegmaBot

**Python 3.11+**, `ai/.env` with `OPENAI_API_KEY`

```powershell
cd ai/agent
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -U -r requirements.txt
$env:PYTHONPATH = (Get-Location).Path
python -m triegma_agent.forge "Design a URL shortener from scratch"
```

More: [`ai/README.md`](ai/README.md) · [`ai/ARCHITECTURE.md`](ai/ARCHITECTURE.md)

| Command | Where | What |
|---------|--------|------|
| `npm run dev` | root / `client` | Vite |
| `npm run build` | root / `client` | Production build |
| `npm run catalog:build` | `client` | Rebuild icon catalog |
| `python -m triegma_agent.forge "…"` | `ai/agent` | TriegmaBot CLI |

---

## License

Licensed under the [Apache License, Version 2.0](LICENSE).

```text
Copyright 2026 Triegma contributors
```
