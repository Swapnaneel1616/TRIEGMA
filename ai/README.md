# AI

Multi-agent system-design workflow for Triegma.

```text
ai/
  agent/     Intake → complexity → interviewer → architect → judge
```

**Status:** stub — not wired in the v1 UI.

Agents will consume `ArchitectureGraph` / workspace versions from `@triegma/shared` and propose canvas diffs with user consent.

## Planned flow

1. User designs on the board (client)
2. Agent reads the active version graph
3. Agent suggests architecture improvements or interview questions
4. User accepts / rejects patches applied to the board

## Run (later)

```bash
cd ai/agent
# npm install && npm run dev
```
