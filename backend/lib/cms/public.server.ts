import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { neededData, type Section } from "@backend/shared/cms/blocks";
import { defaultSettings, mergeSettings, type PublicSettings } from "@backend/shared/cms/defaults";
import {
  emptyBlockData,
  readingMinutes,
  type BlockData,
  type PageRecord,
  type Post,
  type PostSummary,
  type Project,
  type Service,
  type ServiceLink,
} from "@backend/shared/cms/types";

function readPublicEnv(serverKey: string, viteKey: string): string {
  const fromProcess = process.env[serverKey]?.trim() || process.env[viteKey]?.trim();
  if (fromProcess) return fromProcess;
  const viteEnv = import.meta.env as Record<string, string | undefined>;
  return viteEnv[viteKey]?.trim() || "";
}

/**
 * Visitor-level database client for Supabase mode. It can only read what the
 * access rules mark as published, so nothing here can leak drafts, enquiries
 * or private settings.
 */
export function publicDb(): SupabaseClient {
  const url = readPublicEnv("SUPABASE_URL", "VITE_SUPABASE_URL");
  const key = readPublicEnv("SUPABASE_PUBLISHABLE_KEY", "VITE_SUPABASE_PUBLISHABLE_KEY");

  if (!url || !key) {
    const missing = [
      ...(!url ? ["SUPABASE_URL"] : []),
      ...(!key ? ["SUPABASE_PUBLISHABLE_KEY"] : []),
    ];
    throw new Error(
      `Missing public database configuration: ${missing.join(", ")}. Set them in the server environment or .env file.`,
    );
  }

  return createClient(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(
          typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
        );
        if (init?.headers) {
          new Headers(init.headers).forEach((value, name) => h.set(name, value));
        }
        if (
          (key.startsWith("sb_publishable_") || key.startsWith("sb_")) &&
          h.get("Authorization") === `Bearer ${key}`
        ) {
          h.delete("Authorization");
        }
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

const POST_COLS =
  "id,slug,title,category,tags,excerpt,author,cover_image,is_featured,is_published,published_at,seo_title,seo_description,created_at,updated_at";

export function summarise(rows: unknown[] | null): PostSummary[] {
  return ((rows ?? []) as (Post & { content?: string })[]).map(({ content, ...p }) => ({
    ...p,
    tags: Array.isArray(p.tags) ? p.tags : [],
    minutes: readingMinutes(content ?? p.excerpt ?? ""),
  }));
}

export async function loadSite(db?: SupabaseClient) {
  try {
    const { resolveDbDriver } = await import("@backend/db/config.server");
    if (!db && resolveDbDriver() === "mysql") {
      const { mysqlGetPublishedServiceLinks, mysqlLoadPublicSettings } =
        await import("@backend/db/mysql-queries.server");
      const [settings, services] = await Promise.all([
        mysqlLoadPublicSettings().catch((err) => {
          console.error("loadSite site_settings (mysql) failed:", err);
          return [];
        }),
        mysqlGetPublishedServiceLinks().catch((err) => {
          console.error("loadSite services (mysql) failed:", err);
          return [];
        }),
      ]);
      const { crm: _crm, ...pub } = mergeSettings(settings);
      return { settings: pub as PublicSettings, services: services as ServiceLink[] };
    }

    const client = db ?? publicDb();
    const [settings, services] = await Promise.all([
      client.from("site_settings").select("key,value").eq("is_public", true),
      client
        .from("services")
        .select("slug,title,is_primary")
        .eq("is_published", true)
        .order("sort_order"),
    ]);
    if (settings.error) console.error("loadSite site_settings failed:", settings.error.message);
    if (services.error) console.error("loadSite services failed:", services.error.message);
    const { crm: _crm, ...pub } = mergeSettings((settings.data ?? []) as never);
    return { settings: pub as PublicSettings, services: (services.data ?? []) as ServiceLink[] };
  } catch (e) {
    console.error("loadSite failed", e);
    const { crm: _crm, ...pub } = defaultSettings;
    return { settings: pub as PublicSettings, services: [] as ServiceLink[] };
  }
}

/** Loads only the collections the given sections actually show. */
export async function loadBlockData(
  sections: readonly Section[],
  db?: SupabaseClient,
  all = false,
): Promise<BlockData> {
  const need = neededData(sections);
  const want = (k: keyof typeof need) => all || need[k];
  const { resolveDbDriver } = await import("@backend/db/config.server");

  if (!db && resolveDbDriver() === "mysql") {
    const { mysqlListPublished, mysqlListRecentPublishedPosts } =
      await import("@backend/db/mysql-queries.server");
    const safeList = async (on: boolean, table: string) => {
      if (!on) return [];
      try {
        return await mysqlListPublished(table, "sort_order");
      } catch (err) {
        console.error(`loadBlockData ${table} (mysql) failed:`, err);
        return [];
      }
    };
    const [services, projects, testimonials, faqs, team, logos, pricing, posts] = await Promise.all(
      [
        safeList(want("services"), "services"),
        safeList(want("projects"), "projects"),
        safeList(want("testimonials"), "testimonials"),
        safeList(want("faqs"), "faqs"),
        safeList(want("team"), "team_members"),
        safeList(want("logos"), "client_logos"),
        safeList(want("pricing"), "pricing_plans"),
        want("posts")
          ? mysqlListRecentPublishedPosts(6).catch((err) => {
              console.error("loadBlockData posts (mysql) failed:", err);
              return [];
            })
          : Promise.resolve([]),
      ],
    );
    return {
      ...emptyBlockData,
      services: services as unknown as Service[],
      projects: projects as unknown as Project[],
      testimonials: testimonials as never,
      faqs: faqs as never,
      team: team as never,
      logos: logos as never,
      pricing: pricing as never,
      posts: summarise(posts),
    };
  }

  const client = db ?? publicDb();
  const list = async (on: boolean, table: string, order = "sort_order") => {
    if (!on) return [];
    const { data, error } = await client
      .from(table)
      .select("*")
      .eq("is_published", true)
      .order(order);
    if (error) {
      console.error(`loadBlockData ${table} failed:`, error.message);
      return [];
    }
    return data ?? [];
  };
  const [services, projects, testimonials, faqs, team, logos, pricing, posts] = await Promise.all([
    list(want("services"), "services"),
    list(want("projects"), "projects"),
    list(want("testimonials"), "testimonials"),
    list(want("faqs"), "faqs"),
    list(want("team"), "team_members"),
    list(want("logos"), "client_logos"),
    list(want("pricing"), "pricing_plans"),
    want("posts")
      ? client
          .from("posts")
          .select(`${POST_COLS},content`)
          .eq("is_published", true)
          .lte("published_at", new Date().toISOString())
          .order("published_at", { ascending: false })
          .limit(6)
          .then((r) => {
            if (r.error) console.error("loadBlockData posts failed:", r.error.message);
            return r.data ?? [];
          })
      : [],
  ]);
  return {
    ...emptyBlockData,
    services: services as Service[],
    projects: projects as Project[],
    testimonials: testimonials as never,
    faqs: faqs as never,
    team: team as never,
    logos: logos as never,
    pricing: pricing as never,
    posts: summarise(posts),
  };
}

export async function loadPage(slug: string) {
  const { resolveDbDriver } = await import("@backend/db/config.server");
  if (resolveDbDriver() === "mysql") {
    const { mysqlGetPublishedPage } = await import("@backend/db/mysql-queries.server");
    let row;
    try {
      row = await mysqlGetPublishedPage(slug);
    } catch (error) {
      console.error(`loadPage(${slug}) (mysql) failed:`, error);
      throw new Error("Unable to load page content right now.");
    }
    if (!row) return null;
    const page: PageRecord = {
      id: row.id,
      slug: row.slug,
      title: row.title,
      sections: row.published,
      seo_title: row.seo_title,
      seo_description: row.seo_description,
    };
    return { page, data: await loadBlockData(row.published) };
  }

  const db = publicDb();
  const { data, error } = await db
    .from("pages")
    .select("id,slug,title,published,seo_title,seo_description")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (error) {
    console.error(`loadPage(${slug}) failed:`, error.message);
    throw new Error("Unable to load page content right now.");
  }
  if (!data || !Array.isArray(data["published"])) return null;
  const sections = data["published"] as Section[];
  const page: PageRecord = {
    id: data["id"],
    slug: data["slug"],
    title: data["title"],
    sections,
    seo_title: data["seo_title"],
    seo_description: data["seo_description"],
  };
  return { page, data: await loadBlockData(sections, db) };
}

/** Every public, indexable address — used by the sitemap. */
export async function loadSitemapPaths() {
  const { resolveDbDriver } = await import("@backend/db/config.server");
  if (resolveDbDriver() === "mysql") {
    const { mysqlLoadSitemapRows } = await import("@backend/db/mysql-queries.server");
    return mysqlLoadSitemapRows();
  }

  const db = publicDb();
  const now = new Date().toISOString();
  const [services, projects, posts, pages] = await Promise.all([
    db.from("services").select("slug,updated_at").eq("is_published", true),
    db.from("projects").select("slug,updated_at").eq("is_published", true),
    db.from("posts").select("slug,updated_at").eq("is_published", true).lte("published_at", now),
    db.from("pages").select("slug,updated_at").eq("is_published", true),
  ]);
  for (const [name, res] of [
    ["services", services],
    ["projects", projects],
    ["posts", posts],
    ["pages", pages],
  ] as const) {
    if (res.error) console.error(`loadSitemapPaths(${name}) failed:`, res.error.message);
  }
  const map = (rows: unknown, prefix: string) =>
    ((rows ?? []) as { slug: string; updated_at: string }[]).map((r) => ({
      path: `${prefix}${r.slug}`,
      lastmod: r.updated_at,
    }));
  return [
    ...map(services.data, "/services/"),
    ...map(projects.data, "/projects/"),
    ...map(posts.data, "/blog/"),
    ...map(pages.data, "/").filter((p) => !["/home", "/about"].includes(p.path)),
  ];
}

export { POST_COLS };
