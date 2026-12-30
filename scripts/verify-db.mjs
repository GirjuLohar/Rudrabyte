#!/usr/bin/env node
/**
 * Read-only verification script for the MilesWeb MariaDB / MySQL database.
 * Loads env vars from project .env or ~/deploys/shared/.env without printing secrets.
 *
 * Usage:
 *   node scripts/verify-db.mjs
 */
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import mysql from "mysql2/promise";

const EXPECTED_TABLES = [
  "users",
  "user_roles",
  "sessions",
  "password_reset_tokens",
  "login_attempts",
  "leads",
  "lead_notes",
  "audit_logs",
  "services",
  "projects",
  "posts",
  "testimonials",
  "team_members",
  "client_logos",
  "pricing_plans",
  "faqs",
  "pages",
  "saved_sections",
  "media",
  "site_settings",
];

function loadLocalEnv() {
  if (typeof process.loadEnvFile !== "function") return;
  for (const envPath of [
    ...new Set([
      resolve(process.cwd(), ".env"),
      resolve(process.cwd(), "..", "shared", ".env"),
      join(homedir(), "deploys", "shared", ".env"),
    ]),
  ]) {
    if (!existsSync(envPath)) continue;
    try {
      process.loadEnvFile(envPath);
    } catch {
      /* ignore unreadable env file */
    }
  }
}

function getConfig() {
  const url = process.env["DATABASE_URL"]?.trim();
  if (url && /^(mysql|mariadb):\/\//i.test(url)) {
    const normalized = url.replace(/^mariadb:\/\//i, "mysql://");
    const parsed = new URL(normalized);
    return {
      host: parsed.hostname,
      port: parsed.port ? Number(parsed.port) : 3306,
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: decodeURIComponent(parsed.pathname.replace(/^\//, "")),
      timezone: "Z",
      charset: "utf8mb4",
      dateStrings: true,
      ...(process.env["DB_SSL"] === "true" ? { ssl: { rejectUnauthorized: true } } : {}),
    };
  }
  const host = process.env["DB_HOST"]?.trim();
  const user = process.env["DB_USER"]?.trim();
  const database = process.env["DB_NAME"]?.trim();
  const password = process.env["DB_PASSWORD"] ?? "";
  const port = Number(process.env["DB_PORT"]?.trim() || "3306");
  if (!host || !user || !database) {
    throw new Error(
      "Missing database configuration. Set DATABASE_URL or DB_HOST, DB_NAME, DB_USER, DB_PASSWORD in ~/deploys/shared/.env or project .env.",
    );
  }
  return {
    host,
    port: Number.isFinite(port) ? port : 3306,
    user,
    password,
    database,
    timezone: "Z",
    charset: "utf8mb4",
    dateStrings: true,
    ...(process.env["DB_SSL"] === "true" ? { ssl: { rejectUnauthorized: true } } : {}),
  };
}

loadLocalEnv();
const cfg = getConfig();
const conn = await mysql.createConnection(cfg);
try {
  await conn.query("SET time_zone = '+00:00'");
  const [metaRows] = await conn.query(
    "SELECT VERSION() AS version, DATABASE() AS db, @@character_set_database AS charset, @@collation_database AS collation",
  );
  const meta = Array.isArray(metaRows) ? metaRows[0] : {};
  console.log("Connected:", meta);

  const [tableRows] = await conn.execute(
    "SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()",
  );
  const existing = new Set(
    (Array.isArray(tableRows) ? tableRows : []).map((r) => String(r.TABLE_NAME ?? r.table_name)),
  );
  const missing = EXPECTED_TABLES.filter((t) => !existing.has(t));
  console.log(`Tables found: ${existing.size}/${EXPECTED_TABLES.length}`);
  if (missing.length > 0) {
    console.error("Missing tables:", missing.join(", "));
    process.exitCode = 1;
    process.exit(1);
  }

  for (const [table, minExpected] of [
    ["services", 11],
    ["pages", 2],
    ["media", 15],
    ["faqs", 5],
    ["site_settings", 2],
    ["users", 0],
    ["user_roles", 0],
  ]) {
    const [cntRows] = await conn.query(`SELECT COUNT(*) AS cnt FROM \`${table}\``);
    const cnt = Number(Array.isArray(cntRows) ? cntRows[0]?.cnt : 0);
    const flag = cnt >= minExpected ? "OK" : "WARN";
    console.log(
      `[${flag}] ${table}: ${cnt} row(s)${minExpected ? ` (expected >= ${minExpected})` : ""}`,
    );
  }

  const [pageRows] = await conn.query(
    "SELECT `slug`, `is_published`, JSON_TYPE(`published`) AS pub_type FROM `pages` WHERE `slug` IN ('home', 'about')",
  );
  console.log("Core pages:", pageRows);

  const [compatRows] = await conn.execute(
    "SELECT JSON_CONTAINS('[\"seo\",\"web\"]', JSON_QUOTE(?)) AS json_contains_ok, ('100% done' LIKE ? ESCAPE '\\\\') AS like_escape_ok, UTC_TIMESTAMP(3) AS utc_now",
    ["seo", "%100\\% done%"],
  );
  console.log("MariaDB query compatibility:", compatRows);

  const [userRows] = await conn.query(
    "SELECT COUNT(*) AS admins FROM `user_roles` WHERE `role` = 'super_admin'",
  );
  const admins = Number(Array.isArray(userRows) ? userRows[0]?.admins : 0);
  if (admins === 0) {
    console.log(
      "[WARN] No super_admin user yet. Run: node scripts/create-admin.mjs --email admin@rudrabyte.in",
    );
  }
} finally {
  await conn.end();
}
