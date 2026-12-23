import { site } from "@backend/shared/site";

/** Path of the branded social preview image (replaceable at any time). */
export const OG_IMAGE_PATH = "/og-image.jpg";

/**
 * Configured production site URL. Read from configuration only (never
 * window.location) so server and client render identical metadata.
 */
const siteUrl = ((import.meta.env["VITE_SITE_URL"] as string | undefined) ?? "").replace(/\/$/, "");

/**
 * Builds a URL for metadata.
 * When VITE_SITE_URL is configured we emit absolute URLs; otherwise we emit
 * a relative path, which crawlers resolve against the serving host.
 * Paths never carry a trailing slash (except the homepage).
 */
export function pageUrl(path: string) {
  const clean = path === "/" ? "/" : `/${path.replace(/^\/+|\/+$/g, "")}`;
  return siteUrl ? `${siteUrl}${clean === "/" ? "/" : clean}` : clean;
}

export function absoluteImage(path = OG_IMAGE_PATH) {
  return siteUrl ? `${siteUrl}${path}` : null;
}

type SeoInput = {
  title: string;
  description: string;
  path: string;
  /** Open Graph type — "website" by default. */
  type?: string;
  /** Overrides for the social card, if a page has its own text. */
  socialTitle?: string;
  socialDescription?: string;
  /** A page's own image (site path or https address); the branded card is the fallback. */
  image?: string | null | undefined;
  noindex?: boolean;
};

/**
 * Returns the `head()` payload for a public, indexable page:
 * unique title + description, canonical, Open Graph and Twitter metadata.
 */
export function seo({
  title,
  description,
  path,
  type = "website",
  socialTitle,
  socialDescription,
  image: ownImage,
  noindex = false,
}: SeoInput) {
  const url = pageUrl(path);
  const image = ownImage?.startsWith("https://")
    ? ownImage
    : ownImage?.startsWith("/")
      ? pageUrl(ownImage)
      : null;
  const ogTitle = socialTitle ?? title;
  const ogDescription = socialDescription ?? description;

  const meta: Array<Record<string, string>> = [
    { title },
    { name: "description", content: description },
    { name: "robots", content: noindex ? "noindex, follow" : "index, follow" },
    { property: "og:site_name", content: site.name },
    { property: "og:title", content: ogTitle },
    { property: "og:description", content: ogDescription },
    { property: "og:url", content: url },
    { property: "og:type", content: type },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: ogTitle },
    { name: "twitter:description", content: ogDescription },
  ];

  if (image) {
    meta.push({ property: "og:image", content: image }, { name: "twitter:image", content: image });
    if (!ownImage)
      meta.push(
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "600" },
        { property: "og:image:alt", content: site.name },
      );
  }

  return {
    meta,
    links: [{ rel: "canonical", href: url }],
  };
}

/** Metadata for private pages that must never be indexed. */
export function noIndexSeo(title: string, description: string) {
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "noindex, nofollow" },
    ],
  };
}

/** Organization schema — genuine, verifiable details only. */
export const organizationJsonLd = {
  "@type": "Organization",
  "@id": `${pageUrl("/")}#organization`,
  name: site.name,
  url: pageUrl("/"),
  description: site.description,
  email: site.email,
  telephone: site.phone,
  sameAs: [site.linkedin, site.instagram],
  contactPoint: [
    {
      "@type": "ContactPoint",
      contactType: "sales",
      email: site.email,
      telephone: site.phone,
      availableLanguage: ["English", "Hindi"],
    },
  ],
};

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: pageUrl(item.path),
    })),
  };
}
