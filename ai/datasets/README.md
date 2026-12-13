# External training sources (raw)

Raw corpora for Triegma Architect SFT conversion. **Not** the final chat JSONL — that lives in `ai/agent/eval/datasets/architect/`.

This tree is mostly gitignored (README + `*.py` / `*.md` scripts stay trackable).

## Layout

| Path | Source | Use |
|------|--------|-----|
| `adr/` | Parsed ADRs + DRAFT `ADR-data` | Tradeoff / decision spice |
| `instruct/` | HF `devpkprajapati/ai-system-design-instruct` | Long design briefs |
| `architectures/` | HF Technical-Architectures-Large **50k sample** | Filtered Mermaid → graphs |
| `primer/system-design-primer-master/` | donnemartin/system-design-primer | Classic interview solutions |
| `awesome/awesome-system-design-master/` | linnykoleh/awesome-system-design | 36 solutions + playbook |

## Rebuild HF exports

```powershell
py ai/datasets/_download_hf.py
```

## Convert into SFT

```powershell
node ai/agent/eval/convert-external-sources.mjs
node ai/agent/eval/merge-finetune-corpus.mjs
```
