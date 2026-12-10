# AuraStories — Progress Report

_As of 2026-12-10 · branch `claude/eager-planck-an1pph`_

## Summary
R0 (public experience) is **live at https://aurastories.work** (deployed 2026-12-10 with owner approval, version `ecedeb22`). The staging and production databases exist and are migrated. The staging Worker is not deployed.

## Metrics (from the repository, not estimates)
| Measure | Value |
|---|---|
| Backlog | 345 tasks in 50 epics: 127 done · 1 in progress · 9 blocked on owner · 208 to do |
| R0 backlog | 123 / 198 done |
| Unit tests | 50 passing (vitest) |
| E2E / integration checks | 23 / 23 passing (Playwright vs wrangler dev, isolated DB) |
| Public routes | 20 pages × 4 locales = 80 URLs, all returning 200 |
| Licensed media | 17 public assets from 21 Mixkit Free-licence clips, ~22 MB |
| D1 | 2 migrations; staging and production DBs each have 23 app tables and 9 campaigns |

## Done
Sprint 0 audit and decisions · design system · 12-chapter homepage · public pages · i18n EN/TR/AR/FR with RTL · applications with consent · admin control center with audit · campaign engine · collaboration state machine (R1 core, tested) · Creator Kit engine + Studio demo + filming mode · media pipeline + licence register · docs set · AuraDigital menu patch (verified to apply).

## Blocked (needs the owner)
1. **Cloudflare credential** to deploy staging (`wrangler login` locally, or a Workers Builds connection).
2. **Admin credentials:** set `ADMIN_EMAIL` and `ADMIN_PASSWORD_HASH` in production (see AURASTORIES_DEPLOYMENT.md); decide on the Cloudflare Web Analytics beacon.
3. **Founder content:** approved bio, photo, contact email, legal entity name.
4. **Legal review** of the privacy policy, terms, agreements and releases.
5. **Applying the AuraDigital patch** in the AuraDigital repository.

## Known limitations
- Secondary pages are partly English in TR/AR/FR. The homepage is fully translated. Native-speaker review is pending.
- The hero uses licensed stock, labelled as such. Original Istanbul footage comes with the pilot.
- No music or narration in the vision film yet.
- Studio is a demo running on the template engine. AI generation is R2.
- Accounts, workspaces, uploads and publishing are R1. Their pages say so.

## Next (proposed order)
Deploy staging → owner review → apply the AuraDigital patch → production approval → R1: accounts, then the collaboration UI, then R2 uploads.
