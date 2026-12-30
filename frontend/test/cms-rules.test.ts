import { describe, expect, it, vi } from "vitest";
import { defaultSettings, mergeSettings } from "@backend/shared/cms/defaults";
import { homepageSections } from "@/lib/cms/homepage-images";
import type { Section } from "@backend/shared/cms/blocks";
import { collections, isSafeUrl, sanitizeRecord, slugify } from "@backend/shared/cms/schema";
import { themeCss, themeProblems } from "@backend/shared/cms/theme";
import { leadStatusLabels } from "@backend/shared/lead-schema";
import { loadPage, loadSite, publicDb } from "@backend/lib/cms/public.server";
import { buildContentSecurityPolicy } from "@backend/lib/security-headers";

describe("admin brand images", () => {
  const hero: Section = {
    id: "hero",
    type: "hero",
    bg: "white",
    spacing: "normal",
    align: "left",
    hidden: false,
    props: { image: "/page.png" },
  };
  it("uses the saved homepage image only on the first hero, without changing the saved page", () => {
    const sections = [hero, { ...hero, id: "second" }];
    const result = homepageSections(sections, {
      homeImage: "/brand.png",
      homeImageAlt: "Brand image",
    });
    expect(result[0]?.props["image"]).toBe("/brand.png");
    expect(result[0]?.props["imageAlt"]).toBe("Brand image");
    expect(result[1]?.props["image"]).toBe("/page.png");
    expect(hero.props["image"]).toBe("/page.png");
  });
  it("restores the page-builder image when the admin removes the homepage override", () => {
    const settings = mergeSettings([{ key: "brand", value: { homeImage: null } }]);
    expect(homepageSections([hero], settings.brand)[0]?.props["image"]).toBe("/page.png");
  });
  it("keeps saved favicon and logo replacements across settings loads", () => {
    const settings = mergeSettings([
      { key: "brand", value: { favicon: "/icon.png", logo: "/new-logo.png" } },
    ]);
    expect(settings.brand.favicon).toBe("/icon.png");
    expect(settings.brand.logo).toBe("/new-logo.png");
  });
});

describe("CRM stages", () => {
  it("names the CRM stages New, Contacted, Qualified, Proposal Sent, Converted, Closed", () => {
    expect(Object.values(leadStatusLabels)).toEqual([
      "New",
      "Contacted",
      "Qualified",
      "Proposal Sent",
      "Converted",
      "Closed",
    ]);
  });
});

describe("theme safety", () => {
  const theme = defaultSettings.theme;
  it("accepts the default Rudrabyte theme and leaves the stylesheet untouched", () => {
    expect(themeProblems(theme)).toEqual([]);
    expect(themeCss(theme)).toBe("");
  });
  it("refuses a dark background, which would hide the logo", () => {
    expect(themeProblems({ ...theme, background: "#111111" }).length).toBeGreaterThan(0);
  });
  it("refuses text that is unreadable on the background", () => {
    expect(themeProblems({ ...theme, text: "#eeeeee" }).length).toBeGreaterThan(0);
  });
});

describe("content saved from the admin", () => {
  const services = collections.find((c) => c.key === "services")!;
  it("drops unknown fields and unsafe links", () => {
    const out = sanitizeRecord(services.fields, {
      title: "  Web  ",
      cta_href: "javascript:alert(1)",
      hero_image: "http://insecure.example/x.png",
      is_admin: true,
    });
    expect(out).toEqual({ title: "Web", cta_href: null, hero_image: null });
  });
  it("only allows same-site, https, mailto and tel links", () => {
    expect(isSafeUrl("/quote")).toBe(true);
    expect(isSafeUrl("https://example.com")).toBe(true);
    expect(isSafeUrl("//evil.example")).toBe(false);
    expect(isSafeUrl("javascript:alert(1)")).toBe(false);
  });
  it("makes clean web addresses", () => {
    expect(slugify("  AI & Chatbots — 2026! ")).toBe("ai-chatbots-2026");
  });
});

