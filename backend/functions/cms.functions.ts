import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireAuth } from "@backend/lib/auth-middleware.server";
import type { Json } from "@backend/shared/supabase-types";
import { audit, requireStaff, type StaffContext } from "@backend/lib/audit.server";
import { blocks, getBlock, type Section } from "@backend/shared/cms/blocks";
import { defaultSettings, mergeSettings, type SiteSettings } from "@backend/shared/cms/defaults";
import { themeProblems } from "@backend/shared/cms/theme";
import {
  ADMIN_ROLES,
  ALL_ROLES,
  CONTENT_ROLES,
  LEAD_ROLES,
  PROJECT_ROLES,
  SUPER_ROLES,
  canAccess,
  getCollection,
  getSettingsGroup,
  missingRequired,
  sanitizeRecord,
  slugify,
  type Role,
} from "@backend/shared/cms/schema";
import {
  POST_COLS,
  loadBlockData,
  loadPage,
  loadSite,
  publicDb,
  summarise,
} from "@backend/lib/cms/public.server";
import type { Faq, MediaItem, Post, Project, Service } from "@backend/shared/cms/types";

type Rec = { [key: string]: Json };
const untyped = (c: StaffContext) => c.supabase as unknown as SupabaseClient;
const fail = (e: { message: string; code?: string } | null) => {
  if (!e) return;
  if (e.code === "23505") throw new Error("That web address (slug) is already in use.");
  throw new Error(e.message);
};
const id = z.string().uuid();
const slug = z.string().trim().min(1).max(80);

/* ============================== public reads ============================== */

export const getSite = createServerFn({ method: "GET" }).handler(() => loadSite());

export const getPage = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string }) => z.object({ slug }).parse(d))
  .handler(({ data }) => loadPage(data.slug));

export const getServices = createServerFn({ method: "GET" }).handler(async () => {
  const { resolveDbDriver } = await import("@backend/db/config.server");
  if (resolveDbDriver() === "mysql") {
    const { mysqlListPublished } = await import("@backend/db/mysql-queries.server");
    try {
      return (await mysqlListPublished("services", "sort_order")) as unknown as Service[];
    } catch (error) {
      console.error("getServices (mysql) failed:", error);
      throw new Error("Unable to load services right now.");
    }
  }
  const { data, error } = await publicDb()
    .from("services")
    .select("*")
    .eq("is_published", true)
    .order("sort_order");
  if (error) {
    console.error("getServices failed:", error.message);
    throw new Error("Unable to load services right now.");
  }
  return (data ?? []) as Service[];
});

export const getService = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string }) => z.object({ slug }).parse(d))
  .handler(async ({ data }) => {
    const { resolveDbDriver } = await import("@backend/db/config.server");
    if (resolveDbDriver() === "mysql") {
      const { mysqlGetPublishedBySlug, mysqlGetPublishedServiceSummaryLinks, mysqlListPublished } =
        await import("@backend/db/mysql-queries.server");
      let one;
      try {
        one = await mysqlGetPublishedBySlug("services", data.slug);
      } catch (error) {
        console.error(`getService(${data.slug}) (mysql) failed:`, error);
        throw new Error("Unable to load service details right now.");
      }
      if (!one) return null;
      const [all, projects] = await Promise.all([
        mysqlGetPublishedServiceSummaryLinks().catch((err) => {
          console.error("getService related services (mysql) failed:", err);
          return [];
        }),
        mysqlListPublished("projects", "sort_order").catch((err) => {
          console.error("getService related projects (mysql) failed:", err);
          return [];
        }),
      ]);
      const service = one as unknown as Service;
      const related = (projects as unknown as Project[])
        .filter((p) => Array.isArray(p.services) && p.services.includes(service.title))
        .slice(0, 3);
      const others = all.filter((s) => s.slug !== service.slug).slice(0, 12);
      return { service, related, others };
    }

    const db = publicDb();
    const [one, all, projects] = await Promise.all([
      db.from("services").select("*").eq("slug", data.slug).eq("is_published", true).maybeSingle(),
      db
        .from("services")
        .select("slug,title,short_description,is_primary")
        .eq("is_published", true)
        .order("sort_order"),
      db.from("projects").select("*").eq("is_published", true).order("sort_order"),
    ]);
    if (one.error) {
      console.error(`getService(${data.slug}) failed:`, one.error.message);
      throw new Error("Unable to load service details right now.");
    }
    if (all.error) console.error("getService related services failed:", all.error.message);
    if (projects.error)
      console.error("getService related projects failed:", projects.error.message);
    if (!one.data) return null;
    const service = one.data as Service;
    const related = ((projects.data ?? []) as Project[])
      .filter((p) => Array.isArray(p.services) && p.services.includes(service.title))
      .slice(0, 3);
    const others = (
      (all.data ?? []) as Pick<Service, "slug" | "title" | "short_description" | "is_primary">[]
    )
      .filter((s) => s.slug !== service.slug)
      .slice(0, 12);
    return { service, related, others };
  });

