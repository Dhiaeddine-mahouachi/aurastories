# AuraStories — Architecture

```
Browser ──HTTPS──▶ Cloudflare edge
                    ├─ static assets (public/: css, js, fonts, media)  ← served directly, immutable cache
                    └─ Worker (src/worker.ts)
                         ├─ router: locale split (/tr /ar /fr), pages, API, admin
                         ├─ security headers + CSP nonce on every HTML response
                         ├─ src/api/*  ── D1 (DB binding)
                         ├─ src/domain/* (pure logic, unit-tested)
                         └─ optional: Turnstile, Resend, rate-limit binding
```

## Principles
- **Independent product, same platform as AuraDigital.** A separate Worker and D1 database. AuraDigital's code is not duplicated, and there are no iframes and no shared cookies.
- **Server-rendered HTML** through an auto-escaping tagged template. Small progressive-enhancement JS (`public/assets/*.js`). Every page works without JS except the interactive demos.
- **Pure domain core.** The state machine, Creator Kit engine, campaign progress and validation have no I/O and are fully unit-tested.
- **Data-driven campaigns.** A new campaign is a row, not a deployment.
- **Honesty by construction.** Counts come from SQL over published stories. DB CHECK constraints block publishing without rights and consent, and block public media without a commercial licence and releases.

## Request lifecycle
1. `fetch` → nonce generated → `route()`.
2. Static paths are excluded via `run_worker_first`, so they never hit the Worker.
3. Pages: `splitLocale` → `ctx()` → view → `htmlResponse` (CSP with nonce, `__BUILD__` cache-busting).
4. API: same-origin check for non-GET → handler → JSON. Errors go through `errorResponse` (HTML for HTML requests).
5. Security headers are added to every response.

## Environments
| Env | Worker | D1 | Indexing |
|---|---|---|---|
| local | `wrangler dev` | local SQLite (`.wrangler/`) | noindex |
| e2e | `wrangler dev --persist-to .wrangler/e2e` | fresh per run | noindex |
| staging | `aurastories-staging` (workers.dev) | `aurastories-staging-db` (created, migrated) | noindex, robots disallow |
| production | `aurastories` on aurastories.work | `aurastories-db` (**not created; needs approval**) | indexable |

## AuraDigital integration
- The header shows "An AuraDigital product", an ecosystem switcher, and "Back to AuraDigital".
- AuraDigital's products menu gets an AuraStories card via `docs/integration-auradigital-products-menu.patch` (see AURASTORIES_AURADIGITAL_INTEGRATION.md).
- Identity (R1): AuraDigital has no OIDC provider today, so shared sign-in is deferred. The plan is to add OIDC on auradigitalworks.com and make AuraStories a relying party. No cookies are shared across domains.
