import monogram from "@/assets/rudrabyte-monogram.png.asset.json";
import brandHero from "@/assets/rudrabyte-brand-hero.png.asset.json";
import { site } from "@backend/shared/site";

/**
 * Built-in settings. The database copy (editable in the admin) is merged over
 * these, so the site still renders correctly if a group has never been saved.
 */
export const defaultSettings = {
  brand: {
    companyName: site.name,
    tagline: site.tagline,
    description:
      "Rudrabyte is a remote-first digital agency and technology partner for websites, web applications, HR support, marketing, video and design.",
    logo: monogram.url,
    logoDark: monogram.url,
    favicon: "/favicon.png",
    homeImage: brandHero.url,
    homeImageAlt: "Rudrabyte gold monogram brand banner",
    whyUs: [
      {
        title: "Business-focused",
        text: "We start from what your business needs to achieve, then choose the right solution.",
      },
      {
        title: "Creative and technical under one roof",
        text: "Design, development, video and marketing work together instead of in separate silos.",
      },
      {
        title: "Clear communication",
        text: "Scope, timeline and deliverables are agreed in writing, with regular updates along the way.",
      },
      {
        title: "Built to grow",
        text: "Work is structured so the next feature or campaign is an extension, not a rebuild.",
      },
    ],
    email: site.email,
    phone: site.phone,
    address: "",
    linkedin: site.linkedin,
    instagram: site.instagram,
  },
  navigation: {
    items: [
      { label: "Home", href: "/", visible: true },
      { label: "About", href: "/about", visible: true },
      { label: "Services", href: "/services", visible: true },
      { label: "Projects", href: "/projects", visible: true },
      { label: "Blog", href: "/blog", visible: true },
      { label: "Contact", href: "/contact", visible: true },
    ],
    ctaLabel: "Get a Quote",
    ctaHref: "/quote",
    sticky: true,
  },
  footer: {
    description:
      "A remote-first digital agency and technology partner. We design, build and grow the digital side of your business.",
    companyLinks: [
      { label: "About", href: "/about", visible: true },
      { label: "Services", href: "/services", visible: true },
      { label: "Projects", href: "/projects", visible: true },
      { label: "Case studies", href: "/case-studies", visible: true },
      { label: "Blog", href: "/blog", visible: true },
      { label: "FAQs", href: "/faqs", visible: true },
      { label: "Contact", href: "/contact", visible: true },
    ],
    legalLinks: [
      { label: "Privacy", href: "/privacy", visible: true },
      { label: "Terms", href: "/terms", visible: true },
    ],
    ctaTitle: "Have a project in mind?",
    ctaText: "Tell us what you need and we'll reply with an honest view on scope and approach.",
    ctaLabel: "Get a Quote",
    ctaHref: "/quote",
    copyright: "Rudrabyte. All rights reserved.",
  },
  theme: {
    background: "#ffffff",
    surface: "#f8f4ea",
    text: "#1a1a1a",
    primary: "#111111",
    accent: "#c9a227",
    headingFont: "Space Grotesk",
    bodyFont: "Inter",
    radius: "Subtle",
    buttonStyle: "Soft",
    spacing: "Comfortable",
    header: "Light",
    footer: "Dark",
  },
  seo: {
    title: "Rudrabyte — Websites, Web Apps, HR, Marketing, Video & Design",
    description:
      "Rudrabyte is a remote-first digital agency: website development, full-stack web applications, HR services, digital marketing, video editing and graphic design.",
    ogImage: "/og-image.jpg",
  },
  crm: {
    assignees: [] as string[],
    followUpDays: 3,
  },
};

export type SiteSettings = typeof defaultSettings;
export type PublicSettings = Omit<SiteSettings, "crm">;

export function mergeSettings(rows: { key: string; value: unknown }[]): SiteSettings {
  const out = structuredClone(defaultSettings) as SiteSettings;
  for (const row of rows) {
    if (row.key in out && row.value && typeof row.value === "object") {
      const key = row.key as keyof SiteSettings;
      const cleaned = Object.fromEntries(
        Object.entries(row.value as Record<string, unknown>).filter(
          ([, v]) => v !== null && v !== undefined,
        ),
      );
      // Removing the homepage override must restore the page builder image.
      if (key === "brand" && (row.value as Record<string, unknown>)["homeImage"] === null)
        cleaned["homeImage"] = "";
      (out[key] as Record<string, unknown>) = { ...out[key], ...cleaned };
    }
  }
  return out;
}
