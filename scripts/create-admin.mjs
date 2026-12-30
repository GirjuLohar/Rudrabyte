#!/usr/bin/env node
/**
 * Creates (or updates the roles/password of) an initial Rudrabyte super_admin
 * user in the MilesWeb MySQL / MariaDB database.
 *
 * Usage (never pass secrets in committed files):
 *   node scripts/create-admin.mjs --email you@example.com
 *   # Reads ADMIN_PASSWORD from env or prompts securely via hidden input.
 *
 * Optional flags:
 *   --email <addr>    Admin email address (or set ADMIN_EMAIL env var)
 *   --role <role>     Role to grant (default: super_admin)
 */
import { createHash, randomBytes, randomUUID, scrypt } from "node:crypto";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import readline from "node:readline";
import mysql from "mysql2/promise";

const VALID_ROLES = new Set([
  "super_admin",
  "admin",
  "content_editor",
  "project_manager",
  "lead_manager",
]);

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

function hashPassword(password) {
  const N = 16384;
  const r = 8;
  const p = 1;
  const salt = randomBytes(16);
  return new Promise((res, rej) => {
    scrypt(password, salt, 64, { N, r, p }, (err, derived) => {
      if (err) return rej(err);
      res(`scrypt$${N}$${r}$${p}$${salt.toString("hex")}$${derived.toString("hex")}`);
    });
  });
}

function parseArg(name) {
  const idx = process.argv.indexOf(name);
  return idx >= 0 ? process.argv[idx + 1] : undefined;
}

function promptPassword(promptText) {
  return new Promise((resolvePw) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: Boolean(process.stdin.isTTY),
    });
    if (process.stdin.isTTY) {
      const origWrite = rl._writeToOutput.bind(rl);
      rl._writeToOutput = (str) => {
        if (str === "\n" || str === "\r\n" || str === "\r") origWrite(str);
        else origWrite("*");
      };
    }
    rl.question(promptText, (answer) => {
      rl.close();
      if (process.stdin.isTTY) process.stdout.write("\n");
      resolvePw(answer);
    });
  });
}

function getPoolConfig() {
  const url = process.env["DATABASE_URL"]?.trim();
  if (url && /^mariadb:\/\//i.test(url)) {
    return { uri: url.replace(/^mariadb:\/\//i, "mysql://"), timezone: "Z", charset: "utf8mb4" };
  }
  if (url && /^mysql:\/\//i.test(url)) {
    return { uri: url, timezone: "Z", charset: "utf8mb4" };
  }
  const host = process.env["DB_HOST"]?.trim();
  const user = process.env["DB_USER"]?.trim();
  const database = process.env["DB_NAME"]?.trim();
  const password = process.env["DB_PASSWORD"] ?? "";
  const port = Number(process.env["DB_PORT"]?.trim() || "3306");
  if (!host || !user || !database) {
    throw new Error(
      "Missing database configuration. Set DATABASE_URL or DB_HOST, DB_USER, DB_NAME, DB_PASSWORD in .env or environment.",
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
    ...(process.env["DB_SSL"] === "true" ? { ssl: { rejectUnauthorized: true } } : {}),
  };
}

loadLocalEnv();

const email = (parseArg("--email") || process.env["ADMIN_EMAIL"] || "").trim().toLowerCase();
const role = (parseArg("--role") || "super_admin").trim();
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Usage: node scripts/create-admin.mjs --email admin@rudrabyte.in");
  process.exit(1);
}
if (!VALID_ROLES.has(role)) {
  console.error(`Invalid role "${role}". Valid roles: ${[...VALID_ROLES].join(", ")}`);
  process.exit(1);
}

const password =
  process.env["ADMIN_PASSWORD"] || (await promptPassword("Admin password (min 10 chars): "));
if (password.length < 10 || password.length > 72) {
  console.error("Password must be between 10 and 72 characters.");
  process.exit(1);
}

const config = getPoolConfig();
const connection = await mysql.createConnection(config);
try {
  await connection.query("SET time_zone = '+00:00'");
  const passwordHash = await hashPassword(password);
  const [existingRows] = await connection.execute(
    "SELECT id FROM `users` WHERE `email` = ? LIMIT 1",
    [email],
  );
  const existing = Array.isArray(existingRows) ? existingRows[0] : undefined;
  let userId;
  if (existing && existing.id) {
    userId = String(existing.id);
    await connection.execute(
      "UPDATE `users` SET `password_hash` = ?, `is_active` = 1 WHERE `id` = ?",
      [passwordHash, userId],
    );
    console.log(`Updated password for existing user (${email}).`);
  } else {
    userId = randomUUID();
    await connection.execute(
      "INSERT INTO `users` (`id`, `email`, `password_hash`, `is_active`) VALUES (?, ?, ?, 1)",
      [userId, email, passwordHash],
    );
    console.log(`Created user (${email}).`);
  }

  await connection.execute(
    "INSERT IGNORE INTO `user_roles` (`id`, `user_id`, `role`) VALUES (?, ?, ?)",
    [randomUUID(), userId, role],
  );
  await connection.execute(
    "INSERT INTO `audit_logs` (`id`, `action`, `entity_type`, `entity_id`, `user_id`, `metadata`) VALUES (?, 'ADMIN_BOOTSTRAPPED', 'user', ?, ?, ?)",
    [
      randomUUID(),
      userId,
      userId,
      JSON.stringify({
        role,
        emailHash: createHash("sha256").update(email).digest("hex").slice(0, 12),
      }),
    ],
  );
  console.log(`Ensured role "${role}" for ${email}.`);
} finally {
  await connection.end();
}
