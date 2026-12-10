# AuraStories — Progress Report

_As of 2026-12-10 · branch `claude/eager-planck-an1pph`_

## Summary
R0 (public experience) is **built and verified locally**. The staging and production databases exist and are migrated. **Nothing is deployed yet**: the build environment has no Cloudflare API token, and production steps need owner approval.

## Metrics (from the repository, not estimates)
| Measure | Value |
|---|---|
| Backlog | 343 tasks in 50 epics: 126 done · 1 in progress · 8 blocked on owner · 208 to do |
| R0 backlog | 122 / 196 done |
| Unit tests | 50 passing (vitest) |
| E2E / integration checks | 23 / 23 passing (Playwright vs wrangler dev, isolated DB) |
| Public routes | 20 pages × 4 locales = 80 URLs, all returning 200 |
| Licensed media | 17 public assets from 21 Mixkit Free-licence clips, ~22 MB |
| D1 | 2 migrations; staging and production DBs each have 23 app tables and 9 campaigns |

## Done
Sprint 0 audit and decisions · design system · 12-chapter homepage · public pages · i18n EN/TR/AR/FR with RTL · applications with consent · admin control center with audit · campaign engine · collaboration state machine (R1 core, tested) · Creator Kit engine + Studio demo + filming mode · media pipeline + licence register · docs set · AuraDigital menu patch (verified to apply).

## Blocked (needs the owner)
1. **Cloudflare credential** to deploy staging (`wrangler login` locally, or a Workers Builds connection).
2. **Production deploy** (approved; the production D1 is created and migrated). It needs a Cloudflare login, so it runs from the owner's machine. See AURASTORIES_DEPLOYMENT.md.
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