describe("default brand assets", () => {
  it("uses local public assets instead of Lovable-only /__l5e/ paths", () => {
    expect(defaultSettings.brand.logo).toBe("/rudrabyte-mark.png");
    expect(defaultSettings.brand.logoDark).toBe("/rudrabyte-mark.png");
    expect(defaultSettings.brand.favicon).toBe("/favicon.png");
    expect(defaultSettings.brand.homeImage).toBe("/og-image.jpg");
    expect(defaultSettings.brand.logo.includes("/__l5e/")).toBe(false);
    expect(defaultSettings.brand.homeImage.includes("/__l5e/")).toBe(false);
  });
});

describe("public CMS error handling and env fallback", () => {
  it("falls back to default settings in loadSite when database configuration is missing", async () => {
    const origUrl = process.env["SUPABASE_URL"];
    const origKey = process.env["SUPABASE_PUBLISHABLE_KEY"];
    const origViteUrl = process.env["VITE_SUPABASE_URL"];
    const origViteKey = process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      delete process.env["SUPABASE_URL"];
      delete process.env["SUPABASE_PUBLISHABLE_KEY"];
      delete process.env["VITE_SUPABASE_URL"];
      delete process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];

      const site = await loadSite();
      expect(site.services).toEqual([]);
      expect(site.settings.brand.companyName).toBe(defaultSettings.brand.companyName);
      expect(site.settings.brand.logo).toBe("/rudrabyte-mark.png");
    } finally {
      errSpy.mockRestore();
      if (origUrl !== undefined) process.env["SUPABASE_URL"] = origUrl;
      if (origKey !== undefined) process.env["SUPABASE_PUBLISHABLE_KEY"] = origKey;
      if (origViteUrl !== undefined) process.env["VITE_SUPABASE_URL"] = origViteUrl;
      if (origViteKey !== undefined) process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] = origViteKey;
    }
  });

  it("throws a clear error from publicDb when Supabase env vars are missing", () => {
    const origUrl = process.env["SUPABASE_URL"];
    const origKey = process.env["SUPABASE_PUBLISHABLE_KEY"];
    const origViteUrl = process.env["VITE_SUPABASE_URL"];
    const origViteKey = process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
    try {
      delete process.env["SUPABASE_URL"];
      delete process.env["SUPABASE_PUBLISHABLE_KEY"];
      delete process.env["VITE_SUPABASE_URL"];
      delete process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
      expect(() => publicDb()).toThrow(/Missing public database configuration/);
    } finally {
      if (origUrl !== undefined) process.env["SUPABASE_URL"] = origUrl;
      if (origKey !== undefined) process.env["SUPABASE_PUBLISHABLE_KEY"] = origKey;
      if (origViteUrl !== undefined) process.env["VITE_SUPABASE_URL"] = origViteUrl;
      if (origViteKey !== undefined) process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] = origViteKey;
    }
  });

  it("throws from loadPage when Supabase returns a query error instead of faking a 404", async () => {
    const origUrl = process.env["SUPABASE_URL"];
    const origKey = process.env["SUPABASE_PUBLISHABLE_KEY"];
    const origFetch = globalThis.fetch;
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      process.env["SUPABASE_URL"] = "https://example.supabase.co";
      process.env["SUPABASE_PUBLISHABLE_KEY"] = "sb_publishable_test";
      globalThis.fetch = vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: "db down" }), {
          status: 500,
          headers: { "content-type": "application/json" },
        }),
      );
      await expect(loadPage("about")).rejects.toThrow("Unable to load page content right now.");
    } finally {
      globalThis.fetch = origFetch;
      errSpy.mockRestore();
      if (origUrl !== undefined) process.env["SUPABASE_URL"] = origUrl;
      else delete process.env["SUPABASE_URL"];
      if (origKey !== undefined) process.env["SUPABASE_PUBLISHABLE_KEY"] = origKey;
      else delete process.env["SUPABASE_PUBLISHABLE_KEY"];
    }
  });

  it("derives the Supabase CSP origin dynamically from process.env", () => {
    const origUrl = process.env["SUPABASE_URL"];
    try {
      process.env["SUPABASE_URL"] = "https://custom-proj.supabase.co";
      const csp = buildContentSecurityPolicy(false);
      expect(csp).toContain("https://custom-proj.supabase.co");
      expect(csp).toContain("wss://custom-proj.supabase.co");
    } finally {
      if (origUrl !== undefined) process.env["SUPABASE_URL"] = origUrl;
      else delete process.env["SUPABASE_URL"];
    }
  });
});