export const getProjects = createServerFn({ method: "GET" }).handler(async () => {
  const { resolveDbDriver } = await import("@backend/db/config.server");
  if (resolveDbDriver() === "mysql") {
    const { mysqlListPublished } = await import("@backend/db/mysql-queries.server");
    try {
      return (await mysqlListPublished("projects", "sort_order")) as unknown as Project[];
    } catch (error) {
      console.error("getProjects (mysql) failed:", error);
      throw new Error("Unable to load projects right now.");
    }
  }
  const { data, error } = await publicDb()
    .from("projects")
    .select("*")
    .eq("is_published", true)
    .order("sort_order");
  if (error) {
    console.error("getProjects failed:", error.message);
    throw new Error("Unable to load projects right now.");
  }
  return (data ?? []) as Project[];
});

export const getProject = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string }) => z.object({ slug }).parse(d))
  .handler(async ({ data }) => {
    const { resolveDbDriver } = await import("@backend/db/config.server");
    if (resolveDbDriver() === "mysql") {
      const { mysqlGetOtherPublishedProjects, mysqlGetPublishedBySlug } =
        await import("@backend/db/mysql-queries.server");
      let row;
      try {
        row = await mysqlGetPublishedBySlug("projects", data.slug);
      } catch (error) {
        console.error(`getProject(${data.slug}) (mysql) failed:`, error);
        throw new Error("Unable to load project details right now.");
      }
      if (!row) return null;
      const project = row as unknown as Project;
      const others = (await mysqlGetOtherPublishedProjects(project.id, 12).catch((err) => {
        console.error("getProject related (mysql) failed:", err);
        return [];
      })) as unknown as Project[];
      const related = [
        ...others.filter((p) => p.category === project.category),
        ...others.filter((p) => p.category !== project.category),
      ].slice(0, 3);
      return { project, related };
    }

    const db = publicDb();
    const { data: row, error } = await db
      .from("projects")
      .select("*")
      .eq("slug", data.slug)
      .eq("is_published", true)
      .maybeSingle();
    if (error) {
      console.error(`getProject(${data.slug}) failed:`, error.message);
      throw new Error("Unable to load project details right now.");
    }
    if (!row) return null;
    const project = row as Project;
    const { data: rest, error: restError } = await db
      .from("projects")
      .select("*")
      .eq("is_published", true)
      .neq("id", project.id)
      .order("sort_order")
      .limit(12);
    if (restError) console.error("getProject related failed:", restError.message);
    const others = (rest ?? []) as Project[];
    const related = [
      ...others.filter((p) => p.category === project.category),
      ...others.filter((p) => p.category !== project.category),
    ].slice(0, 3);
    return { project, related };
  });

const PAGE_SIZE = 9;
export const getPosts = createServerFn({ method: "GET" })
  .inputValidator((d: { q?: string; category?: string; tag?: string; page?: number }) =>
    z
      .object({
        q: z.string().trim().max(80).optional(),
        category: z.string().trim().max(80).optional(),
        tag: z.string().trim().max(80).optional(),
        page: z.number().int().min(1).max(500).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { resolveDbDriver } = await import("@backend/db/config.server");
    if (resolveDbDriver() === "mysql") {
      const { mysqlListPublishedPosts } = await import("@backend/db/mysql-queries.server");
      try {
        const res = await mysqlListPublishedPosts({
          q: data.q,
          category: data.category,
          tag: data.tag,
          page: data.page,
          pageSize: PAGE_SIZE,
        });
        return {
          posts: summarise(res.rows),
          total: res.total,
          pageSize: PAGE_SIZE,
          categories: res.categories,
        };
      } catch (error) {
        console.error("getPosts (mysql) failed:", error);
        throw new Error("Unable to load blog posts right now.");
      }
    }

    const db = publicDb();
    const now = new Date().toISOString();
    const page = data.page ?? 1;
    let query = db
      .from("posts")
      .select(`${POST_COLS},content`, { count: "exact" })
      .eq("is_published", true)
      .lte("published_at", now);
    if (data.category) query = query.eq("category", data.category);
    if (data.tag) query = query.contains("tags", JSON.stringify([data.tag]));
    if (data.q) {
      const term = data.q.replace(/[%_,()\\"]/g, " ").trim();
      if (term) query = query.or(`title.ilike.%${term}%,excerpt.ilike.%${term}%`);
    }
    const [list, cats] = await Promise.all([
      query
        .order("published_at", { ascending: false })
        .order("id")
        .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
      db.from("posts").select("category").eq("is_published", true).lte("published_at", now),
    ]);
    if (list.error) {
      console.error("getPosts failed:", list.error.message);
      throw new Error("Unable to load blog posts right now.");
    }
    if (cats.error) console.error("getPosts categories failed:", cats.error.message);
    const categories = [
      ...new Set(((cats.data ?? []) as { category: string }[]).map((c) => c.category)),
    ]
      .filter(Boolean)
      .sort();
    return {
      posts: summarise(list.data),
      total: list.count ?? 0,
      pageSize: PAGE_SIZE,
      categories,
    };
  });

export const getPost = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string }) => z.object({ slug }).parse(d))
  .handler(async ({ data }) => {
    const { resolveDbDriver } = await import("@backend/db/config.server");
    if (resolveDbDriver() === "mysql") {
      const { mysqlGetOtherPublishedPosts, mysqlGetPublishedPost } =
        await import("@backend/db/mysql-queries.server");
      let row;
      try {
        row = await mysqlGetPublishedPost(data.slug);
      } catch (error) {
        console.error(`getPost(${data.slug}) (mysql) failed:`, error);
        throw new Error("Unable to load this article right now.");
      }
      if (!row) return null;
      const post = row as unknown as Post;
      const rest = await mysqlGetOtherPublishedPosts(post.id, 12).catch((err) => {
        console.error("getPost related (mysql) failed:", err);
        return [];
      });
      const others = summarise(rest);
      const related = [
        ...others.filter((p) => p.category === post.category),
        ...others.filter((p) => p.category !== post.category),
      ].slice(0, 3);
      return { post, related };
    }

    const db = publicDb();
    const now = new Date().toISOString();
    const { data: row, error } = await db
      .from("posts")
      .select("*")
      .eq("slug", data.slug)
      .eq("is_published", true)
      .lte("published_at", now)
      .maybeSingle();
    if (error) {
      console.error(`getPost(${data.slug}) failed:`, error.message);
      throw new Error("Unable to load this article right now.");
    }
    if (!row) return null;
    const post = row as Post;
    const { data: rest, error: restError } = await db
      .from("posts")
      .select(`${POST_COLS},content`)
      .eq("is_published", true)
      .lte("published_at", now)
      .neq("id", post.id)
      .order("published_at", { ascending: false })
      .limit(12);
    if (restError) console.error("getPost related failed:", restError.message);
    const others = summarise(rest);
    const related = [
      ...others.filter((p) => p.category === post.category),
      ...others.filter((p) => p.category !== post.category),
    ].slice(0, 3);
    return { post, related };
  });

