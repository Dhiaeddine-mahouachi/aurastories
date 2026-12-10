# AuraStories — Privacy

> Engineering summary, not legal advice. The public Privacy Policy is a draft and must be reviewed by a qualified lawyer (KVKK for Türkiye, GDPR for EU residents) before launch.

## Data we collect (R0)
| Data | Why | Where | Retention (proposed) |
|---|---|---|---|
| Application form fields | Evaluate participation | `applications.payload_json` | 24 months after last contact, or until deletion request |
| Consent (data processing, contact) | Lawful basis + proof | `consent_records` (policy version) | As long as the data + 3 years |
| Salted IP hash | Abuse prevention, rate limiting | `applications.ip_hash`, `audit_log` | 90 days (job planned) |
| Admin session data | Security | `admin_sessions` | Until expiry; purged on login |
| Draft form data | Convenience | Visitor's browser only (localStorage, 30 days) | Cleared on submit |

We store no raw IPs, no third-party trackers, no advertising cookies and no visitor cookies.

## Principles
Data minimisation; a purpose stated at collection; consent versioned (`privacy-2026-12-10`); applicants can ask for access or deletion (manual process in R0; self-service in R1).

## People in stories (R1)
Signed appearance releases for identifiable people, location releases where needed, no minors in the pilot, and withdrawal handled through the unpublish flow. Publishing is blocked at the DB level until consent is complete.
