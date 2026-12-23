/**
 * Client-safe description of everything the CMS can edit: roles, field types,
 * collections (tables) and settings groups. The admin forms and the server-side
 * validation are both generated from these definitions, so adding a field here
 * is the only change needed to make it editable and persisted.
 */

export type Role = "super_admin" | "admin" | "content_editor" | "project_manager" | "lead_manager";

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  content_editor: "Content Manager",
  project_manager: "Editor (projects & media)",
  lead_manager: "CRM Manager",
};

export const ALL_ROLES = Object.keys(ROLE_LABELS) as Role[];
export const SUPER_ROLES: Role[] = ["super_admin"];
export const ADMIN_ROLES: Role[] = ["super_admin", "admin"];
export const CONTENT_ROLES: Role[] = ["super_admin", "admin", "content_editor"];
export const PROJECT_ROLES: Role[] = [...CONTENT_ROLES, "project_manager"];
export const LEAD_ROLES: Role[] = ["super_admin", "admin", "lead_manager"];

/** True when the user holds at least one of the roles an area allows. */
export function canAccess(userRoles: readonly string[], allowed: readonly Role[]) {
  return userRoles.some((r) => (allowed as readonly string[]).includes(r));
}

export type FieldType =
  | "text"
  | "textarea"
  | "markdown"
  | "image"
  | "video"
  | "bool"
  | "number"
  | "select"
  | "list"
  | "items"
  | "images"
  | "datetime"
  | "color";

export type Field = {
  name: string;
  label: string;
  type: FieldType;
  help?: string;
  options?: readonly string[];
  itemFields?: readonly Field[];
  required?: boolean;
};

const f = (
  name: string,
  label: string,
  type: FieldType = "text",
  extra: Partial<Field> = {},
): Field => ({ name, label, type, ...extra });

const seoFields: Field[] = [
  f("seo_title", "SEO title", "text", { help: "Shown in search results and browser tabs." }),
  f("seo_description", "SEO description", "textarea", { help: "Around 150 characters." }),
];

const published = f("is_published", "Published", "bool");
const order = f("sort_order", "Display order", "number", { help: "Lower numbers appear first." });

export type Collection = {
  key: string;
  table: string;
  label: string;
  singular: string;
  roles: readonly Role[];
  titleField: string;
  orderBy: "sort_order" | "created_at";
  listFields: readonly string[];
  fields: readonly Field[];
  publicPath?: string;
  description: string;
  /** Only rows matching these values are listed; new rows start with them. */
  preset?: Readonly<Record<string, boolean>>;
};

const steps: Field[] = [f("title", "Title", "text"), f("text", "Description", "textarea")];
const qa: Field[] = [f("q", "Question", "text"), f("a", "Answer", "textarea")];