export const getFaqs = createServerFn({ method: "GET" }).handler(async () => {
  const { resolveDbDriver } = await import("@backend/db/config.server");
  if (resolveDbDriver() === "mysql") {
    const { mysqlListPublished } = await import("@backend/db/mysql-queries.server");
    try {
      return (await mysqlListPublished("faqs", "sort_order")) as unknown as Faq[];
    } catch (error) {
      console.error("getFaqs (mysql) failed:", error);
      throw new Error("Unable to load FAQs right now.");
    }
  }
  const { data, error } = await publicDb()
    .from("faqs")
    .select("*")
    .eq("is_published", true)
    .order("sort_order");
  if (error) {
    console.error("getFaqs failed:", error.message);
    throw new Error("Unable to load FAQs right now.");
  }
  return (data ?? []) as Faq[];
});

/* ================================ identity ================================ */

export const getMe = createServerFn({ method: "GET" })
  .middleware([requireAuth])
  .handler(async ({ context }) => {
    const roles = await requireStaff(context, ALL_ROLES);
    return { roles, email: context.email };
  });

/* =============================== collections ============================== */

const collectionInput = z.object({ collection: z.string().max(40) });
function collectionOf(key: string) {
  const c = getCollection(key);
  if (!c) throw new Error("Unknown content type");
  return c;
}

export const cmsList = createServerFn({ method: "GET" })
  .middleware([requireAuth])
  .inputValidator((d: { collection: string }) => collectionInput.parse(d))
  .handler(async ({ context, data }) => {
    const c = collectionOf(data.collection);
    await requireStaff(context, c.roles);
    if (context.driver === "mysql") {
      const { mysqlAdminListCollection } = await import("@backend/db/mysql-queries.server");
      return (await mysqlAdminListCollection(c.table, c.orderBy, c.preset)) as Rec[];
    }
    let q = untyped(context).from(c.table).select("*");
    for (const [k, v] of Object.entries(c.preset ?? {})) q = q.eq(k, v);
    const { data: rows, error } = await q
      .order(c.orderBy, { ascending: c.orderBy === "sort_order" })
      .order("id")
      .limit(1000);
    fail(error);
    return (rows ?? []) as Rec[];
  });

export const cmsSave = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((d: { collection: string; id?: string | null; values: Rec }) =>
    collectionInput
      .extend({ id: id.nullish(), values: z.record(z.string(), z.unknown()) })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const c = collectionOf(data.collection);
    await requireStaff(context, c.roles);
    const values = sanitizeRecord(c.fields, data.values);
    if (c.fields.some((f) => f.name === "slug") && !values["slug"] && !data.id)
      values["slug"] = slugify(String(values[c.titleField] ?? ""));
    const missing = missingRequired(
      c.fields.filter((f) => !data.id || f.name in values),
      values,
    );
    if (missing.length) throw new Error(`Please fill in: ${missing.join(", ")}`);
    if (c.table === "posts" && values["is_published"] === true && !values["published_at"])
      values["published_at"] = new Date().toISOString();

    let row: Rec;
    if (context.driver === "mysql") {
      const { mysqlAdminSaveCollectionRow } = await import("@backend/db/mysql-queries.server");
      row = (await mysqlAdminSaveCollectionRow(c.table, data.id, values, c.preset)) as Rec;
    } else {
      const db = untyped(context).from(c.table);
      const res = data.id
        ? await db.update(values).eq("id", data.id).select("*").single()
        : await db
            .insert({ ...c.preset, ...values })
            .select("*")
            .single();
      fail(res.error);
      row = res.data as Rec;
    }
    await audit(
      data.id ? "CONTENT_UPDATED" : "CONTENT_CREATED",
      c.key,
      String(row["id"]),
      { title: row[c.titleField] ?? "" },
      context.userId,
    );
    return row;
  });

