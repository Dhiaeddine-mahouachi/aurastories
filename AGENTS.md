# AGENTS.md

AI coding agents working on this repository must follow [CLAUDE.md](CLAUDE.md).

- **Run:** `npm install && npm run db:migrate:local && npm run dev`
- **Verify before committing:** `npm run typecheck && npm test && npm run test:e2e`
- **Backlog:** edit `scripts/generate-backlog.mjs`, then run `npm run backlog`. Never hand-edit the generated files.
- **Media docs:** edit `media/sources.json` / `src/media-manifest.json` (via `scripts/build-media.mjs`), then run `node scripts/media-docs.mjs`.
- **Translations:** English in `src/i18n/en.ts` is the source of truth. Other locales are typed DeepPartial overrides.
- **New campaign:** insert a row in `campaigns` (migration or admin). No code change is needed.
- **New collaboration rule:** change `src/domain/collaboration.ts` and its tests together.
- Do not deploy, create paid resources, or contact anyone without explicit owner approval.
