# Triegma

**Draw · Develop · Deploy** — system design playground for backend architects.

Design architectures on a Figma-like board, break APIs into microservices, compare Local → Dockerized → Cloud versions, and (later) get AI help.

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
├── assets/              # Source icon packs (AWS / Azure / brands)
├── package.json         # Root scripts → client
├── README.md
└── .gitignore
```

| Area | Responsibility |
|------|----------------|
| **client** | Welcome, workspaces, board, palette, microservice designer, demos |
| **server** | Persist workspaces, auth (later), exports / jobs |
| **ai** | Multi-agent critique and guided system-design help |
| **packages/shared** | `ArchitectureGraph`, `Workspace`, versions, microservice internals |

---

## Roadmap (high level)

1. **Playground (now)** — Client-only board, versions, demos, localStorage  
2. **Server** — Persist workspaces/versions via `server/api`  
3. **AI** — Wire `ai/agent` to read graphs and suggest diffs  
4. **Deploy story** — Deeper Local / Docker / Cloud version tooling  

---

## Quick start (client)

```bash
cd client
npm install
npm run dev
```

Or from the repo root:

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

**Flow (no auth in v1):**

1. Home (`/`) — problem statement, Draw·Develop·Deploy, full walkthrough, per-demo explanations  
2. Workspaces → New workspace or open a Demo Board  
3. Board → add services → connect → configure / Design your way → Save / Export  

Workspaces live in `localStorage` (`triegma.workspaces.v2`) until `server/api` is connected.

### Useful scripts

| Command | Where | What |
|---------|--------|------|
| `npm run dev` | root or `client` | Vite dev server |
| `npm run build` | root or `client` | Production build |
| `npm run catalog:build` | `client` | Regenerate icon catalog from `assets/` |

---

## Design deck

With the client running:

[http://localhost:5173/design/Triegma-v1-Product-Flow.html](http://localhost:5173/design/Triegma-v1-Product-Flow.html)

Source also lives under `design/`.

---

## Legacy folders

Older trees (`apps/`, `web/`, `services/`) may still exist from earlier layout experiments.  
**Canonical paths are `client/`, `server/`, and `ai/`.** After you confirm `npm run dev` works from `client/`, you can delete the legacy folders locally (they are not required).

---

## License

Licensed under the [Apache License, Version 2.0](LICENSE).

```text
Copyright 2026 Triegma contributors
```
