# External training sources (raw)

Raw corpora for Triegma Architect SFT conversion. **Not** the final chat JSONL — that lives in `ai/agent/eval/datasets/architect/`.

This whole tree is gitignored.

## Layout

| Path | Source | Use |
|------|--------|-----|
| `adr/adrs_parsed.jsonl` | ADR premise-recovery style parse (`context` / `decision` / `consequences`) | Tradeoff / interview-style briefs |
| `adr/draft/` | [sa4s-serc/DRAFT](https://github.com/sa4s-serc/DRAFT) `Data/ADR-data` | Context→Decision pairs (`train`/`val`/`test`) |
| `instruct/ai-system-design-instruct.jsonl` | HF `devpkprajapati/ai-system-design-instruct` | Long system-design walkthroughs |
| `architectures/technical-architectures-large.sample-50k.jsonl` | HF `ajibawa-2023/Technical-Architectures-Large` (50k sample) | Mermaid graph → Triegma GraphPatch |

## Licenses

Respect each upstream license (CC BY / dataset cards / ADR source repos). Attribute when publishing derivatives.

## Regenerate HF exports

```powershell
py ai/datasets/_download_hf.py
```