export const cmsDelete = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((d: { collection: string; id: string }) =>
    collectionInput.extend({ id }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const c = collectionOf(data.collection);
    await requireStaff(context, c.roles);
    if (context.driver === "mysql") {
      const { mysqlAdminDeleteById } = await import("@backend/db/mysql-queries.server");
      await mysqlAdminDeleteById(c.table, data.id);
    } else {
      const { error } = await untyped(context).from(c.table).delete().eq("id", data.id);
      fail(error);
    }
    await audit("CONTENT_DELETED", c.key, data.id, {}, context.userId);
    return { ok: true as const };
  });

export const cmsReorder = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((d: { collection: string; ids: string[] }) =>
    collectionInput.extend({ ids: z.array(id).max(500) }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const c = collectionOf(data.collection);
    await requireStaff(context, c.roles);
    if (context.driver === "mysql") {
      const { mysqlAdminReorder } = await import("@backend/db/mysql-queries.server");
      await mysqlAdminReorder(c.table, data.ids);
    } else {
      const db = untyped(context);
      const results = await Promise.all(
        data.ids.map((rowId, i) =>
          db
            .from(c.table)
            .update({ sort_order: i + 1 })
            .eq("id", rowId),
        ),
      );
      fail(results.find((r) => r.error)?.error ?? null);
    }
    await audit("CONTENT_REORDERED", c.key, null, { count: data.ids.length }, context.userId);
    return { ok: true as const };
  });

/* ================================ settings ================================ */

export const settingsGet = createServerFn({ method: "GET" })
  .middleware([requireAuth])
  .handler(async ({ context }): Promise<SiteSettings> => {
    await requireStaff(context, ADMIN_ROLES);
    if (context.driver === "mysql") {
      const { mysqlAdminGetAllSettings } = await import("@backend/db/mysql-queries.server");
      return mergeSettings(await mysqlAdminGetAllSettings());
    }
    const { data, error } = await context.supabase!.from("site_settings").select("key,value");
    fail(error);
    return mergeSettings((data ?? []) as never);
  });

export const settingsSave = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((d: { key: string; value: Rec }) =>
    z.object({ key: z.string().max(40), value: z.record(z.string(), z.unknown()) }).parse(d),
  )
  .handler(async ({ context, data }) => {
    await requireStaff(context, ADMIN_ROLES);
    const group = getSettingsGroup(data.key);
    if (!group) throw new Error("Unknown settings group");
    const value = sanitizeRecord(group.fields, data.value);
    const missing = missingRequired(group.fields, value);
    if (missing.length) throw new Error(`Please fill in: ${missing.join(", ")}`);
    if (group.key === "theme") {
      const merged = { ...defaultSettings.theme, ...value } as SiteSettings["theme"];
      const problems = themeProblems(merged);
      if (problems.length) throw new Error(problems.join(" "));
    }
    if (context.driver === "mysql") {
      const { mysqlAdminUpsertSetting } = await import("@backend/db/mysql-queries.server");
      await mysqlAdminUpsertSetting(group.key, value, group.isPublic);
    } else {
      const { error } = await context
        .supabase!.from("site_settings")
        .upsert({ key: group.key, value: value as never, is_public: group.isPublic });
      fail(error);
    }
    await audit("SETTINGS_UPDATED", "settings", null, { group: group.key }, context.userId);
    return { ok: true as const };
  });

/* ============================ pages & builder ============================= */

function cleanSections(input: unknown): Section[] {
  if (!Array.isArray(input)) return [];
  const pick = <T extends string>(v: unknown, allowed: readonly T[], d: T) =>
    allowed.includes(v as T) ? (v as T) : d;
  return input.slice(0, 60).flatMap((raw, i): Section[] => {
    if (!raw || typeof raw !== "object") return [];
    const s = raw as Record<string, unknown>;
    const def = getBlock(String(s["type"]));
    if (!def) return [];
    return [
      {
        id: typeof s["id"] === "string" ? s["id"].slice(0, 40) : `s${i}`,
        type: def.type,
        bg: pick(s["bg"], ["white", "cream", "dark"] as const, "white"),
        spacing: pick(s["spacing"], ["compact", "normal", "spacious"] as const, "normal"),
        align: pick(s["align"], ["left", "center"] as const, "left"),
        hidden: s["hidden"] === true,
        props: sanitizeRecord(def.fields, (s["props"] ?? {}) as Record<string, unknown>) as Rec,
      },
    ];
  });
}

export type AdminPage = {
  id: string;
  slug: string;
  title: string;
  draft: Section[];
  has_changes: boolean;
  is_published: boolean;
  is_system: boolean;
  seo_title: string;
  seo_description: string;
  updated_at: string;
};
const toAdminPage = (r: Record<string, unknown>): AdminPage => ({
  id: String(r["id"]),
  slug: String(r["slug"]),
  title: String(r["title"]),
  draft: (r["draft"] ?? []) as Section[],
  has_changes: JSON.stringify(r["draft"]) !== JSON.stringify(r["published"]),
  is_published: r["is_published"] === true,
  is_system: r["is_system"] === true,
  seo_title: String(r["seo_title"] ?? ""),
  seo_description: String(r["seo_description"] ?? ""),
  updated_at: String(r["updated_at"]),
});

