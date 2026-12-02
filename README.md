# Triegma

<p align="center">
  <img src="assets/triegma-logo-still.jpg" alt="Triegma" width="280" />
</p>

<p align="center">
  <strong>Draw · Develop · Deploy</strong><br />
  System design playground for backend architects
</p>

Design architectures on a Figma-like board, break APIs into microservices, compare **Local → Dockerized → Cloud** versions, and (later) get AI help. No account required in v1.

---

## Index

1. [What it looks like & how it works](#what-it-looks-like--how-it-works)
2. [Live pages](#live-pages)
3. [Repository layout](#repository-layout)
4. [How to run](#how-to-run)
5. [Product flow (HTML)](#product-flow-html)
6. [License](#license)

---

## What it looks like & how it works

Triegma is a browser playground for system design — closer to a design tool than a slide deck.

### Home

Brand welcome, hanging service icons, problem statement, Draw · Develop · Deploy, a full walkthrough, and demo boards with per-demo *problem* / *what you practice*.

![Triegma home](docs/screenshots/home.png)

### Workspaces

Your boards (localStorage today) plus **Demo Boards** — each with **Local → Dockerized → Cloud** versions already seeded.

![Workspaces and demo boards](docs/screenshots/workspaces.png)

### Board

Left palette (1000+ services), React Flow canvas, version switcher, Save / Export. Hover ✕ on a node to remove it.

![Board with palette and Local checkout graph](docs/screenshots/board.png)

| Piece | What you do |
|--------|-------------|
| **Palette** | Add AWS / Azure / brand / custom services (resizable; drawer on mobile) |
| **Canvas** | Connect nodes (http, sql, cache…). Delete wrong icons with ✕ or keyboard |
| **Versions** | Switch Local → Dockerized → Cloud; **+ Version** and rename |
| **Infra nodes** | Redis, EC2, rate limiter, LB, DB → tradeoffs + AWS / GCP / Azure alternatives |
| **API nodes** | **Design your way** — microservices inside the API box |

### Design your way (inside an API)

Open a backend API → add microservices by name → classes, DB engine, folders/files, and **custom** attachments with algorithms (rate limiter, retry, custom LB — no ALB/NLB here). **Save** the microservice, then **Save** the board.

![Microservice designer drawer](docs/screenshots/microservice-designer.png)

Data for v1 lives in the browser (`localStorage` key `triegma.workspaces.v2`) until `server/api` is wired.

---

## Live pages

With the client running (`npm run dev`):

| Page | URL |
|------|-----|
| **Home** | [http://localhost:5173/](http://localhost:5173/) |
| **Workspaces** | [http://localhost:5173/workspaces](http://localhost:5173/workspaces) |
| **Board** | `http://localhost:5173/board/:id` (open from Workspaces or a demo) |
| **Product flow deck** | [http://localhost:5173/design/Triegma-v1-Product-Flow.html](http://localhost:5173/design/Triegma-v1-Product-Flow.html) |

Typical path: **Home → Enter Triegma → Demo or New workspace → Board**.

---

## Repository layout

```text
triegma/
├── client/              # Frontend (Vite + React + React Flow)
├── server/              # Backend
│   ├── api/             # HTTP API (stub)
│   └── workers/         # Background jobs (stub)
├── ai/                  # Agents / LLM workflow (stub)
│   └── agent/
├── packages/
│   └── shared/          # Shared graph + workspace types
├── design/              # Static product-flow HTML deck
├── docs/screenshots/    # README UI captures
├── assets/              # Source icon packs (AWS / Azure / brands)
├── package.json         # Root scripts → client
├── README.md
├── LICENSE              # Apache-2.0
└── .gitignore
```

| Area | Responsibility |
|------|----------------|
| **client** | Home, workspaces, board, palette, microservice designer, demos |
| **server** | Persist workspaces, auth (later), exports / jobs |
| **ai** | Multi-agent critique and guided system-design help |
| **packages/shared** | `ArchitectureGraph`, `Workspace`, versions, microservice internals |

### Roadmap

1. **Playground (now)** — Client-only board, versions, demos, localStorage  
2. **Server** — Persist workspaces/versions via `server/api`  
3. **AI** — Wire `ai/agent` to read graphs and suggest diffs  
4. **Deploy story** — Deeper Local / Docker / Cloud version tooling  

> Legacy folders (`apps/`, `web/`, `services/`) may still exist from earlier layout experiments. Canonical paths are **`client/`**, **`server/`**, and **`ai/`**.

---

## How to run

**Requirements:** Node.js 20+

```bash
cd client
npm install
npm run dev
```

Or from the repo root:

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

### Scripts

| Command | Where | What |
|---------|--------|------|
| `npm run dev` | root or `client` | Vite dev server |
| `npm run build` | root or `client` | Production build |
| `npm run preview` | root or `client` | Preview production build |
| `npm run catalog:build` | `client` | Regenerate icon catalog from `assets/` |

---

## Product flow (HTML)

End-to-end product narrative (static deck):

- **Live (with client running):** [Triegma v1 Product Flow](http://localhost:5173/design/Triegma-v1-Product-Flow.html)  
- **Source in repo:** [`design/Triegma-v1-Product-Flow.html`](design/Triegma-v1-Product-Flow.html)

Also served from `client/public/design/` when the Vite app is up.

---

## License

Licensed under the [Apache License, Version 2.0](LICENSE).

```text
Copyright 2026 Triegma contributors
```
