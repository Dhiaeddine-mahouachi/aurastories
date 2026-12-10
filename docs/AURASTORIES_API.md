# AuraStories — HTTP API

All non-GET API calls require a same-origin request (`Origin`, `Sec-Fetch-Site` or `Referer`). Otherwise the response is **403**. JSON bodies are limited to 64 KB.

| Method | Path | Body | Responses |
|---|---|---|---|
| GET | `/api/health` | — | 200 `{ok, service, env, build, db}` / 503 if DB unreachable |
| GET | `/api/campaigns/100-stories/stats` | — | 200 `{campaign, progress, applications, approved, paidCollaborations, asOf}`. Cached 60 s |
| POST | `/api/applications/{business\|creator\|partner}` | JSON or form-urlencoded | 201 `{ok, ref}`; 422 `{error:"validation", details:{field:code}}`; 404 unknown type; 415 bad content type; 429 rate limited (5/hour per IP hash); 503 if the `applications` flag is off. Form posts are redirected (303) to `/{locale}/apply/thanks?ref=` |
| POST | `/api/studio/kit` | JSON brief | 200 `{ok, demo:true, engine:"template", kit, html}`; 422 invalid brief; 429 (30/hour) |

Validation codes: `required`, `too_short`, `too_long`, `invalid`, `invalid_email`, `invalid_url`, `too_many`.

## Application fields
- **Common:** `name`, `email`, `phone?`, `city`, `country?`, `language[]`, `consentData` (must be true), `consentContact?`.
- **Business:** `businessName`, `industry`, `website?`, `founded?`, `story` (40–4000), `objective[]` (≤ 3), `budget?`, `filmingAvailability?`.
- **Creator:** `creatorRole[]`, `experience`, `equipment[]`, `portfolio?`, `social?`, `niches[]?`, `editing`, `travel?`, `collaboration[]`, `story?`.
- **Partner:** `organization`, `partnerType`, `website?`, `message` (20–3000).
- Honeypot `company_fax`: if filled, the response is 201 and nothing is stored.

## Admin (HTML, not JSON)
`/admin` (login or control center), `/admin/applications` (filters `type`, `status`, `q`, `page`), `/admin/applications/export.csv`, `/admin/applications/{id}`, `POST …/{id}/status` (`status`, `reason`, `csrf`), `POST …/{id}/notes` (`body`, `csrf`), `/admin/campaigns`, `/admin/audit`, `POST /admin/logout`. Unauthenticated: 401 (login page).
