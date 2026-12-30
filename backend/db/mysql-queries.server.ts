import { randomUUID } from "node:crypto";
import {
  escapeLikeTerm,
  isDuplicateEntryError,
  mysqlExecute,
  mysqlQuery,
  mysqlWithTransaction,
  parseJsonColumn,
  toBool,
  toIsoUtc,
  toMysqlDate,
  toMysqlDatetime,
} from "./mysql.server";
import type { Role } from "@backend/shared/cms/schema";
import type { LeadStatus } from "@backend/shared/site";
import type { Section } from "@backend/shared/cms/blocks";

type Row = Record<string, unknown>;

type TableSpec = {
  columns: readonly string[];
  jsonCols: readonly string[];
  boolCols: readonly string[];
  datetimeCols: readonly string[];
  dateCols: readonly string[];
  textDefaults: Readonly<Record<string, string>>;
  jsonDefaults: Readonly<Record<string, string>>;
};

export const CMS_TABLE_SPECS: Record<string, TableSpec> = {
  services: {
    columns: [
      "id",
      "slug",
      "title",
      "category",
      "short_description",
      "description",
      "hero_image",
      "gallery",
      "features",
      "benefits",
      "process",
      "faqs",
      "problems",
      "is_featured",
      "cta_text",
      "cta_href",
      "seo_title",
      "seo_description",
      "is_primary",
      "show_on_home",
      "is_published",
      "sort_order",
      "created_at",
      "updated_at",
    ],
    jsonCols: ["gallery", "features", "benefits", "process", "faqs", "problems"],
    boolCols: ["is_featured", "is_primary", "show_on_home", "is_published"],
    datetimeCols: ["created_at", "updated_at"],
    dateCols: [],
    textDefaults: {
      category: "",
      short_description: "",
      description: "",
      cta_text: "",
      seo_title: "",
      seo_description: "",
    },
    jsonDefaults: {
      gallery: "[]",
      features: "[]",
      benefits: "[]",
      process: "[]",
      faqs: "[]",
      problems: "[]",
    },
  },
  projects: {
    columns: [
      "id",
      "slug",
      "title",
      "category",
      "client_name",
      "overview",
      "challenge",
      "solution",
      "outcome",
      "industry",
      "objectives",
      "strategy",
      "is_case_study",
      "services",
      "technologies",
      "main_image",
      "gallery",
      "video_url",
      "external_url",
      "is_featured",
      "is_demo",
      "seo_title",
      "seo_description",
      "is_published",
      "sort_order",
      "created_at",
      "updated_at",
    ],
    jsonCols: ["services", "technologies", "gallery"],
    boolCols: ["is_case_study", "is_featured", "is_demo", "is_published"],
    datetimeCols: ["created_at", "updated_at"],
    dateCols: [],
    textDefaults: {
      client_name: "",
      overview: "",
      challenge: "",
      solution: "",
      outcome: "",
      industry: "",
      objectives: "",
      strategy: "",
      seo_title: "",
      seo_description: "",
    },
    jsonDefaults: {
      services: "[]",
      technologies: "[]",
      gallery: "[]",
    },
  },
  posts: {
    columns: [
      "id",
      "slug",
      "title",
      "category",
      "tags",
      "excerpt",
      "author",
      "content",
      "cover_image",
      "is_featured",
      "is_published",
      "published_at",
      "seo_title",
      "seo_description",
      "created_at",
      "updated_at",
    ],
    jsonCols: ["tags"],
    boolCols: ["is_featured", "is_published"],
    datetimeCols: ["published_at", "created_at", "updated_at"],
    dateCols: [],
    textDefaults: {
      category: "",
      excerpt: "",
      author: "",
      content: "",
      seo_title: "",
      seo_description: "",
    },
    jsonDefaults: { tags: "[]" },
  },
  testimonials: {
    columns: [
      "id",
      "name",
      "role",
      "company",
      "quote",
      "avatar",
      "is_published",
      "sort_order",
      "created_at",
      "updated_at",
    ],
    jsonCols: [],
    boolCols: ["is_published"],
    datetimeCols: ["created_at", "updated_at"],
    dateCols: [],
    textDefaults: { role: "", company: "", quote: "" },
    jsonDefaults: {},
  },
  team_members: {
    columns: [
      "id",
      "name",
      "role",
      "bio",
      "photo",
      "is_published",
      "sort_order",
      "created_at",
      "updated_at",
    ],
    jsonCols: [],
    boolCols: ["is_published"],
    datetimeCols: ["created_at", "updated_at"],
    dateCols: [],
    textDefaults: { role: "", bio: "" },
    jsonDefaults: {},
  },
  client_logos: {
    columns: [
      "id",
      "name",
      "logo",
      "url",
      "is_published",
      "sort_order",
      "created_at",
      "updated_at",
    ],
    jsonCols: [],
    boolCols: ["is_published"],
    datetimeCols: ["created_at", "updated_at"],
    dateCols: [],
    textDefaults: {},
    jsonDefaults: {},
  },
  pricing_plans: {
    columns: [
      "id",
      "name",
      "price",
      "period",
      "description",
      "features",
      "cta_text",
      "cta_href",
      "is_featured",
      "is_published",
      "sort_order",
      "created_at",
      "updated_at",
    ],
    jsonCols: ["features"],
    boolCols: ["is_featured", "is_published"],
    datetimeCols: ["created_at", "updated_at"],
    dateCols: [],
    textDefaults: { price: "", period: "", description: "", cta_text: "" },
    jsonDefaults: { features: "[]" },
  },
  faqs: {
    columns: [
      "id",
      "question",
      "answer",
      "category",
      "is_published",
      "sort_order",
      "created_at",
      "updated_at",
    ],
    jsonCols: [],
    boolCols: ["is_published"],
    datetimeCols: ["created_at", "updated_at"],
    dateCols: [],
    textDefaults: { answer: "", category: "" },
    jsonDefaults: {},
  },
  pages: {
    columns: [
      "id",
      "slug",
      "title",
      "draft",
      "published",
      "is_published",
      "is_system",
      "seo_title",
      "seo_description",
      "created_at",
      "updated_at",
    ],
    jsonCols: ["draft", "published"],
    boolCols: ["is_published", "is_system"],
    datetimeCols: ["created_at", "updated_at"],
    dateCols: [],
    textDefaults: { seo_title: "", seo_description: "" },
    jsonDefaults: { draft: "[]" },
  },
  saved_sections: {
    columns: ["id", "name", "section", "created_at"],
    jsonCols: ["section"],
    boolCols: [],
    datetimeCols: ["created_at"],
    dateCols: [],
    textDefaults: {},
    jsonDefaults: { section: "{}" },
  },
  media: {
    columns: ["id", "name", "url", "path", "mime_type", "size", "alt", "folder", "created_at"],
    jsonCols: [],
    boolCols: [],
    datetimeCols: ["created_at"],
    dateCols: [],
    textDefaults: { mime_type: "", alt: "", folder: "" },
    jsonDefaults: {},
  },
  site_settings: {
    columns: ["key", "value", "is_public", "updated_at"],
    jsonCols: ["value"],
    boolCols: ["is_public"],
    datetimeCols: ["updated_at"],
    dateCols: [],
    textDefaults: {},
    jsonDefaults: { value: "{}" },
  },
  leads: {
    columns: [
      "id",
      "name",
      "company",
      "email",
      "phone",
      "service",
      "message",
      "budget",
      "project_type",
      "preferred_contact_method",
      "timeline",
      "referral_source",
      "status",
      "source",
      "assigned_to",
      "follow_up_at",
      "ip_hash",
      "created_at",
      "updated_at",
    ],
    jsonCols: [],
    boolCols: [],
    datetimeCols: ["created_at", "updated_at"],
    dateCols: ["follow_up_at"],
    textDefaults: { source: "Contact form" },
    jsonDefaults: {},
  },
  lead_notes: {
    columns: ["id", "lead_id", "note", "kind", "created_at", "updated_at"],
    jsonCols: [],
    boolCols: [],
    datetimeCols: ["created_at", "updated_at"],
    dateCols: [],
    textDefaults: { kind: "note" },
    jsonDefaults: {},
  },
  audit_logs: {
    columns: ["id", "action", "entity_type", "entity_id", "user_id", "metadata", "created_at"],
    jsonCols: ["metadata"],
    boolCols: [],
    datetimeCols: ["created_at"],
    dateCols: [],
    textDefaults: {},
    jsonDefaults: { metadata: "{}" },
  },
};