export const pagesList = createServerFn({ method: "GET" })
  .middleware([requireAuth])
  .handler(async ({ context }) => {
    await requireStaff(context, CONTENT_ROLES);
    if (context.driver === "mysql") {
      const { mysqlAdminListPages } = await import("@backend/db/mysql-queries.server");
      return (await mysqlAdminListPages()).map((r) => toAdminPage(r));
    }
    const { data, error } = await context.supabase!.from("pages").select("*").order("created_at");
    fail(error);
    return (data ?? []).map((r) => toAdminPage(r));
  });

export const pageGet = createServerFn({ method: "GET" })
  .middleware([requireAuth])
  .inputValidator((d: { id: string }) => z.object({ id }).parse(d))
  .handler(async ({ context, data }) => {
    await requireStaff(context, CONTENT_ROLES);
    if (context.driver === "mysql") {
      const { mysqlAdminGetPageAndSaved } = await import("@backend/db/mysql-queries.server");
      const { page, saved } = await mysqlAdminGetPageAndSaved(data.id);
      if (!page) return null;
      const blockData = await loadBlockData([], undefined, true);
      return {
        page: toAdminPage(page),
        saved: saved.map((s) => ({
          id: String(s["id"]),
          name: String(s["name"]),
          section: s["section"] as Section,
        })),
        blockData,
      };
    }

    const [page, saved] = await Promise.all([
      context.supabase!.from("pages").select("*").eq("id", data.id).maybeSingle(),
      context.supabase!.from("saved_sections").select("*").order("created_at"),
    ]);
    fail(page.error);
    if (!page.data) return null;
    const blockData = await loadBlockData([], publicDb(), true);
    return {
      page: toAdminPage(page.data),
      saved: (saved.data ?? []).map((s) => ({
        id: s.id,
        name: s.name,
        section: s.section as unknown as Section,
      })),
      blockData,
    };
  });

const RESERVED = new Set(
  "home about services projects portfolio case-studies blog contact quote faqs privacy terms auth dashboard reset-password api media sitemap.xml robots.txt".split(
    " ",
  ),
);

export const pageCreate = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((d: { title: string }) =>
    z.object({ title: z.string().trim().min(1).max(120) }).parse(d),
  )
  .handler(async ({ context, data }) => {
    await requireStaff(context, CONTENT_ROLES);
    const pageSlug = slugify(data.title);
    if (!pageSlug || RESERVED.has(pageSlug))
      throw new Error("That title is reserved by an existing page. Please choose another.");
    const hero = blocks[0]!;
    const draft: Section[] = [
      {
        id: "s1",
        type: hero.type,
        bg: "white",
        spacing: "normal",
        align: "left",
        hidden: false,
        props: { ...hero.defaults, title: data.title },
      },
    ];
    let pageId: string;
    if (context.driver === "mysql") {
      const { mysqlAdminCreatePage } = await import("@backend/db/mysql-queries.server");
      pageId = await mysqlAdminCreatePage(data.title, pageSlug, draft);
    } else {
      const { data: row, error } = await context
        .supabase!.from("pages")
        .insert({ title: data.title, slug: pageSlug, draft: draft as never })
        .select("id")
        .single();
      fail(error);
      pageId = row!.id;
    }
    await audit("PAGE_CREATED", "page", pageId, { title: data.title }, context.userId);
    return { id: pageId };
  });

export const pageSave = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator(
    (d: {
      id: string;
      title: string;
      slug: string;
      seo_title: string;
      seo_description: string;
      draft: Section[];
      publish: boolean;
    }) =>
      z
        .object({
          id,
          title: z.string().trim().min(1).max(120),
          slug,
          seo_title: z.string().trim().max(200),
          seo_description: z.string().trim().max(400),
          draft: z.array(z.unknown()).max(60),
          publish: z.boolean(),
        })
        .parse(d),
  )
  .handler(async ({ context, data }) => {
    await requireStaff(context, CONTENT_ROLES);
    const draft = cleanSections(data.draft);
    if (context.driver === "mysql") {
      const { mysqlAdminGetPageMeta, mysqlAdminUpdatePage } =
        await import("@backend/db/mysql-queries.server");
      const current = await mysqlAdminGetPageMeta(data.id);
      if (!current) throw new Error("Page not found.");
      const isSystem = current["is_system"] === true;
      const nextSlug = isSystem ? String(current["slug"]) : slugify(data.slug);
      if (!isSystem && (!nextSlug || RESERVED.has(nextSlug)))
        throw new Error("That web address is reserved. Please choose another.");
      const row = await mysqlAdminUpdatePage(data.id, {
        title: data.title,
        slug: nextSlug,
        seo_title: data.seo_title,
        seo_description: data.seo_description,
        draft,
        publish: data.publish,
      });
      await audit(
        data.publish ? "PAGE_PUBLISHED" : "PAGE_DRAFT_SAVED",
        "page",
        data.id,
        { title: data.title },
        context.userId,
      );
      return toAdminPage(row);
    }

    const { data: current, error: readError } = await context
      .supabase!.from("pages")
      .select("is_system,slug")
      .eq("id", data.id)
      .single();
    fail(readError);
    const nextSlug = current!.is_system ? current!.slug : slugify(data.slug);
    if (!current!.is_system && (!nextSlug || RESERVED.has(nextSlug)))
      throw new Error("That web address is reserved. Please choose another.");
    const { data: row, error } = await context
      .supabase!.from("pages")
      .update({
        title: data.title,
        slug: nextSlug,
        seo_title: data.seo_title,
        seo_description: data.seo_description,
        draft: draft as never,
        ...(data.publish ? { published: draft as never, is_published: true } : {}),
      })
      .eq("id", data.id)
      .select("*")
      .single();
    fail(error);
    await audit(
      data.publish ? "PAGE_PUBLISHED" : "PAGE_DRAFT_SAVED",
      "page",
      data.id,
      { title: data.title },
      context.userId,
    );
    return toAdminPage(row!);
  });