export const collections: readonly Collection[] = [
  {
    key: "services",
    table: "services",
    label: "Services",
    singular: "service",
    roles: CONTENT_ROLES,
    titleField: "title",
    orderBy: "sort_order",
    listFields: ["category", "is_primary", "is_published"],
    publicPath: "/services/",
    description: "The full service catalogue. Primary services lead the homepage.",
    fields: [
      f("title", "Title", "text", { required: true }),
      f("slug", "Web address (slug)", "text", { required: true, help: "e.g. website-development" }),
      f("category", "Category", "text"),
      f("short_description", "Short description", "textarea"),
      f("description", "Full description", "markdown"),
      f("hero_image", "Main image", "image"),
      f("gallery", "Gallery", "images"),
      f("problems", "Business challenges we solve", "list"),
      f("features", "What's included", "list"),
      f("benefits", "Benefits", "list"),
      f("process", "Process steps", "items", { itemFields: steps }),
      f("faqs", "FAQs", "items", { itemFields: qa }),
      f("cta_text", "Button text", "text"),
      f("cta_href", "Button link", "text"),
      f("is_primary", "Primary service", "bool", { help: "Off = additional service." }),
      f("is_featured", "Featured", "bool"),
      f("show_on_home", "Show on homepage", "bool"),
      published,
      order,
      ...seoFields,
    ],
  },
  {
    key: "projects",
    table: "projects",
    label: "Projects",
    singular: "project",
    roles: PROJECT_ROLES,
    titleField: "title",
    orderBy: "sort_order",
    listFields: ["category", "is_featured", "is_published"],
    publicPath: "/projects/",
    description: "Portfolio projects and case studies. Only add genuine work.",
    fields: [
      f("title", "Title", "text", { required: true }),
      f("slug", "Web address (slug)", "text", { required: true }),
      f("category", "Category", "select", {
        options: [
          "Website",
          "Web application",
          "Marketing campaign",
          "Video editing",
          "Graphic design",
          "HR & recruitment",
          "Other",
        ],
      }),
      f("client_name", "Client name", "text", { help: "Only if you have permission to show it." }),
      f("industry", "Industry", "text"),
      f("overview", "Overview", "textarea"),
      f("objectives", "Objectives", "markdown"),
      f("challenge", "Challenge", "markdown"),
      f("strategy", "Strategy & process", "markdown"),
      f("solution", "Solution", "markdown"),
      f("outcome", "Outcome", "markdown", { help: "Only real, verifiable outcomes." }),
      f("services", "Services provided", "list"),
      f("technologies", "Technologies used", "list"),
      f("main_image", "Main image", "image"),
      f("gallery", "Gallery", "images"),
      f("video_url", "Video preview", "video"),
      f("external_url", "Live project link", "text"),
      f("is_featured", "Featured on homepage", "bool"),
      f("is_case_study", "Show as a case study", "bool"),
      f("is_demo", "Demo content (shows a 'Demo' label)", "bool"),
      published,
      order,
      ...seoFields,
    ],
  },
  {
    key: "case-studies",
    table: "projects",
    label: "Case studies",
    singular: "case study",
    roles: PROJECT_ROLES,
    titleField: "title",
    orderBy: "sort_order",
    listFields: ["category", "is_featured", "is_published"],
    publicPath: "/projects/",
    description:
      "Projects told in depth: problem, objectives, strategy, solution and verified outcomes.",
    preset: { is_case_study: true },
    fields: [
      f("title", "Title", "text", { required: true }),
      f("slug", "Web address (slug)", "text", { required: true }),
      f("category", "Category", "select", {
        options: [
          "Website",
          "Web application",
          "Marketing campaign",
          "Video editing",
          "Graphic design",
          "HR & recruitment",
          "Other",
        ],
      }),
      f("client_name", "Client name", "text", { help: "Only if you have permission to show it." }),
      f("industry", "Industry", "text"),
      f("overview", "Overview", "textarea"),
      f("objectives", "Objectives", "markdown"),
      f("challenge", "Challenge", "markdown"),
      f("strategy", "Strategy & process", "markdown"),
      f("solution", "Solution", "markdown"),
      f("outcome", "Outcome", "markdown", { help: "Only real, verifiable outcomes." }),
      f("services", "Services provided", "list"),
      f("technologies", "Technologies used", "list"),
      f("main_image", "Main image", "image"),
      f("gallery", "Gallery", "images"),
      f("video_url", "Video preview", "video"),
      f("external_url", "Live project link", "text"),
      f("is_featured", "Featured on homepage", "bool"),
      f("is_case_study", "Show as a case study", "bool"),
      f("is_demo", "Demo content (shows a 'Demo' label)", "bool"),
      published,
      order,
      ...seoFields,
    ],
  },
  {
    key: "posts",
    table: "posts",
    label: "Blog posts",
    singular: "post",
    roles: CONTENT_ROLES,
    titleField: "title",
    orderBy: "created_at",
    listFields: ["category", "is_featured", "is_published"],
    publicPath: "/blog/",
    description: "Articles. A published post with a future date goes live on that date.",
    fields: [
      f("title", "Title", "text", { required: true }),
      f("slug", "Web address (slug)", "text", { required: true }),
      f("category", "Category", "text"),
      f("tags", "Tags", "list"),
      f("excerpt", "Short description", "textarea"),
      f("author", "Author", "text"),
      f("content", "Article", "markdown"),
      f("cover_image", "Cover image", "image"),
      f("is_featured", "Featured", "bool"),
      published,
      f("published_at", "Publish date", "datetime", {
        help: "Leave empty to use the moment you publish. A future date schedules the post.",
      }),
      ...seoFields,
    ],
  },
  {
    key: "testimonials",
    table: "testimonials",
    label: "Testimonials",
    singular: "testimonial",
    roles: CONTENT_ROLES,
    titleField: "name",
    orderBy: "sort_order",
    listFields: ["company", "is_published"],
    description: "Genuine client feedback only. Unpublished items stay hidden.",
    fields: [
      f("name", "Name", "text", { required: true }),
      f("role", "Role", "text"),
      f("company", "Company", "text"),
      f("quote", "Testimonial", "textarea", { required: true }),
      f("avatar", "Photo", "image"),
      f("is_published", "Approved & visible", "bool"),
      order,
    ],
  },
  {
    key: "team",
    table: "team_members",
    label: "Team members",
    singular: "team member",
    roles: CONTENT_ROLES,
    titleField: "name",
    orderBy: "sort_order",
    listFields: ["role", "is_published"],
    description: "People shown in team sections.",
    fields: [
      f("name", "Name", "text", { required: true }),
      f("role", "Role", "text"),
      f("bio", "Short bio", "textarea"),
      f("photo", "Photo", "image"),
      published,
      order,
    ],
  },
  {
    key: "logos",
    table: "client_logos",
    label: "Client logos",
    singular: "client logo",
    roles: CONTENT_ROLES,
    titleField: "name",
    orderBy: "sort_order",
    listFields: ["url", "is_published"],
    description: "Logos of real clients who agreed to be shown.",
    fields: [
      f("name", "Client name", "text", { required: true }),
      f("logo", "Logo", "image"),
      f("url", "Website", "text"),
      published,
      order,
    ],
  },
  {
    key: "pricing",
    table: "pricing_plans",
    label: "Pricing",
    singular: "pricing plan",
    roles: CONTENT_ROLES,
    titleField: "name",
    orderBy: "sort_order",
    listFields: ["price", "is_published"],
    description: "Plans shown in pricing sections.",
    fields: [
      f("name", "Plan name", "text", { required: true }),
      f("price", "Price", "text", { help: "e.g. ₹25,000 or 'Custom quote'" }),
      f("period", "Billing period", "text", { help: "e.g. per project" }),
      f("description", "Description", "textarea"),
      f("features", "Included", "list"),
      f("cta_text", "Button text", "text"),
      f("cta_href", "Button link", "text"),
      f("is_featured", "Highlight this plan", "bool"),
      published,
      order,
    ],
  },
  {
    key: "faqs",
    table: "faqs",
    label: "FAQs",
    singular: "FAQ",
    roles: CONTENT_ROLES,
    titleField: "question",
    orderBy: "sort_order",
    listFields: ["category", "is_published"],
    description: "General questions shown in FAQ sections.",
    fields: [
      f("question", "Question", "text", { required: true }),
      f("answer", "Answer", "textarea", { required: true }),
      f("category", "Category", "text"),
      published,
      order,
    ],
  },
];