function getSpec(table: string): TableSpec {
  const spec = CMS_TABLE_SPECS[table];
  if (!spec) throw new Error(`Unknown table: ${table}`);
  return spec;
}

function normalizeRow(table: string, raw: Row): Row {
  const spec = getSpec(table);
  const out: Row = {};
  for (const [k, v] of Object.entries(raw)) {
    if (spec.jsonCols.includes(k)) {
      const fallback =
        spec.jsonDefaults[k] === "[]" ? [] : spec.jsonDefaults[k] === "{}" ? {} : null;
      out[k] = parseJsonColumn(v, fallback);
    } else if (spec.boolCols.includes(k)) {
      out[k] = toBool(v);
    } else if (spec.datetimeCols.includes(k)) {
      out[k] = toIsoUtc(v);
    } else if (spec.dateCols.includes(k)) {
      out[k] = v == null || v === "" ? null : String(v).slice(0, 10);
    } else {
      out[k] = v;
    }
  }
  return out;
}

function serializeValue(spec: TableSpec, col: string, value: unknown): string | number | null {
  if (spec.jsonCols.includes(col)) {
    if (value === null || value === undefined) {
      return spec.jsonDefaults[col] ?? null;
    }
    return JSON.stringify(value);
  }
  if (spec.boolCols.includes(col)) {
    return value === true || value === 1 || value === "1" ? 1 : 0;
  }
  if (spec.datetimeCols.includes(col)) {
    return toMysqlDatetime(value);
  }
  if (spec.dateCols.includes(col)) {
    return toMysqlDate(value);
  }
  if (value === undefined || value === null) return null;
  if (typeof value === "number" || typeof value === "string") return value;
  return String(value);
}

function wrapDbError(error: unknown): never {
  if (isDuplicateEntryError(error)) {
    throw new Error("That web address (slug) is already in use.");
  }
  throw error instanceof Error ? error : new Error("Database operation failed.");
}

/* =============================== public CMS =============================== */

export async function mysqlLoadPublicSettings() {
  const rows = await mysqlQuery<Row>(
    "SELECT `key`, `value` FROM `site_settings` WHERE `is_public` = 1",
  );
  return rows.map((r) => ({
    key: String(r["key"]),
    value: parseJsonColumn(r["value"], {}),
  }));
}

export async function mysqlListPublished(table: string, orderBy = "sort_order") {
  const spec = getSpec(table);
  if (!spec.columns.includes(orderBy)) throw new Error(`Invalid order column: ${orderBy}`);
  const rows = await mysqlQuery<Row>(
    `SELECT * FROM \`${table}\` WHERE \`is_published\` = 1 ORDER BY \`${orderBy}\` ASC, \`id\` ASC`,
  );
  return rows.map((r) => normalizeRow(table, r));
}

