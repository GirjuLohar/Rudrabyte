import type { PoolOptions } from "mysql2/promise";

export type DbDriver = "mysql" | "supabase";

function readEnv(key: string): string {
  return process.env[key]?.trim() ?? "";
}

export function isMysqlConfigured(): boolean {
  const url = readEnv("DATABASE_URL");
  if (url && /^(mysql|mariadb):\/\//i.test(url)) return true;
  return Boolean(readEnv("DB_HOST") && readEnv("DB_NAME") && readEnv("DB_USER"));
}

export function isSupabaseConfigured(): boolean {
  const url = readEnv("SUPABASE_URL") || readEnv("VITE_SUPABASE_URL");
  const key = readEnv("SUPABASE_PUBLISHABLE_KEY") || readEnv("VITE_SUPABASE_PUBLISHABLE_KEY");
  return Boolean(url && key);
}

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(readEnv("SUPABASE_URL") && readEnv("SUPABASE_SERVICE_ROLE_KEY"));
}

/**
 * Selects the active database driver.
 * - Explicit `DB_DRIVER=mysql` or `DB_DRIVER=supabase` always wins.
 * - Otherwise auto-selects `mysql` when `DATABASE_URL` (mysql/mariadb) or
 *   `DB_HOST`/`DB_NAME`/`DB_USER` are set.
 * - Otherwise falls back to `supabase` if Supabase public env vars are set.
 * - When neither is configured, defaults to `mysql` so errors direct operators
 *   to the MilesWeb database configuration.
 */
export function resolveDbDriver(): DbDriver {
  const explicit = readEnv("DB_DRIVER").toLowerCase();
  if (explicit === "mysql" || explicit === "mariadb") return "mysql";
  if (explicit === "supabase") return "supabase";
  if (isMysqlConfigured()) return "mysql";
  if (isSupabaseConfigured()) return "supabase";
  return "mysql";
}

export function getMissingMysqlEnv(): string[] {
  const url = readEnv("DATABASE_URL");
  if (url && /^(mysql|mariadb):\/\//i.test(url)) return [];
  const missing: string[] = [];
  if (!readEnv("DB_HOST")) missing.push("DB_HOST");
  if (!readEnv("DB_NAME")) missing.push("DB_NAME");
  if (!readEnv("DB_USER")) missing.push("DB_USER");
  if (process.env["DB_PASSWORD"] === undefined) missing.push("DB_PASSWORD");
  return missing;
}

export function getMysqlPoolOptions(): PoolOptions {
  const url = readEnv("DATABASE_URL");
  const base: PoolOptions = {
    timezone: "Z",
    charset: "utf8mb4",
    dateStrings: true,
    waitForConnections: true,
    connectionLimit: Math.max(1, Math.min(20, Number(readEnv("DB_POOL_SIZE") || "10") || 10)),
    queueLimit: 0,
    connectTimeout: 10_000,
    multipleStatements: false,
    ...(readEnv("DB_SSL") === "true" ? { ssl: { rejectUnauthorized: true } } : {}),
  };

  if (url && /^(mysql|mariadb):\/\//i.test(url)) {
    const normalized = url.replace(/^mariadb:\/\//i, "mysql://");
    const parsed = new URL(normalized);
    const port = parsed.port ? Number(parsed.port) : 3306;
    const database = decodeURIComponent(parsed.pathname.replace(/^\//, ""));
    if (!parsed.hostname || !database || !parsed.username) {
      throw new Error(
        "Invalid DATABASE_URL: expected mysql://user:password@host:port/database format.",
      );
    }
    return {
      ...base,
      host: parsed.hostname,
      port: Number.isFinite(port) ? port : 3306,
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database,
    };
  }

  const missing = getMissingMysqlEnv();
  if (missing.length > 0) {
    throw new Error(
      `Missing MilesWeb database configuration: ${missing.join(", ")} (or set DATABASE_URL). Add them to ~/deploys/shared/.env or project .env.`,
    );
  }

  const port = Number(readEnv("DB_PORT") || "3306");
  return {
    ...base,
    host: readEnv("DB_HOST"),
    port: Number.isFinite(port) ? port : 3306,
    user: readEnv("DB_USER"),
    password: process.env["DB_PASSWORD"] ?? "",
    database: readEnv("DB_NAME"),
  };
}
