# AuraStories — Product Specification

## Mission
**Make the unseen seen.** Talent exists everywhere; opportunity should too. Many small businesses have extraordinary stories and no way to tell them. Many creators have the eye but no clients, briefs or direction. AuraStories brings the two together and equips them to produce honest, well-made stories.

## Users
| Persona | Need | What AuraStories gives |
|---|---|---|
| Business owner (Istanbul first) | Be discovered; tell the story behind the work | Application, matching with a creator, a guided production, a published story with verified reach |
| Creator (smartphone → cinema) | Paid or portfolio work, direction, credibility | Real briefs, Auri Creator Kits adapted to their gear, filming mode, credits |
| Partner / sponsor | Support local enterprise visibly and honestly | Sponsored stories with clear disclosure, campaign partnerships |
| AuraStories admin | Run campaigns safely | Review, matching, lifecycle, rights and consent gates, audit |

## Modules
| Module | Purpose | Release |
|---|---|---|
| Media | Public stories, campaign pages, explore | R0 (shell, empty until first publication), R1 publishing |
| Connect | Applications → matching → collaboration lifecycle | R0 applications, R1 lifecycle |
| Studio | Creator Kits (Auri), filming mode, teleprompter | R0 demo (template engine), R2 AI generation |
| Academy | Storytelling training | R3 |
| Campaigns | Reusable campaign engine | R0 |
| Business | Business workspace | R1 |
| Partners | Partner applications, sponsorship | R0 form, R2 packages |
| Admin | Control center | R0 applications, R1 full modules |

## Core flows
1. **Apply.** The business, creator or partner submits a form. The server validates it, records consent and gives a reference `AS-XXXXXX`.
2. **Review.** Admin moves the application: new → reviewing → shortlisted → approved / waitlisted / declined, or withdrawn. Every move is audited.
3. **Collaborate (R1).** A 24-state lifecycle from draft to archived. Guards: both parties sign the agreement, the business approves the brief, a human approves the kit, consent is complete before filming, a deliverable exists, and rights are approved before publishing.
4. **Produce.** A Creator Kit is generated from a verified brief. The creator films with scene-by-scene guidance.
5. **Publish.** A story can be public only when rights and consent are approved (enforced by a DB CHECK constraint).
6. **Measure.** Only verified numbers, labelled by source. Views are not sales.

## Campaign: 100 Businesses. 100 Stories.
- Pilot of 5 in Istanbul, then milestones at 10, 25, 50 and 100.
- Progress = published stories that have rights and consent approved. Nothing else counts.
- Future campaigns are already rows in `campaigns` (Behind the Dream, The Hidden Talent, Voices of Istanbul, Made in Tunisia, Beyond Borders, Women Who Build, The Next Generation, Local Legends).

## Non-goals (for now)
- Holding customer funds or escrow.
- An open marketplace before the pilot proves quality.
- Auto-publishing AI output without human review.

## Success measures (pilot)
- 5 stories published with complete rights and consent.
- Business and creator satisfaction ≥ 4/5 (survey).
- Zero rights or consent incidents.
- Median time from approval to publication ≤ 30 days.