export async function mysqlGetPublishedServiceLinks() {
  const rows = await mysqlQuery<Row>(
    "SELECT `slug`, `title`, `is_primary` FROM `services` WHERE `is_published` = 1 ORDER BY `sort_order` ASC, `id` ASC",
  );
  return rows.map((r) => ({
    slug: String(r["slug"]),
    title: String(r["title"]),
    is_primary: toBool(r["is_primary"]),
  }));
}

export async function mysqlGetPublishedServiceSummaryLinks() {
  const rows = await mysqlQuery<Row>(
    "SELECT `slug`, `title`, `short_description`, `is_primary` FROM `services` WHERE `is_published` = 1 ORDER BY `sort_order` ASC, `id` ASC",
  );
  return rows.map((r) => ({
    slug: String(r["slug"]),
    title: String(r["title"]),
    short_description: String(r["short_description"] ?? ""),
    is_primary: toBool(r["is_primary"]),
  }));
}

export async function mysqlGetPublishedBySlug(table: "services" | "projects", slug: string) {
  const rows = await mysqlQuery<Row>(
    `SELECT * FROM \`${table}\` WHERE \`slug\` = ? AND \`is_published\` = 1 LIMIT 1`,
    [slug],
  );
  return rows[0] ? normalizeRow(table, rows[0]) : null;
}

export async function mysqlGetOtherPublishedProjects(excludeId: string, limit = 12) {
  const safeLimit = Math.max(1, Math.min(100, Math.floor(limit)));
  const rows = await mysqlQuery<Row>(
    `SELECT * FROM \`projects\` WHERE \`is_published\` = 1 AND \`id\` <> ? ORDER BY \`sort_order\` ASC, \`id\` ASC LIMIT ${safeLimit}`,
    [excludeId],
  );
  return rows.map((r) => normalizeRow("projects", r));
}

export async function mysqlServiceTitleExists(title: string): Promise<boolean> {
  const rows = await mysqlQuery<Row>(
    "SELECT `id` FROM `services` WHERE `title` = ? AND `is_published` = 1 LIMIT 1",
    [title],
  );
  return rows.length > 0;
}

export async function mysqlGetPublishedPage(slug: string) {
  // Never select `draft` for public visitors.
  const rows = await mysqlQuery<Row>(
    "SELECT `id`, `slug`, `title`, `published`, `seo_title`, `seo_description` FROM `pages` WHERE `slug` = ? AND `is_published` = 1 LIMIT 1",
    [slug],
  );
  const row = rows[0];
  if (!row) return null;
  const published = parseJsonColumn<unknown>(row["published"], null);
  if (!Array.isArray(published)) return null;
  return {
    id: String(row["id"]),
    slug: String(row["slug"]),
    title: String(row["title"]),
    published: published as Section[],
    seo_title: String(row["seo_title"] ?? ""),
    seo_description: String(row["seo_description"] ?? ""),
  };
}

export async function mysqlListPublishedPosts(params: {
  q?: string | undefined;
  category?: string | undefined;
  tag?: string | undefined;
  page?: number | undefined;
  pageSize: number;
}) {
  const where: string[] = [
    "`is_published` = 1",
    "`published_at` IS NOT NULL",
    "`published_at` <= UTC_TIMESTAMP(3)",
  ];
  const args: (string | number)[] = [];

  if (params.category) {
    where.push("`category` = ?");
    args.push(params.category);
  }
  if (params.tag) {
    where.push("JSON_CONTAINS(`tags`, JSON_QUOTE(?))");
    args.push(params.tag);
  }
  if (params.q) {
    const cleaned = params.q.trim();
    if (cleaned) {
      const like = `%${escapeLikeTerm(cleaned)}%`;
      where.push("(`title` LIKE ? ESCAPE '\\\\' OR `excerpt` LIKE ? ESCAPE '\\\\')");
      args.push(like, like);
    }
  }

  const whereSql = where.join(" AND ");
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.max(1, Math.min(100, params.pageSize));
  const offset = (page - 1) * limit;

  const [countRows, rows, catRows] = await Promise.all([
    mysqlQuery<Row>(`SELECT COUNT(*) AS cnt FROM \`posts\` WHERE ${whereSql}`, args),
    mysqlQuery<Row>(
      `SELECT \`id\`, \`slug\`, \`title\`, \`category\`, \`tags\`, \`excerpt\`, \`author\`, \`cover_image\`, \`is_featured\`, \`is_published\`, \`published_at\`, \`seo_title\`, \`seo_description\`, \`created_at\`, \`updated_at\`, \`content\` FROM \`posts\` WHERE ${whereSql} ORDER BY \`published_at\` DESC, \`id\` ASC LIMIT ${limit} OFFSET ${offset}`,
      args,
    ),
    mysqlQuery<Row>(
      "SELECT DISTINCT `category` FROM `posts` WHERE `is_published` = 1 AND `published_at` IS NOT NULL AND `published_at` <= UTC_TIMESTAMP(3)",
    ),
  ]);

  return {
    rows: rows.map((r) => normalizeRow("posts", r)),
    total: Number(countRows[0]?.["cnt"] ?? 0),
    categories: catRows
      .map((r) => String(r["category"] ?? ""))
      .filter(Boolean)
      .sort(),
  };
}

export async function mysqlListRecentPublishedPosts(limit = 6) {
  const safeLimit = Math.max(1, Math.min(50, Math.floor(limit)));
  const rows = await mysqlQuery<Row>(
    `SELECT \`id\`, \`slug\`, \`title\`, \`category\`, \`tags\`, \`excerpt\`, \`author\`, \`cover_image\`, \`is_featured\`, \`is_published\`, \`published_at\`, \`seo_title\`, \`seo_description\`, \`created_at\`, \`updated_at\`, \`content\` FROM \`posts\` WHERE \`is_published\` = 1 AND \`published_at\` IS NOT NULL AND \`published_at\` <= UTC_TIMESTAMP(3) ORDER BY \`published_at\` DESC, \`id\` ASC LIMIT ${safeLimit}`,
  );
  return rows.map((r) => normalizeRow("posts", r));
}

