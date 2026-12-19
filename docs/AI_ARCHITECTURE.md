# AI Architecture — MEIPORUL AI

Location: `src/lib/ai/`, `src/lib/security/`

## 1. Grounded Pipeline

```mermaid
flowchart LR
    Q["User Question (<=1000 chars)"] --> PS["Privacy & Injection Screen"]
    PS --> IE["Deterministic Intent Extractor"]
    IE --> EV["Allowlisted Repo + Phase 3 Services -> Evidence"]
    EV --> CA["Validated Cache Lookup (Intent+Evidence Key)"]
    CA -- Hit --> OUT["Cached Validated Response"]
    CA -- Miss --> RL["Rate Limit (5/min) + Atomic Budget (20/day client, 500/day global)"]
    RL --> GEM["Server-Only Gemini Adapter (@google/genai, 15s timeout)"]
    GEM --> OV["Zod Output + Evidence ID Validation"]
    OV -- Valid --> OUT2["Grounded Response + Cache"]
    OV -- Invalid/Unavailable --> FB["Deterministic Bilingual Fallback"]
```

## 2. Offline & Fallback Guarantee

- When `AI_ENABLED="false"` or `GEMINI_API_KEY` is unset, `orchestrator.ts` returns `deterministic_fallback` using Phase 3's bilingual explanation engine.
- Gemini never executes SQL, accesses unrestricted database records, or computes authoritative numbers or claim verdicts.
