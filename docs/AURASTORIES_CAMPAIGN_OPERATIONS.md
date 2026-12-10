# AuraStories — Campaign Operations

## Campaign engine
A campaign is a row in `campaigns`: `id` (slug), `name`, `tagline`, `status` (planned → preparing → open → active → completed → archived), `target_stories`, `region`, `milestones_json`, `theme_json`, `sort_order`. Public pages render from these rows. Progress counts only `stories` that are `published` with rights and consent approved.

## 100 Businesses. 100 Stories. — pilot playbook (draft for owner approval)
| Week | Step | Owner | Gate |
|---|---|---|---|
| 0 | Approve pilot budget, compensation model, legal templates | Founder | Lawyer-reviewed agreement and releases |
| 1–2 | Review applications; shortlist 10 businesses, 10 creators | Admin | Recorded reasons in audit log |
| 2 | Calls with shortlisted applicants (with consent to contact) | Admin | `consentContact = true` |
| 3 | Match 5 pairs; sign agreements (compensation, deliverables, revisions, rights) | Admin | Both signatures |
| 3–4 | Brief verified by the business; Creator Kit generated, reviewed and approved | Admin + business | `kitApproved` |
| 4–5 | Filming with releases collected on site | Creator | `consentComplete` |
| 5–6 | Edit → review → ≤ 2 revision rounds → final approval | Creator + business | `rightsApproved` |
| 6 | Publish; report reach by source after 7 and 30 days | Admin | Labelled metrics only |

## Rules
- No outreach to businesses or creators who did not apply, unless the owner approves a specific outreach plan.
- No public claims about partners, sponsors or the summit without written confirmation.
- Sponsored stories carry a visible disclosure.
- Milestones are announced only when they are reached in the database.

## Future campaigns
Already seeded as `planned`: Behind the Dream, The Hidden Talent, Voices of Istanbul, Made in Tunisia, Beyond Borders, Women Who Build, The Next Generation, Local Legends. To open one: write its brief, set the target and milestones, then switch the status to `open`.