export async function mysqlGetPublishedPost(slug: string) {
  const rows = await mysqlQuery<Row>(
    "SELECT * FROM `posts` WHERE `slug` = ? AND `is_published` = 1 AND `published_at` IS NOT NULL AND `published_at` <= UTC_TIMESTAMP(3) LIMIT 1",
    [slug],
  );
  return rows[0] ? normalizeRow("posts", rows[0]) : null;
}

export async function mysqlGetOtherPublishedPosts(excludeId: string, limit = 12) {
  const safeLimit = Math.max(1, Math.min(50, Math.floor(limit)));
  const rows = await mysqlQuery<Row>(
    `SELECT \`id\`, \`slug\`, \`title\`, \`category\`, \`tags\`, \`excerpt\`, \`author\`, \`cover_image\`, \`is_featured\`, \`is_published\`, \`published_at\`, \`seo_title\`, \`seo_description\`, \`created_at\`, \`updated_at\`, \`content\` FROM \`posts\` WHERE \`is_published\` = 1 AND \`published_at\` IS NOT NULL AND \`published_at\` <= UTC_TIMESTAMP(3) AND \`id\` <> ? ORDER BY \`published_at\` DESC LIMIT ${safeLimit}`,
    [excludeId],
  );
  return rows.map((r) => normalizeRow("posts", r));
}

export async function mysqlLoadSitemapRows() {
  const [services, projects, posts, pages] = await Promise.all([
    mysqlQuery<Row>("SELECT `slug`, `updated_at` FROM `services` WHERE `is_published` = 1"),
    mysqlQuery<Row>("SELECT `slug`, `updated_at` FROM `projects` WHERE `is_published` = 1"),
    mysqlQuery<Row>(
      "SELECT `slug`, `updated_at` FROM `posts` WHERE `is_published` = 1 AND `published_at` IS NOT NULL AND `published_at` <= UTC_TIMESTAMP(3)",
    ),
    mysqlQuery<Row>("SELECT `slug`, `updated_at` FROM `pages` WHERE `is_published` = 1"),
  ]);
  const mapRows = (rows: Row[], prefix: string) =>
    rows.map((r) => ({
      path: `${prefix}${String(r["slug"])}`,
      lastmod: toIsoUtc(r["updated_at"]) ?? new Date().toISOString(),
    }));
  return [
    ...mapRows(services, "/services/"),
    ...mapRows(projects, "/projects/"),
    ...mapRows(posts, "/blog/"),
    ...mapRows(pages, "/").filter((p) => !["/home", "/about"].includes(p.path)),
  ];
}

/* =============================== admin CMS ================================ */

export async function mysqlAdminListCollection(
  table: string,
  orderBy: "sort_order" | "created_at",
  preset?: Readonly<Record<string, boolean>>,
) {
  const spec = getSpec(table);
  if (!spec.columns.includes(orderBy)) throw new Error(`Invalid order column: ${orderBy}`);
  const where: string[] = [];
  const args: number[] = [];
  for (const [k, v] of Object.entries(preset ?? {})) {
    if (!spec.columns.includes(k)) throw new Error(`Invalid filter column: ${k}`);
    where.push(`\`${k}\` = ?`);
    args.push(v ? 1 : 0);
  }
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const dir = orderBy === "sort_order" ? "ASC" : "DESC";
  const rows = await mysqlQuery<Row>(
    `SELECT * FROM \`${table}\` ${whereSql} ORDER BY \`${orderBy}\` ${dir}, \`id\` ASC LIMIT 1000`,
    args,
  );
  return rows.map((r) => normalizeRow(table, r));
}

export async function mysqlAdminSaveCollectionRow(
  table: string,
  id: string | null | undefined,
  values: Record<string, unknown>,
  preset?: Readonly<Record<string, boolean>>,
) {
  const spec = getSpec(table);
  try {
    if (id) {
      const sets: string[] = [];
      const args: (string | number | null)[] = [];
      for (const [col, val] of Object.entries(values)) {
        if (col === "id" || col === "created_at" || col === "updated_at") continue;
        if (!spec.columns.includes(col)) continue;
        sets.push(`\`${col}\` = ?`);
        args.push(serializeValue(spec, col, val));
      }
      if (sets.length > 0) {
        args.push(id);
        await mysqlExecute(`UPDATE \`${table}\` SET ${sets.join(", ")} WHERE \`id\` = ?`, args);
      }
      const rows = await mysqlQuery<Row>(`SELECT * FROM \`${table}\` WHERE \`id\` = ? LIMIT 1`, [
        id,
      ]);
      if (!rows[0]) throw new Error("Record not found.");
      return normalizeRow(table, rows[0]);
    }

    const rowId = randomUUID();
    const merged: Record<string, unknown> = {
      ...spec.textDefaults,
      ...Object.fromEntries(Object.entries(spec.jsonDefaults).map(([k, v]) => [k, JSON.parse(v)])),
      ...preset,
      ...values,
      id: rowId,
    };
    const cols: string[] = [];
    const vals: (string | number | null)[] = [];
    for (const [col, val] of Object.entries(merged)) {
      if (col === "created_at" || col === "updated_at") continue;
      if (!spec.columns.includes(col)) continue;
      cols.push(`\`${col}\``);
      vals.push(serializeValue(spec, col, val));
    }
    const placeholders = cols.map(() => "?").join(", ");
    await mysqlExecute(
      `INSERT INTO \`${table}\` (${cols.join(", ")}) VALUES (${placeholders})`,
      vals,
    );
    const rows = await mysqlQuery<Row>(`SELECT * FROM \`${table}\` WHERE \`id\` = ? LIMIT 1`, [
      rowId,
    ]);
    if (!rows[0]) throw new Error("Failed to read inserted record.");
    return normalizeRow(table, rows[0]);
  } catch (error) {
    wrapDbError(error);
  }
}

