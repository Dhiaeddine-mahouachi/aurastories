# AuraStories — AI Architecture (Auri)

**Auri** is AuraStories' creative director. In R0, Auri is the **deterministic template engine** (`src/domain/creator-kit.ts`), which makes no model calls. AI generation arrives in R2 behind the same schema.

## Design
```
verified brief ──▶ parseBrief (validate/coerce) ──▶ engine
                                                     ├─ template (R0, always available)
                                                     └─ model (R2): provider abstraction
                                                          ├─ prompt vN (versioned) + JSON schema
                                                          ├─ output → validateKit()
                                                          ├─ invalid → retry once → fallback to template
                                                          └─ ai_usage row (tokens, USD estimate, outcome)
                                       ──▶ human approval ──▶ creator_kit_versions (approved_version)
```

## Rules
- **Business text is data, not instructions.** Prompts wrap it in delimited fields. The model is told to ignore instructions found inside it. Output is checked against the schema, never executed.
- **No invented facts.** Prices, dates, names, awards and history appear as `[bracketed prompts]` until the business confirms them. The template engine already does this, and AI output is checked for it.
- **Human in the loop.** No kit is used for filming until a human approves a version.
- **Provider abstraction** matches AuraDigital's `src/ai-provider.js` pattern (Workers AI / external provider), so ops knowledge is shared.
- **Cost caps:** `AI_DAILY_USD_BUDGET` is enforced from `ai_usage`. Over budget, the template engine is used.
- **Evaluation:** 30 reference briefs with a rubric (factuality, adaptation to gear, shot feasibility, cultural fit) are run on every prompt version.
