# AuraStories — Authentication & Authorization

## R0: single administrator
- Credentials come from secrets: `ADMIN_EMAIL` and `ADMIN_PASSWORD_HASH` (PBKDF2-SHA256, 100,000 iterations, which is the Workers WebCrypto maximum; 16-byte salt). Generate the hash with `npm run admin:hash -- '<password>'`.
- Login: a same-origin check, then a rate limit (5 failed attempts per 15 min per IP hash). The email is compared in constant time and the password through PBKDF2. Both success and failure are audited.
- Session: a 32-byte random token goes in the cookie `__Host-as_admin` (HttpOnly; Secure; SameSite=Strict; Path=/). Only its SHA-256 is stored in `admin_sessions`. Sessions expire after 8 h absolute or 2 h idle. They are invalidated if `ADMIN_EMAIL` changes.
- CSRF: per-session random token in every admin form, compared in constant time, plus a same-origin check.
- Every admin route checks the session on the server. The UI does not gate anything.

## R1: accounts
- Sign-in by email magic link, Google, and AuraDigital via OIDC once AuraDigital exposes an issuer (`AURA_IDENTITY_*` placeholders exist in `.env.example`).
- Tables: `users`, `identities` (provider + subject, unique), `user_roles` (role + scope, e.g. `business_owner` for business X).
- Authorization: server-side policy per route ("is a member of this business", "is the creator on this collaboration", "is an admin"). Collaboration transitions are checked by `transition()` with the actor's role.
- No cookies are shared across domains. Each product keeps its own first-party session.

## Hardening backlog
Admin MFA (passkeys/TOTP), multiple admin roles, Cloudflare Access in front of `/admin` as defence in depth, and session listing and revocation.