export async function mysqlAdminDeleteById(table: string, id: string) {
  getSpec(table);
  await mysqlExecute(`DELETE FROM \`${table}\` WHERE \`id\` = ?`, [id]);
}

export async function mysqlAdminReorder(table: string, ids: string[]) {
  const spec = getSpec(table);
  if (!spec.columns.includes("sort_order")) throw new Error("Collection cannot be reordered.");
  await mysqlWithTransaction(async (conn) => {
    for (let i = 0; i < ids.length; i++) {
      await conn.execute(`UPDATE \`${table}\` SET \`sort_order\` = ? WHERE \`id\` = ?`, [
        i + 1,
        ids[i]!,
      ]);
    }
  });
}

/* ================================ settings ================================ */

export async function mysqlAdminGetAllSettings() {
  const rows = await mysqlQuery<Row>("SELECT `key`, `value` FROM `site_settings`");
  return rows.map((r) => ({
    key: String(r["key"]),
    value: parseJsonColumn(r["value"], {}),
  }));
}

export async function mysqlAdminUpsertSetting(
  key: string,
  value: Record<string, unknown>,
  isPublic: boolean,
) {
  await mysqlExecute(
    "INSERT INTO `site_settings` (`key`, `value`, `is_public`) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE `value` = VALUES(`value`), `is_public` = VALUES(`is_public`)",
    [key, JSON.stringify(value), isPublic ? 1 : 0],
  );
}

/* ============================ pages & builder ============================= */

export async function mysqlAdminListPages() {
  const rows = await mysqlQuery<Row>("SELECT * FROM `pages` ORDER BY `created_at` ASC");
  return rows.map((r) => normalizeRow("pages", r));
}

export async function mysqlAdminGetPageAndSaved(id: string) {
  const [pageRows, savedRows] = await Promise.all([
    mysqlQuery<Row>("SELECT * FROM `pages` WHERE `id` = ? LIMIT 1", [id]),
    mysqlQuery<Row>("SELECT * FROM `saved_sections` ORDER BY `created_at` ASC"),
  ]);
  return {
    page: pageRows[0] ? normalizeRow("pages", pageRows[0]) : null,
    saved: savedRows.map((s) => normalizeRow("saved_sections", s)),
  };
}

export async function mysqlAdminCreatePage(title: string, slug: string, draft: Section[]) {
  const id = randomUUID();
  try {
    await mysqlExecute(
      "INSERT INTO `pages` (`id`, `title`, `slug`, `draft`, `published`, `is_published`, `is_system`, `seo_title`, `seo_description`) VALUES (?, ?, ?, ?, NULL, 0, 0, '', '')",
      [id, title, slug, JSON.stringify(draft)],
    );
    return id;
  } catch (error) {
    wrapDbError(error);
  }
}

export async function mysqlAdminGetPageMeta(id: string) {
  const rows = await mysqlQuery<Row>(
    "SELECT `is_system`, `slug`, `draft`, `published` FROM `pages` WHERE `id` = ? LIMIT 1",
    [id],
  );
  if (!rows[0]) return null;
  return normalizeRow("pages", rows[0]);
}

export async function mysqlAdminUpdatePage(
  id: string,
  fields: {
    title: string;
    slug: string;
    seo_title: string;
    seo_description: string;
    draft: Section[];
    publish: boolean;
  },
) {
  try {
    if (fields.publish) {
      await mysqlExecute(
        "UPDATE `pages` SET `title` = ?, `slug` = ?, `seo_title` = ?, `seo_description` = ?, `draft` = ?, `published` = ?, `is_published` = 1 WHERE `id` = ?",
        [
          fields.title,
          fields.slug,
          fields.seo_title,
          fields.seo_description,
          JSON.stringify(fields.draft),
          JSON.stringify(fields.draft),
          id,
        ],
      );
    } else {
      await mysqlExecute(
        "UPDATE `pages` SET `title` = ?, `slug` = ?, `seo_title` = ?, `seo_description` = ?, `draft` = ? WHERE `id` = ?",
        [
          fields.title,
          fields.slug,
          fields.seo_title,
          fields.seo_description,
          JSON.stringify(fields.draft),
          id,
        ],
      );
    }
    const rows = await mysqlQuery<Row>("SELECT * FROM `pages` WHERE `id` = ? LIMIT 1", [id]);
    if (!rows[0]) throw new Error("Page not found.");
    return normalizeRow("pages", rows[0]);
  } catch (error) {
    wrapDbError(error);
  }
}

export async function mysqlAdminSetPageLive(
  id: string,
  live: boolean,
  fallbackPublished?: unknown,
) {
  if (fallbackPublished !== undefined) {
    await mysqlExecute("UPDATE `pages` SET `is_published` = ?, `published` = ? WHERE `id` = ?", [
      live ? 1 : 0,
      JSON.stringify(fallbackPublished),
      id,
    ]);
  } else {
    await mysqlExecute("UPDATE `pages` SET `is_published` = ? WHERE `id` = ?", [live ? 1 : 0, id]);
  }
}

export async function mysqlAdminDeleteNonSystemPage(id: string) {
  await mysqlExecute("DELETE FROM `pages` WHERE `id` = ? AND `is_system` = 0", [id]);
}

export async function mysqlAdminInsertSavedSection(name: string, section: Section) {
  const id = randomUUID();
  await mysqlExecute("INSERT INTO `saved_sections` (`id`, `name`, `section`) VALUES (?, ?, ?)", [
    id,
    name,
    JSON.stringify(section),
  ]);
  return id;
}

