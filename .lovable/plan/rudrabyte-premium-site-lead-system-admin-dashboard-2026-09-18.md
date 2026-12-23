# Rudrabyte — premium site + lead system + admin dashboard

## Important adjustments to the brief

- **Framework**: this project runs on TanStack Start (React + TypeScript + Tailwind + shadcn/ui + Framer Motion + Lucide + React Hook Form + Zod). Next.js-specific items (App Router, `next/image`, `next/font`) map to the equivalents here. Everything else in the brief is unchanged.
- **Backend**: Lovable Cloud provides the Postgres database, authentication, secure sessions and server-side logic — same Supabase engine, no external account or exposed keys.
- **Email**: Lovable's built-in email sending (admin new-lead alert + customer confirmation) instead of Resend; no API key to manage. Requires a verified sending domain later — until then emails are the one piece that can't fully go live.
- **Spam protection**: honeypot, server-side validation, rate limiting, size limits and duplicate-submission blocking ship now. Cloudflare Turnstile needs your own Turnstile keys — I'll wire the slot and we add keys when you have them.
- **Analytics**: Google Analytics and Microsoft Clarity load only after consent; both need their IDs from you, so they stay dormant until provided.

## Brand and design system

Dark + gold: background `#0A0A0A`, surface `#181818`, gold `#D4AF37`. Space Grotesk headings, Inter body. All values as design tokens; restrained motion, reduced-motion respected. Your uploaded logo becomes the site logo and favicon. No fabricated stats, testimonials, clients, address or awards — genuine copy or clean empty states only.

## Build order

**Phase 1 — Foundation**: tokens, global styles, layout shell, desktop + mobile navigation, footer, WhatsApp and email CTAs, 404 page.

**Phase 2 — Public site**: `/`, `/about`, `/services`, nine service detail pages (ai-chatbots, portfolio-websites, full-stack-web-apps, saas-development, ai-automation, video-editing, graphic-design, seo, digital-marketing), `/portfolio` (empty state until real projects exist), `/contact`, `/privacy`, `/terms`. Homepage: hero, technology strip, services, why Rudrabyte, process, portfolio, FAQ, final CTA.

**Phase 3 — Lead backend**: `leads`, `lead_notes`, `audit_logs` tables with row-level security and indexes on created_at / status / service / email; contact submission endpoint with validation, honeypot, rate limit and duplicate guard; admin + customer emails; success state with WhatsApp option.

**Phase 4 — Auth**: email + password admin login, forgot password, reset, change password, inactivity logout, server-side authorization on every protected action.

**Phase 5 — Dashboard** at `/dashboard`: sidebar shell (built so clients/projects/invoices/etc. can be added later without rework), overview cards (total / new / won / lost) and charts (by service, by month, status split), leads table with search + status/service/date filters, lead detail with status changes and private notes, delete, CSV export, settings. Every action audit-logged.

**Phase 6 — SEO, analytics, consent**: per-page titles, descriptions, canonical, Open Graph and Twitter tags; sitemap and robots; Organization / WebSite / Service / Breadcrumb / FAQ structured data; consent banner gating analytics; event tracking list from the brief.

**Phase 7 — QA**: responsive passes at 390/768/1024/1280/1440/1536, keyboard and contrast checks, error and empty states, form and auth testing, performance tuning.

## Technical notes

- Server functions handle all privileged work; no service credentials in browser code.
- Security headers (CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy) set at the server layer.
- Site URL, WhatsApp number, contact email, GA and Clarity IDs read from configuration, not hardcoded.
- Backup: Supabase-managed storage plus manual CSV export, with a written recovery note.

## What I need from you later

WhatsApp/email are already known. Still needed: Turnstile site+secret keys, GA measurement ID, Clarity project ID, a sending domain for email, and genuine portfolio projects.
