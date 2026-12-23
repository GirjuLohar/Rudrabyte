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

/**
 * Visitor-level database client. It can only read what the access rules mark
 * as published, so nothing here can leak drafts, enquiries or private settings.
 */
export function publicDb(): SupabaseClient {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient(process.env["SUPABASE_URL"]!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`)
          h.delete("Authorization");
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
    minutes: readingMinutes(content ?? p.excerpt),
  }));
}

export async function loadSite(db = publicDb()) {
  try {
    const [settings, services] = await Promise.all([
      db.from("site_settings").select("key,value").eq("is_public", true),
      db
        .from("services")
        .select("slug,title,is_primary")
        .eq("is_published", true)
        .order("sort_order"),
    ]);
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
  db = publicDb(),
  all = false,
): Promise<BlockData> {
  const need = neededData(sections);
  const want = (k: keyof typeof need) => all || need[k];
  const list = async (on: boolean, table: string, order = "sort_order") =>
    on ? ((await db.from(table).select("*").eq("is_published", true).order(order)).data ?? []) : [];
  const [services, projects, testimonials, faqs, team, logos, pricing, posts] = await Promise.all([
    list(want("services"), "services"),
    list(want("projects"), "projects"),
    list(want("testimonials"), "testimonials"),
    list(want("faqs"), "faqs"),
    list(want("team"), "team_members"),
    list(want("logos"), "client_logos"),
    list(want("pricing"), "pricing_plans"),
    want("posts")
      ? db
          .from("posts")
          .select(`${POST_COLS},content`)
          .eq("is_published", true)
          .lte("published_at", new Date().toISOString())
          .order("published_at", { ascending: false })
          .limit(6)
          .then((r) => r.data ?? [])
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
  const db = publicDb();
  const { data } = await db
    .from("pages")
    .select("id,slug,title,published,seo_title,seo_description")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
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
  const db = publicDb();
  const now = new Date().toISOString();
  const [services, projects, posts, pages] = await Promise.all([
    db.from("services").select("slug,updated_at").eq("is_published", true),
    db.from("projects").select("slug,updated_at").eq("is_published", true),
    db.from("posts").select("slug,updated_at").eq("is_published", true).lte("published_at", now),
    db.from("pages").select("slug,updated_at").eq("is_published", true),
  ]);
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