/* ================================= media ================================== */

export async function mysqlAdminListMedia() {
  const rows = await mysqlQuery<Row>(
    "SELECT * FROM `media` ORDER BY `created_at` DESC, `id` ASC LIMIT 1000",
  );
  return rows.map((r) => normalizeRow("media", r));
}

export async function mysqlAdminGetMediaById(id: string) {
  const rows = await mysqlQuery<Row>("SELECT * FROM `media` WHERE `id` = ? LIMIT 1", [id]);
  return rows[0] ? normalizeRow("media", rows[0]) : null;
}

export async function mysqlAdminInsertMedia(fields: {
  name: string;
  path: string;
  url: string;
  mime_type: string;
  size: number;
}) {
  const id = randomUUID();
  await mysqlExecute(
    "INSERT INTO `media` (`id`, `name`, `url`, `path`, `mime_type`, `size`, `alt`, `folder`) VALUES (?, ?, ?, ?, ?, ?, '', '')",
    [id, fields.name, fields.url, fields.path, fields.mime_type, fields.size],
  );
  const row = await mysqlAdminGetMediaById(id);
  if (!row) throw new Error("Failed to read media record.");
  return row;
}

export async function mysqlAdminReplaceMedia(
  id: string,
  fields: { path: string; url: string; mime_type: string; size: number },
) {
  const old = await mysqlAdminGetMediaById(id);
  await mysqlExecute(
    "UPDATE `media` SET `path` = ?, `url` = ?, `mime_type` = ?, `size` = ? WHERE `id` = ?",
    [fields.path, fields.url, fields.mime_type, fields.size, id],
  );
  const row = await mysqlAdminGetMediaById(id);
  if (!row) throw new Error("Media record not found.");
  return { item: row, old };
}

export async function mysqlAdminUpdateMediaMeta(
  id: string,
  fields: { name: string; alt: string; folder: string },
) {
  await mysqlExecute("UPDATE `media` SET `name` = ?, `alt` = ?, `folder` = ? WHERE `id` = ?", [
    fields.name,
    fields.alt,
    fields.folder,
    id,
  ]);
}

/* =============================== CRM & audit ============================== */

export async function mysqlCountLeadsByIpSince(ipHash: string, sinceIso: string): Promise<number> {
  const rows = await mysqlQuery<Row>(
    "SELECT COUNT(*) AS cnt FROM `leads` WHERE `ip_hash` = ? AND `created_at` >= ?",
    [ipHash, toMysqlDatetime(sinceIso)],
  );
  return Number(rows[0]?.["cnt"] ?? 0);
}

export async function mysqlHasDuplicateLeadSince(
  email: string,
  message: string,
  sinceIso: string,
): Promise<boolean> {
  const rows = await mysqlQuery<Row>(
    "SELECT `id` FROM `leads` WHERE `email` = ? AND `message` = ? AND `created_at` >= ? LIMIT 1",
    [email, message, toMysqlDatetime(sinceIso)],
  );
  return rows.length > 0;
}

export async function mysqlInsertLead(input: {
  name: string;
  company: string | null;
  email: string;
  phone: string | null;
  service: string;
  message: string;
  budget: string | null;
  project_type: string | null;
  preferred_contact_method: string | null;
  timeline: string | null;
  referral_source: string | null;
  source: string;
  ip_hash: string;
}): Promise<string> {
  const id = randomUUID();
  await mysqlExecute(
    "INSERT INTO `leads` (`id`, `name`, `company`, `email`, `phone`, `service`, `message`, `budget`, `project_type`, `preferred_contact_method`, `timeline`, `referral_source`, `status`, `source`, `ip_hash`) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'NEW', ?, ?)",
    [
      id,
      input.name,
      input.company,
      input.email,
      input.phone,
      input.service,
      input.message,
      input.budget,
      input.project_type,
      input.preferred_contact_method,
      input.timeline,
      input.referral_source,
      input.source,
      input.ip_hash,
    ],
  );
  return id;
}

export async function mysqlListLeads() {
  const rows = await mysqlQuery<Row>("SELECT * FROM `leads` ORDER BY `created_at` DESC");
  return rows.map((r) => normalizeRow("leads", r));
}

export async function mysqlListLeadNotes(leadId: string) {
  const rows = await mysqlQuery<Row>(
    "SELECT * FROM `lead_notes` WHERE `lead_id` = ? ORDER BY `created_at` DESC",
    [leadId],
  );
  return rows.map((r) => normalizeRow("lead_notes", r));
}

export async function mysqlAddLeadNote(leadId: string, note: string, kind: string) {
  const id = randomUUID();
  await mysqlExecute(
    "INSERT INTO `lead_notes` (`id`, `lead_id`, `note`, `kind`) VALUES (?, ?, ?, ?)",
    [id, leadId, note, kind],
  );
  const rows = await mysqlQuery<Row>("SELECT * FROM `lead_notes` WHERE `id` = ? LIMIT 1", [id]);
  if (!rows[0]) throw new Error("Failed to read inserted note.");
  return normalizeRow("lead_notes", rows[0]);
}

export async function mysqlUpdateLeadStatus(leadId: string, status: LeadStatus) {
  await mysqlExecute("UPDATE `leads` SET `status` = ? WHERE `id` = ?", [status, leadId]);
}

