# AuraStories — Page Specifications

All pages exist at `/{path}`, `/tr/{path}`, `/ar/{path}` and `/fr/{path}`.

| Path | Purpose | Key content | Data | Status |
|---|---|---|---|---|
| `/` | Homepage, 12 chapters | Hero video; mission; connection flow; 100 Stories progress; story gallery; creators; Studio showcase; businesses; impact; founder; future; final CTA | Campaign stats, published stories (D1) | Built |
| `/mission` | Why AuraStories exists | Vision film (captions ×4) + transcript | — | Built |
| `/how-it-works` | Process | Six steps, roles, guarantees | — | Built |
| `/businesses` | Business value | Seven-step journey, what you get, CTA | — | Built |
| `/creators` | Creator value | Benefits, levels, equipment, CTA | — | Built |
| `/studio` | Studio demo | Brief form → Creator Kit (8 tabs) | `POST /api/studio/kit` | Built (demo) |
| `/studio/filming` | Filming mode | Scenes, checklists, missing shots, teleprompter | Local storage | Built (demo) |
| `/academy` | Academy | Curriculum preview | — | Planned (R3), labelled |
| `/partners`, `/apply/partner` | Partners | Partner types + application | `POST /api/applications/partner` | Built |
| `/campaigns` | Campaign index | Active + planned campaigns | `campaigns` | Built |
| `/campaigns/100-stories` | Campaign detail | Progress, milestones, how to join | Stats | Built |
| `/explore` | Story library | Grid of published stories; honest empty state | `stories` | Built |
| `/stories/{slug}` | Story | Video, transcript, credits, disclosure | `stories` | Built (template) |
| `/about`, `/contact` | Company | AuraDigital relationship; contact channels | — | Built |
| `/privacy`, `/terms` | Legal | Drafts marked "not reviewed by a lawyer" | — | Draft |
| `/apply/business`, `/apply/creator` | Applications | Multi-section form, draft autosave | `POST /api/applications/:type` | Built |
| `/apply/thanks` | Confirmation | Reference number, next steps | — | Built |
| `/login`, `/register`, … | Accounts | "Accounts open with the pilot" | — | Placeholder (R1) |
| `/admin/*` | Control center | Applications, campaigns, audit; R1 modules shown as planned | D1 | Built (R0 scope) |

Every page has: canonical, hreflang ×4, OG tags, a skip link, a single `h1`, labelled sections, and a footer with AuraDigital links.
