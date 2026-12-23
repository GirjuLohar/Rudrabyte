import { describe, expect, it } from "vitest";
import { defaultSettings, mergeSettings } from "@backend/shared/cms/defaults";
import { homepageSections } from "@/lib/cms/homepage-images";
import type { Section } from "@backend/shared/cms/blocks";
import { collections, isSafeUrl, sanitizeRecord, slugify } from "@backend/shared/cms/schema";
import { themeCss, themeProblems } from "@backend/shared/cms/theme";
import { leadStatusLabels } from "@backend/shared/lead-schema";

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