export const pageSetLive = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((d: { id: string; live: boolean }) =>
    z.object({ id, live: z.boolean() }).parse(d),
  )
  .handler(async ({ context, data }) => {
    await requireStaff(context, CONTENT_ROLES);
    if (context.driver === "mysql") {
      const { mysqlAdminGetPageMeta, mysqlAdminSetPageLive } =
        await import("@backend/db/mysql-queries.server");
      const page = await mysqlAdminGetPageMeta(data.id);
      if (!page) throw new Error("Page not found.");
      if (page["is_system"] === true && !data.live)
        throw new Error("The Home and About pages stay published.");
      const fallback = data.live && !page["published"] ? (page["draft"] ?? []) : undefined;
      await mysqlAdminSetPageLive(data.id, data.live, fallback);
    } else {
      const { data: page } = await context
        .supabase!.from("pages")
        .select("is_system,draft,published")
        .eq("id", data.id)
        .single();
      if (page?.is_system && !data.live)
        throw new Error("The Home and About pages stay published.");
      const { error } = await context
        .supabase!.from("pages")
        .update({
          is_published: data.live,
          ...(data.live && !page?.published ? { published: page?.draft ?? [] } : {}),
        })
        .eq("id", data.id);
      fail(error);
    }
    await audit(
      data.live ? "PAGE_PUBLISHED" : "PAGE_UNPUBLISHED",
      "page",
      data.id,
      {},
      context.userId,
    );
    return { ok: true as const };
  });

export const pageDelete = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((d: { id: string }) => z.object({ id }).parse(d))
  .handler(async ({ context, data }) => {
    await requireStaff(context, CONTENT_ROLES);
    if (context.driver === "mysql") {
      const { mysqlAdminDeleteNonSystemPage } = await import("@backend/db/mysql-queries.server");
      await mysqlAdminDeleteNonSystemPage(data.id);
    } else {
      const { error } = await context
        .supabase!.from("pages")
        .delete()
        .eq("id", data.id)
        .eq("is_system", false);
      fail(error);
    }
    await audit("PAGE_DELETED", "page", data.id, {}, context.userId);
    return { ok: true as const };
  });

export const savedSectionSave = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((d: { name: string; section: Section }) =>
    z.object({ name: z.string().trim().min(1).max(80), section: z.unknown() }).parse(d),
  )
  .handler(async ({ context, data }) => {
    await requireStaff(context, CONTENT_ROLES);
    const [section] = cleanSections([data.section]);
    if (!section) throw new Error("That section can't be saved.");
    if (context.driver === "mysql") {
      const { mysqlAdminInsertSavedSection } = await import("@backend/db/mysql-queries.server");
      const rowId = await mysqlAdminInsertSavedSection(data.name, section);
      return { id: rowId, name: data.name, section };
    }
    const { data: row, error } = await context
      .supabase!.from("saved_sections")
      .insert({ name: data.name, section: section as never })
      .select("id")
      .single();
    fail(error);
    return { id: row!.id, name: data.name, section };
  });

export const savedSectionDelete = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((d: { id: string }) => z.object({ id }).parse(d))
  .handler(async ({ context, data }) => {
    await requireStaff(context, CONTENT_ROLES);
    if (context.driver === "mysql") {
      const { mysqlAdminDeleteById } = await import("@backend/db/mysql-queries.server");
      await mysqlAdminDeleteById("saved_sections", data.id);
    } else {
      const { error } = await context.supabase!.from("saved_sections").delete().eq("id", data.id);
      fail(error);
    }
    return { ok: true as const };
  });

/* ================================= media ================================== */

const MEDIA_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
  "image/gif",
  "video/mp4",
  "video/webm",
];
const mediaPath = z
  .string()
  .max(300)
  .regex(/^[a-z0-9]+(\/[a-zA-Z0-9._-]+)+$/, "Invalid file path");
const mediaUrl = (path: string) => `/api/media/${path}`;

export const mediaList = createServerFn({ method: "GET" })
  .middleware([requireAuth])
  .handler(async ({ context }) => {
    await requireStaff(context, PROJECT_ROLES);
    if (context.driver === "mysql") {
      const { mysqlAdminListMedia } = await import("@backend/db/mysql-queries.server");
      return (await mysqlAdminListMedia()) as unknown as MediaItem[];
    }
    const { data, error } = await context
      .supabase!.from("media")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id")
      .limit(1000);
    fail(error);
    return (data ?? []) as MediaItem[];
  });

