# AuraStories — Roadmap

| Release | Theme | Scope | Status |
|---|---|---|---|
| Sprint 0 | Foundations | Audit AuraDigital, stack decision, backlog, design system, media policy | Done |
| **R0** | Public experience | Homepage + public pages in 4 languages, applications, admin review, campaign engine, Studio demo, staging | Built and tested locally. Staging DB migrated. **Deploy blocked** on a Cloudflare credential and owner approval |
| R1 | Pilot platform | Accounts (magic link, Google, AuraDigital OIDC), business/creator workspaces, collaboration lifecycle, uploads to R2, review and approvals, publishing, notifications | Schema ready (migration 0002); state machine implemented and tested |
| R2 | Auri AI | AI Creator Kits with validation and fallback, cost caps, analytics, partners/sponsors, trust and safety | Planned |
| R3 | Academy & scale | Academy, payments via provider (no escrow), future campaigns, marketplace feasibility | Planned |
| R4 | Expansion | Türkiye-wide, Tunisia, Middle East, Europe | Planned |

## R0 exit criteria
- [x] Typecheck, unit and e2e suites green
- [x] No fake metrics; illustrative content labelled
- [x] Media licences verified and recorded
- [x] Staging database migrated
- [ ] Staging deployed and smoke-tested (needs credential)
- [ ] Owner review of copy, founder bio and legal drafts
- [x] Production D1 created and migrated; production deploy approved by owner
- [ ] Production deploy run (needs a Cloudflare login on the owner's machine)
- [ ] AuraDigital products-menu patch applied in the AuraDigital repo
