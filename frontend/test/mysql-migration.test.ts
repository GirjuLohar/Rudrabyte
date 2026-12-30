import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  getMissingMysqlEnv,
  getMysqlPoolOptions,
  resolveDbDriver,
} from "@backend/db/config.server";
import {
  escapeLikeTerm,
  parseJsonColumn,
  toBool,
  toIsoUtc,
  toMysqlDate,
  toMysqlDatetime,
} from "@backend/db/mysql.server";
import { CMS_TABLE_SPECS } from "@backend/db/mysql-queries.server";
import {
  buildClearSessionCookie,
  buildSessionCookie,
  generateOpaqueToken,
  hashPassword,
  hashToken,
  parseCookieHeader,
  verifyPassword,
} from "@backend/lib/auth.server";
import { isSafeMediaPath, saveLocalMediaFile } from "@backend/lib/media-storage.server";
import { buildContentSecurityPolicy } from "@backend/lib/security-headers";

function withEnv(vars: Record<string, string | undefined>, fn: () => void) {
  const saved: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(vars)) {
    saved[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  try {
    fn();
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

describe("database driver selection", () => {
  const cleanEnv = {
    DB_DRIVER: undefined,
    DATABASE_URL: undefined,
    DB_HOST: undefined,
    DB_PORT: undefined,
    DB_NAME: undefined,
    DB_USER: undefined,
    DB_PASSWORD: undefined,
    SUPABASE_URL: undefined,
    SUPABASE_PUBLISHABLE_KEY: undefined,
    VITE_SUPABASE_URL: undefined,
    VITE_SUPABASE_PUBLISHABLE_KEY: undefined,
  };

  it("defaults to mysql when nothing is configured", () => {
    withEnv(cleanEnv, () => {
      expect(resolveDbDriver()).toBe("mysql");
      expect(getMissingMysqlEnv()).toEqual(["DB_HOST", "DB_NAME", "DB_USER", "DB_PASSWORD"]);
      expect(() => getMysqlPoolOptions()).toThrow(/Missing MilesWeb database configuration/);
    });
  });

  it("selects mysql when DATABASE_URL or DB_HOST/DB_NAME/DB_USER are present", () => {
    withEnv({ ...cleanEnv, DATABASE_URL: "mariadb://u:p%201@db.example:3307/rudrabyte" }, () => {
      expect(resolveDbDriver()).toBe("mysql");
      const opts = getMysqlPoolOptions();
      expect(opts.host).toBe("db.example");
      expect(opts.port).toBe(3307);
      expect(opts.user).toBe("u");
      expect(opts.password).toBe("p 1");
      expect(opts.database).toBe("rudrabyte");
      expect(opts.multipleStatements).toBe(false);
    });

    withEnv(
      {
        ...cleanEnv,
        DB_HOST: "localhost",
        DB_NAME: "rudrabyte_prod",
        DB_USER: "rb_app",
        DB_PASSWORD: "",
      },
      () => {
        expect(resolveDbDriver()).toBe("mysql");
        const opts = getMysqlPoolOptions();
        expect(opts.host).toBe("localhost");
        expect(opts.database).toBe("rudrabyte_prod");
      },
    );
  });

  it("falls back to supabase only when mysql vars are absent and supabase vars exist", () => {
    withEnv(
      {
        ...cleanEnv,
        SUPABASE_URL: "https://example.supabase.co",
        SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
      },
      () => {
        expect(resolveDbDriver()).toBe("supabase");
      },
    );
  });

  it("respects explicit DB_DRIVER override", () => {
    withEnv(
      {
        ...cleanEnv,
        DB_DRIVER: "mysql",
        SUPABASE_URL: "https://example.supabase.co",
        SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
      },
      () => {
        expect(resolveDbDriver()).toBe("mysql");
      },
    );
  });
});

describe("MySQL / MariaDB column normalization", () => {
  it("parses JSON strings from MariaDB and objects from MySQL 8", () => {
    expect(parseJsonColumn('["a","b"]', [])).toEqual(["a", "b"]);
    expect(parseJsonColumn(["a", "b"], [])).toEqual(["a", "b"]);
    expect(parseJsonColumn(null, ["fallback"])).toEqual(["fallback"]);
    expect(parseJsonColumn("invalid{json", {})).toEqual({});
  });

  it("converts booleans, UTC datetimes, dates, and LIKE escapes", () => {
    expect(toBool(1)).toBe(true);
    expect(toBool("1")).toBe(true);
    expect(toBool(true)).toBe(true);
    expect(toBool(0)).toBe(false);
    expect(toBool("0")).toBe(false);
    expect(toIsoUtc("2026-12-30 12:34:56.789")).toBe("2026-12-30T12:34:56.789Z");
    expect(toMysqlDatetime("2026-12-30T12:34:56.789Z")).toBe("2026-12-30 12:34:56.789");
    expect(toMysqlDate("2026-12-30")).toBe("2026-12-30");
    expect(escapeLikeTerm("100%_test\\a")).toBe("100\\%\\_test\\\\a");
  });

  it("keeps CMS_TABLE_SPECS columns aligned with 001_schema.sql", () => {
    const schema = readFileSync("database/mysql/001_schema.sql", "utf8");
    const tableRe = /CREATE TABLE IF NOT EXISTS `(\w+)` \(([\s\S]*?)\) ENGINE=InnoDB/g;
    const schemaCols = new Map<string, string[]>();
    let m: RegExpExecArray | null;
    while ((m = tableRe.exec(schema)) !== null) {
      const cols: string[] = [];
      for (const line of m[2]!.split("\n")) {
        const cm = line.match(/^\s*`(\w+)`\s+/);
        if (cm) cols.push(cm[1]!);
      }
      schemaCols.set(m[1]!, cols);
    }
    expect(schemaCols.size).toBe(20);
    for (const [table, spec] of Object.entries(CMS_TABLE_SPECS)) {
      const sqlCols = schemaCols.get(table);
      expect(sqlCols, `Table ${table} missing from 001_schema.sql`).toBeDefined();
      for (const col of spec.columns) {
        expect(sqlCols, `Column ${table}.${col} missing from 001_schema.sql`).toContain(col);
      }
    }
  });
});

describe("self-hosted auth helpers", () => {
  it("hashes and verifies passwords with scrypt", async () => {
    const hash = await hashPassword("Str0ng!Rudrabyte#2026");
    expect(hash.startsWith("scrypt$16384$8$1$")).toBe(true);
    expect(await verifyPassword("Str0ng!Rudrabyte#2026", hash)).toBe(true);
    expect(await verifyPassword("wrong-password", hash)).toBe(false);
    expect(await verifyPassword("Str0ng!Rudrabyte#2026", "not-a-hash")).toBe(false);
  });

  it("generates random opaque tokens and builds/parses HttpOnly cookies", () => {
    const t1 = generateOpaqueToken();
    const t2 = generateOpaqueToken();
    expect(t1).not.toBe(t2);
    expect(hashToken(t1)).toHaveLength(64);
    const cookie = buildSessionCookie(t1, { secure: true });
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Secure");
    expect(parseCookieHeader(`other=1; ${cookie}`, "rb_session")).toBe(t1);
    const cleared = buildClearSessionCookie(true);
    expect(cleared).toContain("Max-Age=0");
  });
});

describe("local media storage safety", () => {
  it("rejects path traversal and accepts valid relative media paths", () => {
    expect(isSafeMediaPath("2026/abc-123.webp")).toBe(true);
    expect(isSafeMediaPath("../etc/passwd")).toBe(false);
    expect(isSafeMediaPath("2026/../../secret.env")).toBe(false);
    expect(isSafeMediaPath("/abs/path.png")).toBe(false);
  });

  it("rejects mismatched magic bytes and unsafe SVGs", async () => {
    await expect(
      saveLocalMediaFile("fake.png", "image/png", Buffer.from("not a png")),
    ).rejects.toThrow(/does not match/);
    await expect(
      saveLocalMediaFile(
        "xss.svg",
        "image/svg+xml",
        Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
      ),
    ).rejects.toThrow(/scripts or embedded content/);
  });
});

describe("CSP without Supabase", () => {
  it("omits hardcoded Lovable Supabase origin when SUPABASE_URL is unset", () => {
    withEnv({ SUPABASE_URL: undefined, VITE_SUPABASE_URL: undefined }, () => {
      const csp = buildContentSecurityPolicy(false);
      expect(csp).not.toContain("ahwutkallzuzajjlluic.supabase.co");
    });
  });
});