/** Called after the file has been uploaded to private storage or local disk. */
export const mediaRegister = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator(
    (d: { id?: string | null; name: string; path: string; mime_type: string; size: number }) =>
      z
        .object({
          id: id.nullish(),
          name: z.string().trim().min(1).max(200),
          path: mediaPath,
          mime_type: z.enum(MEDIA_TYPES as [string, ...string[]]),
          size: z
            .number()
            .int()
            .min(1)
            .max(50 * 1024 * 1024),
        })
        .parse(d),
  )
  .handler(async ({ context, data }) => {
    await requireStaff(context, PROJECT_ROLES);
    const fields = {
      path: data.path,
      url: mediaUrl(data.path),
      mime_type: data.mime_type,
      size: data.size,
    };
    if (context.driver === "mysql") {
      const [{ mysqlAdminInsertMedia, mysqlAdminReplaceMedia }, { deleteLocalMediaFile }] =
        await Promise.all([
          import("@backend/db/mysql-queries.server"),
          import("@backend/lib/media-storage.server"),
        ]);
      if (data.id) {
        const { item, old } = await mysqlAdminReplaceMedia(data.id, fields);
        const oldPath = old?.["path"] ? String(old["path"]) : null;
        if (oldPath && oldPath !== data.path) await deleteLocalMediaFile(oldPath);
        await audit("MEDIA_REPLACED", "media", data.id, { name: data.name }, context.userId);
        return {
          item: item as unknown as MediaItem,
          previousUrl: old?.["url"] ? String(old["url"]) : null,
        };
      }
      const item = await mysqlAdminInsertMedia({ ...fields, name: data.name });
      await audit(
        "MEDIA_UPLOADED",
        "media",
        String(item["id"]),
        { name: data.name },
        context.userId,
      );
      return { item: item as unknown as MediaItem, previousUrl: null };
    }

    if (data.id) {
      const { data: old } = await context
        .supabase!.from("media")
        .select("url,path")
        .eq("id", data.id)
        .single();
      const { data: row, error } = await context
        .supabase!.from("media")
        .update(fields)
        .eq("id", data.id)
        .select("*")
        .single();
      fail(error);
      if (old?.path) await context.supabase!.storage.from("media").remove([old.path]);
      await audit("MEDIA_REPLACED", "media", data.id, { name: data.name }, context.userId);
      return { item: row as MediaItem, previousUrl: old?.url ?? null };
    }
    const { data: row, error } = await context
      .supabase!.from("media")
      .insert({ ...fields, name: data.name })
      .select("*")
      .single();
    fail(error);
    await audit("MEDIA_UPLOADED", "media", row!.id, { name: data.name }, context.userId);
    return { item: row as MediaItem, previousUrl: null };
  });

export const mediaUpdate = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((d: { id: string; name: string; alt: string; folder: string }) =>
    z
      .object({
        id,
        name: z.string().trim().min(1).max(200),
        alt: z.string().trim().max(300),
        folder: z.string().trim().max(60),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    await requireStaff(context, PROJECT_ROLES);
    const { id: mediaId, ...fields } = data;
    if (context.driver === "mysql") {
      const { mysqlAdminUpdateMediaMeta } = await import("@backend/db/mysql-queries.server");
      await mysqlAdminUpdateMediaMeta(mediaId, fields);
    } else {
      const { error } = await context.supabase!.from("media").update(fields).eq("id", mediaId);
      fail(error);
    }
    return { ok: true as const };
  });

export const mediaDelete = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((d: { id: string }) => z.object({ id }).parse(d))
  .handler(async ({ context, data }) => {
    await requireStaff(context, PROJECT_ROLES);
    if (context.driver === "mysql") {
      const [{ mysqlAdminDeleteById, mysqlAdminGetMediaById }, { deleteLocalMediaFile }] =
        await Promise.all([
          import("@backend/db/mysql-queries.server"),
          import("@backend/lib/media-storage.server"),
        ]);
      const row = await mysqlAdminGetMediaById(data.id);
      await mysqlAdminDeleteById("media", data.id);
      if (row?.["path"]) await deleteLocalMediaFile(String(row["path"]));
      await audit(
        "MEDIA_DELETED",
        "media",
        data.id,
        { name: row?.["name"] ? String(row["name"]) : "" },
        context.userId,
      );
      return { ok: true as const };
    }
    const { data: row } = await context
      .supabase!.from("media")
      .select("path,name")
      .eq("id", data.id)
      .single();
    const { error } = await context.supabase!.from("media").delete().eq("id", data.id);
    fail(error);
    if (row?.path) await context.supabase!.storage.from("media").remove([row.path]);
    await audit("MEDIA_DELETED", "media", data.id, { name: row?.name ?? "" }, context.userId);
    return { ok: true as const };
  });

/* ============================= users and roles ============================ */

const roleList = z.array(z.enum(ALL_ROLES as [Role, ...Role[]])).max(5);

export const usersList = createServerFn({ method: "GET" })
  .middleware([requireAuth])
  .handler(async ({ context }) => {
    await requireStaff(context, SUPER_ROLES);
    if (context.driver === "mysql") {
      const { mysqlListUsers } = await import("@backend/db/mysql-queries.server");
      return mysqlListUsers(context.userId);
    }
    const { supabaseAdmin } = await import("@backend/integrations/supabase/client.server");
    const [users, roles] = await Promise.all([
      supabaseAdmin.auth.admin.listUsers({ perPage: 200 }),
      supabaseAdmin.from("user_roles").select("user_id,role"),
    ]);
    if (users.error) throw new Error(users.error.message);
    return users.data.users.map((u) => ({
      id: u.id,
      email: u.email ?? "",
      created_at: u.created_at,
      last_sign_in_at: u.last_sign_in_at ?? null,
      roles: (roles.data ?? []).filter((r) => r.user_id === u.id).map((r) => r.role as Role),
      isYou: u.id === context.userId,
    }));
  });

export const userCreate = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((d: { email: string; password: string; roles: Role[] }) =>
    z
      .object({
        email: z.string().trim().email().max(255),
        password: z.string().min(10).max(72),
        roles: roleList.min(1),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    await requireStaff(context, SUPER_ROLES);
    if (context.driver === "mysql") {
      const [{ hashPassword }, { mysqlCreateUser }] = await Promise.all([
        import("@backend/lib/auth.server"),
        import("@backend/db/mysql-queries.server"),
      ]);
      const pwHash = await hashPassword(data.password);
      const userId = await mysqlCreateUser(data.email, pwHash, data.roles);
      await audit("USER_CREATED", "user", userId, { roles: data.roles }, context.userId);
      return { ok: true as const };
    }
    const { supabaseAdmin } = await import("@backend/integrations/supabase/client.server");
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
    });
    if (error || !created.user) throw new Error(error?.message ?? "Could not create the user");
    const { error: roleError } = await supabaseAdmin
      .from("user_roles")
      .insert(data.roles.map((role) => ({ user_id: created.user.id, role })));
    if (roleError) throw new Error(roleError.message);
    await audit("USER_CREATED", "user", created.user.id, { roles: data.roles }, context.userId);
    return { ok: true as const };
  });

