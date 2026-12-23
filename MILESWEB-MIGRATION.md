# Moving the server side to MilesWeb (later)

Decision: the site is built and run in this project first. A developer later moves the
server side to MilesWeb. Nothing here has been migrated or tested on MilesWeb.

## Check the exact MilesWeb plan first

The app is a TanStack Start (React 19, Vite) app with server rendering and server
functions. It needs a long-running Node.js 20+ process. Confirm the plan offers:

- Node.js app hosting (not PHP-only shared hosting) with a start command and a reverse proxy
- MySQL 8 / MariaDB 10.6+ with JSON columns
- Persistent disk or object storage for uploads (50 MB per file)
- HTTPS, environment variables, and outbound HTTPS (Turnstile, email)

If the plan is PHP-only shared hosting, the alternative is to keep the app here and point
the MilesWeb domain at it.

## What depends on Lovable Cloud today

| Area | Today | To rebuild |
| --- | --- | --- |
| Database | Postgres with row-level security | MySQL schema; all access rules move into server code |
| Sign-in | Cloud email/password accounts, `user_roles` table | Own users table, password hashing, sessions, reset emails |
| Files | Private `media` bucket, served by `/api/media/*` | Disk or S3-compatible storage behind the same URL |
| Starter images | Lovable asset URLs (`/__l5e/assets-v1/...`) in `media.url` | Re-upload and update the stored URLs |
| Server code | `src/lib/*.functions.ts`, `src/lib/**/*.server.ts`, `src/routes/api/*` | Same logic; swap the data client |

## Database notes

- Schema source: `supabase/migrations/` and `drizzle/migrations/`.
- `jsonb` → `JSON`; `text[]` (tags, technologies, gallery) → `JSON`; `uuid` → `CHAR(36)`;
  `timestamptz` → `DATETIME` in UTC; enums (`app_role`, lead status) → `ENUM` or lookup tables.
- Row-level security does not exist in MySQL. Every rule it enforces must be re-implemented
  in server code: visitors read only published rows; `leads`, `lead_notes`, `audit_logs`,
  `user_roles` are staff-only; role scopes are in `src/lib/cms/schema.ts` (`collections[].roles`)
  and `src/lib/audit.server.ts` (`requireStaff`).
- Export data with the CSV export (leads) and table dumps before the move.

## Keep unchanged

Routes and URLs, the page-builder block format (`src/lib/cms/blocks.ts`), input validation
(`src/lib/cms/schema.ts`, `src/lib/lead-schema.ts`), security headers, honeypot, rate limiting,
duplicate protection, Turnstile, consent-gated analytics, sitemap and robots.

## Environment variables to recreate

See `PRODUCTION.md`: site URL, Turnstile keys, GA/Clarity IDs, email sender, plus new
database, session-secret and storage credentials.
