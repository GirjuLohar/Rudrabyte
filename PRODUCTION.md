# Rudrabyte — production configuration & recovery

## 1. Configuration values

All values below are read from configuration (environment variables). The app
runs without the optional ones; each integration simply stays dormant.

| Purpose | Variable | Required? | Notes |
| --- | --- | --- | --- |
| Production site URL (browser) | `VITE_SITE_URL` | Recommended | e.g. `https://www.rudrabyte.com`. Drives canonicals, Open Graph URLs and structured data. Empty = relative URLs. |
| Production site URL (server) | `SITE_URL` | Recommended | Same value. Drives `/sitemap.xml` and `/robots.txt`. Falls back to the serving host. |
| Contact email | `VITE_CONTACT_EMAIL` | Optional | Defaults to `Rudrabyte@hotmail.com`. |
| WhatsApp / phone | `VITE_WHATSAPP_NUMBER` | Optional | Defaults to `+91 9358028092`. The wa.me link derives from it. |
| Turnstile site key | `VITE_TURNSTILE_SITE_KEY` | Optional | Missing = widget not rendered. |
| Turnstile secret key | `TURNSTILE_SECRET_KEY` | Optional | Server-only secret. Missing = Turnstile check skipped; honeypot, validation, rate limiting and duplicate protection stay active. |
| Google Analytics 4 | `VITE_GOOGLE_ANALYTICS_ID` (alias `VITE_PUBLIC_GOOGLE_ANALYTICS`) | Optional | Missing = GA never loads. |
| Microsoft Clarity | `VITE_CLARITY_ID` (alias `VITE_PUBLIC_CLARITY`) | Optional | Missing = Clarity never loads. |
| Database / auth | `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_*` | Managed | Injected by Lovable Cloud. The service-role key is server-only and must never appear in browser code. |

Analytics only run when **both** a valid ID exists **and** the visitor has
granted consent. Turnstile only runs when both keys exist.

## 2. Switching the domain on

1. Set `VITE_SITE_URL` and `SITE_URL` to the production origin (no trailing slash).
2. Redeploy. Canonicals, Open Graph URLs, structured data, `/sitemap.xml` and
   `/robots.txt` all follow that one value — no code change is required.

## 3. Email

Lead notification and customer confirmation emails require a verified sending
domain that Rudrabyte owns. Until that domain is set up and verified, no
enquiry emails are sent; enquiries are still stored and visible in the
dashboard, and the confirmation screen tells the visitor we will reply from the
contact address. Email delivery must not be described as production-ready
before verification.

## 4. Backup and recovery

**Primary** — the managed Postgres database behind Lovable Cloud. Point-in-time
or scheduled backups depend on the current Cloud plan; do not assume automatic
backups exist unless the plan confirms them.

**Secondary (manual, always available)** — Dashboard → Leads → **Export CSV**.
The export contains every lead field: id, created_at, updated_at, status, name,
company, email, phone, service, budget, project_type,
preferred_contact_method, timeline, referral_source, message. Internal notes are
deliberately excluded from the export and never leave the dashboard.

Recommended routine: export weekly and after any bulk status clean-up, and keep
the files in the agency's own private storage.

**Recovery procedure**

1. Confirm the scope of loss in the dashboard (Leads and Overview counts).
2. If the managed database is intact, no action is needed — data is live.
3. If records were deleted in error, take the most recent CSV export and
   re-enter the affected enquiries manually through the dashboard, or ask
   Lovable support to restore from a managed backup if the plan provides one.
4. Audit logs record every deletion (action `LEAD_DELETED`) with a timestamp,
   which identifies what was removed and when. One shared admin account is in
   use, so the log shows the account, not an individual person.
