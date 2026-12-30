import mysql, {
  type Pool,
  type PoolConnection,
  type ResultSetHeader,
  type RowDataPacket,
} from "mysql2/promise";
import { getMysqlPoolOptions } from "./config.server";

type SqlParam = string | number | boolean | null | Date;

let pool: Pool | undefined;
let poolKey = "";

function configFingerprint(): string {
  return [
    process.env["DATABASE_URL"] ? "url" : "fields",
    process.env["DB_HOST"] ?? "",
    process.env["DB_PORT"] ?? "",
    process.env["DB_NAME"] ?? "",
    process.env["DB_USER"] ?? "",
    process.env["DB_SSL"] ?? "",
  ].join("|");
}

export function getMysqlPool(): Pool {
  const key = configFingerprint();
  if (!pool || poolKey !== key) {
    if (pool) {
      void pool.end().catch(() => {});
    }
    pool = mysql.createPool(getMysqlPoolOptions());
    // Ensure DEFAULT CURRENT_TIMESTAMP(3) and ON UPDATE CURRENT_TIMESTAMP(3)
    // match UTC_TIMESTAMP(3) even when the hosting MariaDB server uses a local timezone.
    pool.on("connection", (connection) => {
      connection.query("SET time_zone = '+00:00'");
    });
    poolKey = key;
  }
  return pool;
}

export async function mysqlQuery<T extends Record<string, unknown>>(
  sql: string,
  params: readonly SqlParam[] = [],
): Promise<T[]> {
  const [rows] = await getMysqlPool().execute<RowDataPacket[]>(sql, params as SqlParam[]);
  return rows as unknown as T[];
}

export async function mysqlExecute(
  sql: string,
  params: readonly SqlParam[] = [],
): Promise<ResultSetHeader> {
  const [result] = await getMysqlPool().execute<ResultSetHeader>(sql, params as SqlParam[]);
  return result;
}

export async function mysqlWithTransaction<T>(
  fn: (conn: PoolConnection) => Promise<T>,
): Promise<T> {
  const conn = await getMysqlPool().getConnection();
  try {
    await conn.beginTransaction();
    const out = await fn(conn);
    await conn.commit();
    return out;
  } catch (err) {
    try {
      await conn.rollback();
    } catch {
      /* ignore rollback error */
    }
    throw err;
  } finally {
    conn.release();
  }
}

export async function closeMysqlPool(): Promise<void> {
  if (pool) {
    const p = pool;
    pool = undefined;
    poolKey = "";
    await p.end();
  }
}

export function isDuplicateEntryError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = (error as { code?: unknown }).code;
  const errno = (error as { errno?: unknown }).errno;
  return code === "ER_DUP_ENTRY" || errno === 1062;
}

/**
 * Normalizes a JSON column value across MySQL 8 (may return parsed object/array)
 * and MariaDB 10.6+ (returns LONGTEXT JSON string).
 */
export function parseJsonColumn<T>(value: unknown, fallback: T): T {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value as T;
}

export function toBool(value: unknown): boolean {
  return value === true || value === 1 || value === "1";
}

/** Converts MySQL `YYYY-MM-DD HH:mm:ss.SSS` (UTC) strings into ISO-8601 UTC strings. */
export function toIsoUtc(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString();
  const s = String(value).trim();
  if (!s) return null;
  if (s.includes("T") && (s.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(s))) {
    const d = new Date(s);
    return Number.isNaN(d.getTime()) ? s : d.toISOString();
  }
  const normalized = s.replace(" ", "T") + (s.endsWith("Z") ? "" : "Z");
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? s : d.toISOString();
}

/** Converts ISO-8601 / Date input into MySQL UTC `DATETIME(3)` string. */
export function toMysqlDatetime(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  const d = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 23).replace("T", " ");
}

export function toMysqlDate(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  const s = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

/** Escapes `%`, `_`, and `\` for SQL `LIKE ... ESCAPE '\\'`. */
export function escapeLikeTerm(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}
