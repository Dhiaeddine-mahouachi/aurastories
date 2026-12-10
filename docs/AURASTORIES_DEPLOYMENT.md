# AuraStories — Deployment

## Current state (2026-12-10)
| Item | State |
|---|---|
| Worker `aurastories` on Cloudflare | Exists, serving a placeholder "Hello world" on aurastories.work (not created by this repo; left untouched) |
| Staging D1 `aurastories-staging-db` | Created and migrated |
| Staging Worker `aurastories-staging` | **Not deployed**: no Cloudflare API token is available in the build environment |
| Production D1 `aurastories-db` (`24abf52a-…`, EEUR) | Created 2026-12-10 with owner approval; migrations 0001–0002 applied; id set in `wrangler.jsonc` |
| Production deploy | **Approved, not yet run**: the owner chose not to share an API token with the build environment, so the deploy runs from the owner's machine (below) |

## Deploy staging (owner or CI with a token)
```bash
npx wrangler login                          # or CLOUDFLARE_API_TOKEN with Workers + D1 edit
npm run db:migrate:staging                  # no-op: already applied
npx wrangler secret put ADMIN_EMAIL --env staging
npx wrangler secret put ADMIN_PASSWORD_HASH --env staging   # from npm run admin:hash
npx wrangler secret put IP_HASH_SALT --env staging          # e.g. openssl rand -hex 32
npm run check                               # typecheck + unit + dry-run bundle
npm run deploy:staging
E2E_BASE=https://aurastories-staging.<account>.workers.dev npm run test:e2e   # smoke (creates test rows)
```
Alternatively, connect the GitHub repo in **Workers Builds**, the same way AuraDigital deploys, with branch previews.

## Production (approved — run on the owner's machine)
1. ~~Create the D1 database~~ (done) and ~~apply migrations~~ (done). `npx wrangler d1 migrations list aurastories-db --remote` should show nothing to apply.
2. `npx wrangler login`.
3. Set secrets without `--env`: `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `IP_HASH_SALT`, optionally the Turnstile and Resend keys.
4. `npx wrangler deploy`. The custom domain `aurastories.work` is already attached to the `aurastories` Worker.
5. Smoke test `/api/health` and the homepage, then check `robots.txt` allows indexing.
6. Apply the AuraDigital products-menu patch in that repository.

## Rollback
`npx wrangler rollback` restores the previous Worker version. D1 changes are additive; restore with Time Travel if needed (see AURASTORIES_RECOVERY.md).