export function getCollection(key: string) {
  return collections.find((c) => c.key === key);
}

/* -------------------------------- settings -------------------------------- */

export const FONT_OPTIONS = [
  "Space Grotesk",
  "Inter",
  "Playfair Display",
  "Manrope",
  "DM Sans",
  "Poppins",
  "Montserrat",
  "Lora",
] as const;

const link: Field[] = [
  f("label", "Label", "text"),
  f("href", "Link", "text"),
  f("visible", "Visible", "bool"),
];

export type SettingsGroup = {
  key: "brand" | "navigation" | "footer" | "theme" | "seo" | "crm";
  label: string;
  description: string;
  isPublic: boolean;
  fields: readonly Field[];
};

export const settingsGroups: readonly SettingsGroup[] = [
  {
    key: "brand",
    label: "Business details",
    description:
      "Company name, favicon, logos, homepage image and contact details used across the site.",
    isPublic: true,
    fields: [
      f("companyName", "Company name", "text", { required: true }),
      f("tagline", "Tagline", "text"),
      f("description", "Company description", "textarea"),
      f("logo", "Logo (for light backgrounds)", "image", {
        help: "Always shown in full, never cropped or stretched.",
      }),
      f("logoDark", "Logo (for dark backgrounds)", "image"),
      f("favicon", "Browser icon (favicon)", "image", {
        help: "Choose or upload a square PNG or SVG. Used on public pages and in the admin area. An empty selection uses the built-in icon.",
      }),
      f("homeImage", "Homepage main image", "image", {
        help: "Shown in full on the homepage. Remove this override to use the image selected in the Home page builder. Other page and service images are editable in their own editors.",
      }),
      f("homeImageAlt", "Homepage image description", "text"),
      f("whyUs", "Why choose us (shown on service pages)", "items", { itemFields: steps }),
      f("email", "Contact email", "text"),
      f("phone", "Phone / WhatsApp", "text"),
      f("address", "Address (optional)", "textarea", { help: "Leave empty if remote-first." }),
      f("linkedin", "LinkedIn link", "text"),
      f("instagram", "Instagram link", "text"),
    ],
  },
  {
    key: "navigation",
    label: "Navigation",
    description: "Menu labels, links, order and the main button.",
    isPublic: true,
    fields: [
      f("items", "Menu items", "items", { itemFields: link }),
      f("ctaLabel", "Button text", "text"),
      f("ctaHref", "Button link", "text"),
      f("sticky", "Keep menu visible while scrolling", "bool"),
    ],
  },
  {
    key: "footer",
    label: "Footer",
    description: "Footer text, link columns and legal links.",
    isPublic: true,
    fields: [
      f("description", "Company description", "textarea"),
      f("companyLinks", "Company links", "items", { itemFields: link }),
      f("legalLinks", "Legal links", "items", { itemFields: link }),
      f("ctaTitle", "Enquiry prompt title", "text"),
      f("ctaText", "Enquiry prompt text", "textarea"),
      f("ctaLabel", "Enquiry button text", "text"),
      f("ctaHref", "Enquiry button link", "text"),
      f("copyright", "Copyright line", "text", { help: "The year is added automatically." }),
    ],
  },
  {
    key: "theme",
    label: "Theme",
    description: "Colours, fonts and spacing for the whole site.",
    isPublic: true,
    fields: [
      f("background", "Background", "color"),
      f("surface", "Secondary background (cream)", "color"),
      f("text", "Text", "color"),
      f("primary", "Primary button", "color"),
      f("accent", "Accent (gold)", "color"),
      f("headingFont", "Heading font", "select", { options: FONT_OPTIONS }),
      f("bodyFont", "Body font", "select", { options: FONT_OPTIONS }),
      f("radius", "Corner rounding", "select", { options: ["None", "Subtle", "Rounded"] }),
      f("buttonStyle", "Button shape", "select", { options: ["Square", "Soft", "Pill"] }),
      f("spacing", "Section spacing", "select", {
        options: ["Compact", "Comfortable", "Spacious"],
      }),
      f("header", "Header appearance", "select", { options: ["Light", "Dark"] }),
      f("footer", "Footer appearance", "select", { options: ["Dark", "Light"] }),
    ],
  },
  {
    key: "seo",
    label: "Default SEO",
    description: "Fallback title, description and sharing image.",
    isPublic: true,
    fields: [
      f("title", "Default title", "text"),
      f("description", "Default description", "textarea"),
      f("ogImage", "Sharing image", "image", {
        help: "Used for homepage sharing and as the default for other links. Other pages with their own main image use that image instead.",
      }),
    ],
  },
  {
    key: "crm",
    label: "Enquiries & CRM",
    description: "Preferences for handling enquiries.",
    isPublic: false,
    fields: [
      f("assignees", "Team members who can be assigned leads", "list"),
      f("followUpDays", "Default follow-up after (days)", "number"),
    ],
  },
];

