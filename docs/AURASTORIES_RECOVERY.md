# AuraStories — Backup & Recovery

| Scenario | Action | RTO target |
|---|---|---|
| Bad deploy | `npx wrangler rollback [version-id]` | 5 min |
| Bad data change | D1 Time Travel: `npx wrangler d1 time-travel restore aurastories-db --timestamp=<ISO>` (30-day window) | 30 min |
| Accidental table drop | Time Travel restore to just before the bookmark | 30 min |
| Leaked admin password | Generate a new hash, `wrangler secret put ADMIN_PASSWORD_HASH`, then `DELETE FROM admin_sessions` | 10 min |
| Leaked IP salt | Rotate `IP_HASH_SALT` (rate-limit history resets; that is acceptable) | 10 min |
| Media loss | Rebuild from `media-src/` with `scripts/build-media.mjs`; re-download from `media/sources.json` URLs | 1 h |

## Routine
- Weekly export: `npx wrangler d1 export aurastories-db --remote --output backups/<date>.sql`, stored privately (not in git).
- Quarterly restore drill into a scratch database.