export const userSetRoles = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((d: { userId: string; roles: Role[] }) =>
    z.object({ userId: id, roles: roleList }).parse(d),
  )
  .handler(async ({ context, data }) => {
    await requireStaff(context, SUPER_ROLES);
    if (data.userId === context.userId && !data.roles.includes("super_admin"))
      throw new Error("You can't remove your own Super Admin role.");
    if (context.driver === "mysql") {
      const { mysqlSetUserRoles } = await import("@backend/db/mysql-queries.server");
      await mysqlSetUserRoles(data.userId, data.roles);
    } else {
      const { supabaseAdmin } = await import("@backend/integrations/supabase/client.server");
      const del = await supabaseAdmin.from("user_roles").delete().eq("user_id", data.userId);
      if (del.error) throw new Error(del.error.message);
      if (data.roles.length) {
        const ins = await supabaseAdmin
          .from("user_roles")
          .insert(data.roles.map((role) => ({ user_id: data.userId, role })));
        if (ins.error) throw new Error(ins.error.message);
      }
    }
    await audit("USER_ROLES_CHANGED", "user", data.userId, { roles: data.roles }, context.userId);
    return { ok: true as const };
  });

export const userDelete = createServerFn({ method: "POST" })
  .middleware([requireAuth])
  .inputValidator((d: { userId: string }) => z.object({ userId: id }).parse(d))
  .handler(async ({ context, data }) => {
    await requireStaff(context, SUPER_ROLES);
    if (data.userId === context.userId) throw new Error("You can't remove your own account.");
    if (context.driver === "mysql") {
      const { mysqlDeleteUser } = await import("@backend/db/mysql-queries.server");
      await mysqlDeleteUser(data.userId);
    } else {
      const { supabaseAdmin } = await import("@backend/integrations/supabase/client.server");
      await supabaseAdmin.from("user_roles").delete().eq("user_id", data.userId);
      const { error } = await supabaseAdmin.auth.admin.deleteUser(data.userId);
      if (error) throw new Error(error.message);
    }
    await audit("USER_REMOVED", "user", data.userId, {}, context.userId);
    return { ok: true as const };
  });

/* ================================ dashboard =============================== */

export const dashboardStats = createServerFn({ method: "GET" })
  .middleware([requireAuth])
  .handler(async ({ context }) => {
    const roles = await requireStaff(context, ALL_ROLES);
    const seesLeads = canAccess(roles, LEAD_ROLES);
    if (context.driver === "mysql") {
      const { mysqlDashboardStats } = await import("@backend/db/mysql-queries.server");
      return (await mysqlDashboardStats(seesLeads)) as {
        services: number;
        projects: number;
        posts: number;
        pages: number;
        leads: number | null;
        newLeads: number | null;
        activity: Rec[];
      };
    }
    const db = untyped(context);
    const count = async (table: string, filter?: [string, string | boolean]) => {
      let q = db.from(table).select("*", { count: "exact", head: true });
      if (filter) q = q.eq(filter[0], filter[1]);
      return (await q).count ?? 0;
    };
    const [services, projects, posts, pages, leads, newLeads, activity] = await Promise.all([
      count("services", ["is_published", true]),
      count("projects", ["is_published", true]),
      count("posts", ["is_published", true]),
      count("pages", ["is_published", true]),
      seesLeads ? count("leads") : null,
      seesLeads ? count("leads", ["status", "NEW"]) : null,
      seesLeads
        ? db
            .from("audit_logs")
            .select("id,action,entity_type,metadata,created_at")
            .order("created_at", { ascending: false })
            .limit(8)
            .then((r) => (r.data ?? []) as Rec[])
        : ([] as Rec[]),
    ]);
    return { services, projects, posts, pages, leads, newLeads, activity };
  });