export async function mysqlUpdateLead(leadId: string, fields: Record<string, unknown>) {
  const spec = getSpec("leads");
  const sets: string[] = [];
  const args: (string | number | null)[] = [];
  for (const [k, v] of Object.entries(fields)) {
    if (k === "id" || k === "created_at" || k === "updated_at") continue;
    if (!spec.columns.includes(k)) continue;
    sets.push(`\`${k}\` = ?`);
    args.push(serializeValue(spec, k, v));
  }
  if (sets.length === 0) return;
  args.push(leadId);
  await mysqlExecute(`UPDATE \`leads\` SET ${sets.join(", ")} WHERE \`id\` = ?`, args);
}

export async function mysqlDeleteLead(leadId: string) {
  await mysqlWithTransaction(async (conn) => {
    await conn.execute("DELETE FROM `lead_notes` WHERE `lead_id` = ?", [leadId]);
    await conn.execute("DELETE FROM `leads` WHERE `id` = ?", [leadId]);
  });
}

export async function mysqlInsertAuditLog(
  action: string,
  entityType: string,
  entityId: string | null,
  metadata: Record<string, unknown>,
  userId: string | null,
) {
  await mysqlExecute(
    "INSERT INTO `audit_logs` (`id`, `action`, `entity_type`, `entity_id`, `user_id`, `metadata`) VALUES (?, ?, ?, ?, ?, ?)",
    [randomUUID(), action, entityType, entityId, userId, JSON.stringify(metadata)],
  );
}

export async function mysqlListAuditLogs(limit = 300) {
  const safeLimit = Math.max(1, Math.min(500, Math.floor(limit)));
  const rows = await mysqlQuery<Row>(
    `SELECT * FROM \`audit_logs\` ORDER BY \`created_at\` DESC LIMIT ${safeLimit}`,
  );
  return rows.map((r) => normalizeRow("audit_logs", r));
}

export async function mysqlDashboardStats(seesLeads: boolean) {
  const count = async (table: string, where?: string) => {
    getSpec(table);
    const rows = await mysqlQuery<Row>(
      `SELECT COUNT(*) AS cnt FROM \`${table}\`${where ? ` WHERE ${where}` : ""}`,
    );
    return Number(rows[0]?.["cnt"] ?? 0);
  };
  const [services, projects, posts, pages, leads, newLeads, activity] = await Promise.all([
    count("services", "`is_published` = 1"),
    count("projects", "`is_published` = 1"),
    count("posts", "`is_published` = 1"),
    count("pages", "`is_published` = 1"),
    seesLeads ? count("leads") : Promise.resolve(null),
    seesLeads ? count("leads", "`status` = 'NEW'") : Promise.resolve(null),
    seesLeads
      ? mysqlQuery<Row>(
          "SELECT `id`, `action`, `entity_type`, `metadata`, `created_at` FROM `audit_logs` ORDER BY `created_at` DESC LIMIT 8",
        ).then((rows) => rows.map((r) => normalizeRow("audit_logs", r)))
      : Promise.resolve([] as Row[]),
  ]);
  return { services, projects, posts, pages, leads, newLeads, activity };
}

/* ============================= auth & users =============================== */

export async function mysqlCountLoginFailuresSince(
  identifier: string,
  sinceIso: string,
): Promise<number> {
  const rows = await mysqlQuery<Row>(
    "SELECT COUNT(*) AS cnt FROM `login_attempts` WHERE `identifier` = ? AND `successful` = 0 AND `created_at` >= ?",
    [identifier, toMysqlDatetime(sinceIso)],
  );
  return Number(rows[0]?.["cnt"] ?? 0);
}

export async function mysqlRecordLoginAttempt(identifier: string, successful: boolean) {
  await mysqlExecute(
    "INSERT INTO `login_attempts` (`id`, `identifier`, `successful`) VALUES (?, ?, ?)",
    [randomUUID(), identifier, successful ? 1 : 0],
  );
  if (successful) {
    await mysqlExecute("DELETE FROM `login_attempts` WHERE `identifier` = ? AND `successful` = 0", [
      identifier,
    ]);
  }
}

export async function mysqlGetUserRoles(userId: string): Promise<Role[]> {
  const rows = await mysqlQuery<Row>("SELECT `role` FROM `user_roles` WHERE `user_id` = ?", [
    userId,
  ]);
  return rows.map((r) => String(r["role"]) as Role);
}

export async function mysqlFindUserByEmail(email: string) {
  const rows = await mysqlQuery<Row>(
    "SELECT `id`, `email`, `password_hash`, `is_active`, `last_sign_in_at`, `created_at` FROM `users` WHERE `email` = ? LIMIT 1",
    [email.trim().toLowerCase()],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    id: String(row["id"]),
    email: String(row["email"]),
    password_hash: String(row["password_hash"]),
    is_active: toBool(row["is_active"]),
    last_sign_in_at: toIsoUtc(row["last_sign_in_at"]),
    created_at: toIsoUtc(row["created_at"]) ?? new Date().toISOString(),
  };
}

export async function mysqlFindUserById(userId: string) {
  const rows = await mysqlQuery<Row>(
    "SELECT `id`, `email`, `password_hash`, `is_active` FROM `users` WHERE `id` = ? LIMIT 1",
    [userId],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    id: String(row["id"]),
    email: String(row["email"]),
    password_hash: String(row["password_hash"]),
    is_active: toBool(row["is_active"]),
  };
}

export async function mysqlTouchUserSignIn(userId: string) {
  await mysqlExecute("UPDATE `users` SET `last_sign_in_at` = UTC_TIMESTAMP(3) WHERE `id` = ?", [
    userId,
  ]);
}

export async function mysqlCreateSession(params: {
  userId: string;
  tokenHash: string;
  expiresAtIso: string;
  userAgent?: string | null;
  ipHash?: string | null;
}) {
  const id = randomUUID();
  await mysqlExecute(
    "INSERT INTO `sessions` (`id`, `user_id`, `token_hash`, `expires_at`, `last_seen_at`, `user_agent`, `ip_hash`) VALUES (?, ?, ?, ?, UTC_TIMESTAMP(3), ?, ?)",
    [
      id,
      params.userId,
      params.tokenHash,
      toMysqlDatetime(params.expiresAtIso),
      params.userAgent ? params.userAgent.slice(0, 255) : null,
      params.ipHash ?? null,
    ],
  );
  return id;
}

