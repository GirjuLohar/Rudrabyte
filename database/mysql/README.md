# MilesWeb MySQL / MariaDB Migration

This directory contains the complete schema and starter seed for moving Rudrabyte from Supabase to a MilesWeb MySQL 8.0+ or MariaDB 10.6+ database.

## 1. Import Schema & Seed

Via **phpMyAdmin** (MilesWeb mPanel) or **SSH mysql CLI**:

1. Select the Rudrabyte database you created in MilesWeb.
2. Import [`001_schema.sql`](./001_schema.sql) — creates all **20 tables** (`users`, `user_roles`, `sessions`, `password_reset_tokens`, `login_attempts`, `leads`, `lead_notes`, `audit_logs`, `services`, `projects`, `posts`, `testimonials`, `team_members`, `client_logos`, `pricing_plans`, `faqs`, `pages`, `saved_sections`, `media`, `site_settings`).
3. Import [`002_seed.sql`](./002_seed.sql) — seeds 11 services, `home` and `about` pages, 15 media entries, 5 FAQs, and safe default `site_settings` (`brand`, `seo`) pointing to local `/rudrabyte-mark.png`, `/og-image.jpg`, and `/favicon.png`. Re-running is safe (`INSERT IGNORE`).

If you have SSH access:

```bash
mysql -h <DB_HOST> -u <DB_USER> -p <DB_NAME> < database/mysql/001_schema.sql
mysql -h <DB_HOST> -u <DB_USER> -p <DB_NAME> < database/mysql/002_seed.sql
```

## 2. Configure Server Environment

Place these values in `~/deploys/shared/.env` (or `/deploys/current/.env` — loaded automatically by `backend/server.ts` without overwriting platform variables). Never commit real credentials:

```env
DB_DRIVER=mysql
DB_HOST=<milesweb-db-host>
DB_PORT=3306
DB_NAME=<milesweb-db-name>
DB_USER=<milesweb-db-user>
DB_PASSWORD=<milesweb-db-password>
DB_SSL=false
SESSION_SECRET=<random-long-string>
MEDIA_STORAGE_DIR=/path/to/persistent/shared/media
SITE_URL=https://rudrabyte.in
VITE_SITE_URL=https://rudrabyte.in
NODE_ENV=production
```

You may supply `DATABASE_URL=mysql://user:pass@host:3306/dbname` instead of the individual `DB_*` fields.

## 3. Create the Initial Admin Account

Once the schema is imported and `.env` is configured on the server:

```bash
node scripts/create-admin.mjs --email admin@rudrabyte.in
```

The script prompts for a password (min 10 chars) without echoing it, hashes it with `node:crypto` `scrypt`, and grants `super_admin`.

## 4. Remaining Follow-Ups

- **Starter `.webp` images:** `002_seed.sql` preserves the original `/__l5e/assets-v1/.../*.webp` references because those binaries are not included in this repository. Re-upload replacement images in `/dashboard/media` and assign them in Services / Pages & builder.
- **Email delivery:** Forgot-password reset tokens are created and stored hashed in `password_reset_tokens`, and enquiries are saved in `leads`, but outbound email requires configuring an SMTP / transactional email provider.
