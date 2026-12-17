# `scenarios`

Fixtures and evaluation cases — not production agent logic.

## Now (V1)

| Area | Purpose |
|------|---------|
| `fixtures/` | Sample `ArchitectureGraph` JSON for **Flow A** (board-grounded) tests — e.g. `sample_board.json` |
| `evals/` (V1.7) | Golden advise/critique/evolve/repair cases across Flows A/B/D |

Put runtime usage JSONL under `triegma_agent/logs/` (not here).

### Flow A fixture notes

Fixtures should include intentional gaps (orphan nodes, `replication: "none"`, missing queue edges) so Librarian warnings and Critic/Advisor grounding can be verified with:

```powershell
python -m triegma_agent.forge "What is missing or risky?" --graph triegma_agent/scenarios/fixtures/sample_board.json
```

Empty-board / greenfield cases (Flow B) are tested **without** `--graph`.

## Future

- Codebase snapshot fixtures for Flow C
- Guided Build decision transcripts for Flow B HITL
- LangSmith datasets sync
- **Backend:** load fixtures for CI
- **Frontend:** “Try demo question” buttons wired to fixture ids