export async function mysqlGetSessionUser(tokenHash: string) {
  const rows = await mysqlQuery<Row>(
    "SELECT s.`id` AS session_id, u.`id` AS user_id, u.`email`, u.`is_active` FROM `sessions` s INNER JOIN `users` u ON u.`id` = s.`user_id` WHERE s.`token_hash` = ? AND s.`expires_at` > UTC_TIMESTAMP(3) LIMIT 1",
    [tokenHash],
  );
  const row = rows[0];
  if (!row || !toBool(row["is_active"])) return null;
  return {
    sessionId: String(row["session_id"]),
    userId: String(row["user_id"]),
    email: String(row["email"]),
  };
}

export async function mysqlDeleteSessionByHash(tokenHash: string) {
  await mysqlExecute("DELETE FROM `sessions` WHERE `token_hash` = ?", [tokenHash]);
}

export async function mysqlDeleteUserSessions(userId: string, keepTokenHash?: string) {
  if (keepTokenHash) {
    await mysqlExecute("DELETE FROM `sessions` WHERE `user_id` = ? AND `token_hash` <> ?", [
      userId,
      keepTokenHash,
    ]);
  } else {
    await mysqlExecute("DELETE FROM `sessions` WHERE `user_id` = ?", [userId]);
  }
}

export async function mysqlUpdateUserPassword(userId: string, passwordHash: string) {
  await mysqlExecute("UPDATE `users` SET `password_hash` = ? WHERE `id` = ?", [
    passwordHash,
    userId,
  ]);
}

export async function mysqlCreatePasswordResetToken(
  userId: string,
  tokenHash: string,
  expiresAtIso: string,
) {
  await mysqlExecute(
    "INSERT INTO `password_reset_tokens` (`id`, `user_id`, `token_hash`, `expires_at`) VALUES (?, ?, ?, ?)",
    [randomUUID(), userId, tokenHash, toMysqlDatetime(expiresAtIso)],
  );
}

export async function mysqlConsumePasswordResetToken(tokenHash: string): Promise<string | null> {
  return mysqlWithTransaction(async (conn) => {
    const [rows] = await conn.execute(
      "SELECT `id`, `user_id` FROM `password_reset_tokens` WHERE `token_hash` = ? AND `used_at` IS NULL AND `expires_at` > UTC_TIMESTAMP(3) LIMIT 1 FOR UPDATE",
      [tokenHash],
    );
    const list = Array.isArray(rows) ? (rows as Row[]) : [];
    const row = list[0];
    if (!row) return null;
    await conn.execute(
      "UPDATE `password_reset_tokens` SET `used_at` = UTC_TIMESTAMP(3) WHERE `id` = ?",
      [String(row["id"])],
    );
    return String(row["user_id"]);
  });
}

export async function mysqlListUsers(currentUserId: string) {
  const [users, roles] = await Promise.all([
    mysqlQuery<Row>(
      "SELECT `id`, `email`, `created_at`, `last_sign_in_at` FROM `users` ORDER BY `created_at` ASC",
    ),
    mysqlQuery<Row>("SELECT `user_id`, `role` FROM `user_roles`"),
  ]);
  return users.map((u) => {
    const uid = String(u["id"]);
    return {
      id: uid,
      email: String(u["email"]),
      created_at: toIsoUtc(u["created_at"]) ?? new Date().toISOString(),
      last_sign_in_at: toIsoUtc(u["last_sign_in_at"]),
      roles: roles
        .filter((r) => String(r["user_id"]) === uid)
        .map((r) => String(r["role"]) as Role),
      isYou: uid === currentUserId,
    };
  });
}

export async function mysqlCreateUser(email: string, passwordHash: string, roles: Role[]) {
  const userId = randomUUID();
  try {
    await mysqlWithTransaction(async (conn) => {
      await conn.execute(
        "INSERT INTO `users` (`id`, `email`, `password_hash`, `is_active`) VALUES (?, ?, ?, 1)",
        [userId, email.trim().toLowerCase(), passwordHash],
      );
      for (const role of roles) {
        await conn.execute("INSERT INTO `user_roles` (`id`, `user_id`, `role`) VALUES (?, ?, ?)", [
          randomUUID(),
          userId,
          role,
        ]);
      }
    });
    return userId;
  } catch (error) {
    if (isDuplicateEntryError(error)) {
      throw new Error("A user with that email already exists.");
    }
    throw error;
  }
}

export async function mysqlSetUserRoles(userId: string, roles: Role[]) {
  await mysqlWithTransaction(async (conn) => {
    await conn.execute("DELETE FROM `user_roles` WHERE `user_id` = ?", [userId]);
    for (const role of roles) {
      await conn.execute("INSERT INTO `user_roles` (`id`, `user_id`, `role`) VALUES (?, ?, ?)", [
        randomUUID(),
        userId,
        role,
      ]);
    }
  });
}

export async function mysqlDeleteUser(userId: string) {
  await mysqlWithTransaction(async (conn) => {
    await conn.execute("DELETE FROM `sessions` WHERE `user_id` = ?", [userId]);
    await conn.execute("DELETE FROM `password_reset_tokens` WHERE `user_id` = ?", [userId]);
    await conn.execute("DELETE FROM `user_roles` WHERE `user_id` = ?", [userId]);
    await conn.execute("DELETE FROM `users` WHERE `id` = ?", [userId]);
  });
}