export function getSettingsGroup(key: string) {
  return settingsGroups.find((g) => g.key === key);
}

/* ------------------------------- validation ------------------------------- */

const LIMITS: Partial<Record<FieldType, number>> = {
  text: 300,
  textarea: 5000,
  markdown: 100_000,
  image: 1000,
  video: 1000,
};

/** Only same-site paths, https links, mailto: and tel: are accepted. */
export function isSafeUrl(value: string) {
  return /^(\/(?!\/)|https:\/\/|mailto:|tel:|#)[^\s"'<>`]*$/.test(value);
}

export function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function cleanValue(field: Field, raw: unknown): unknown {
  switch (field.type) {
    case "bool":
      return raw === true;
    case "number": {
      const n = typeof raw === "number" ? raw : Number(raw);
      return Number.isFinite(n) ? Math.max(-100000, Math.min(100000, Math.round(n))) : 0;
    }
    case "datetime": {
      if (typeof raw !== "string" || !raw) return null;
      const d = new Date(raw);
      return Number.isNaN(d.getTime()) ? null : d.toISOString();
    }
    case "color":
      return typeof raw === "string" && /^#[0-9a-fA-F]{6}$/.test(raw) ? raw.toLowerCase() : null;
    case "select":
      return typeof raw === "string" && field.options?.includes(raw) ? raw : null;
    case "list":
      return Array.isArray(raw)
        ? raw
            .filter((v): v is string => typeof v === "string")
            .map((v) => v.trim().slice(0, 300))
            .filter(Boolean)
            .slice(0, 60)
        : [];
    case "images":
      return Array.isArray(raw)
        ? raw
            .filter((v): v is string => typeof v === "string" && isSafeUrl(v) && v.length <= 1000)
            .slice(0, 40)
        : [];
    case "items":
      return Array.isArray(raw)
        ? raw
            .filter((v): v is Record<string, unknown> => typeof v === "object" && v !== null)
            .slice(0, 60)
            .map((v) => sanitizeRecord(field.itemFields ?? [], v))
        : [];
    case "image":
    case "video": {
      const s = typeof raw === "string" ? raw.trim() : "";
      return s && isSafeUrl(s) && s.length <= 1000 ? s : null;
    }
    default: {
      const s = typeof raw === "string" ? raw : "";
      const trimmed = field.type === "text" ? s.trim() : s;
      const out = trimmed.slice(0, LIMITS[field.type] ?? 300);
      // Link fields are plain text inputs but must still be safe destinations.
      if (/(^|_)(href|url)$|Href$|^linkedin$|^instagram$/.test(field.name)) {
        return out && isSafeUrl(out) ? out : null;
      }
      return out;
    }
  }
}

/**
 * Keeps only known fields and coerces each to its declared type. Used on the
 * server before every write, so nothing unexpected reaches the database.
 */
export function sanitizeRecord(fields: readonly Field[], input: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const field of fields) {
    if (!(field.name in input)) continue;
    let value = cleanValue(field, input[field.name]);
    if (field.name === "slug") value = slugify(String(value ?? ""));
    out[field.name] = value;
  }
  return out;
}

export function missingRequired(fields: readonly Field[], record: Record<string, unknown>) {
  return fields
    .filter((fl) => fl.required && !String(record[fl.name] ?? "").trim())
    .map((fl) => fl.label);
}
