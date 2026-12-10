# AuraStories ↔ AuraDigital Integration

## Done in this repository
- The header shows "An AuraDigital product" (links to https://auradigitalworks.com) and an ecosystem switcher (AuraDigital, AuraMenu, AuraPops, AuraStories).
- The footer has "Back to AuraDigital" and "An AuraDigital product".
- The founder chapter on the homepage explains that AuraStories grew out of AuraDigital.

## Prepared for the AuraDigital repository (not applied; that repo is read-only here)
`docs/integration-auradigital-products-menu.patch` adds an AuraStories card to the desktop products menu and the footer Products list in the AuraDigital redesign sources:

> **AuraStories** · Stories — "An AI-powered storytelling platform connecting businesses with creators." → https://aurastories.work

It applies cleanly (`git apply --check`) to AuraDigital at commit `5d3502d`. To apply it:
```bash
cd auradigital
git apply ../aurastories/docs/integration-auradigital-products-menu.patch
cd tools/redesign && npm install && npm run build   # regenerates redesign/app.js and pages
cd ../.. && npm test
```
Optional follow-ups for AuraDigital: TR/AR translations of the card text in `i18n/*.json`; a mobile menu link; a `planned` entry in `src/product-registry.js` for the admin command center.

## Identity (R1)
AuraDigital has first-party customer sessions (`/hub`, Google sign-in) but no OIDC issuer. Plan: add an OIDC authorization server on auradigitalworks.com (authorization code + PKCE), and register AuraStories as a client. Each domain keeps its own session cookie. No cookies are shared, and no iframes are used.
