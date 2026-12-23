import type { Json } from "@backend/shared/supabase-types";
import type { Field } from "./schema";

/** One section of a page built in the page builder. */
export type Section = {
  id: string;
  type: string;
  bg: "white" | "cream" | "dark";
  spacing: "compact" | "normal" | "spacious";
  align: "left" | "center";
  hidden: boolean;
  props: Record<string, Json>;
};

export type BlockDef = {
  type: string;
  label: string;
  description: string;
  fields: readonly Field[];
  defaults: Record<string, Json>;
  bg?: Section["bg"];
  align?: Section["align"];
};

const t = (name: string, label: string, type: Field["type"] = "text", extra: Partial<Field> = {}) =>
  ({ name, label, type, ...extra }) as Field;

const heading: Field[] = [
  t("eyebrow", "Small label above the heading"),
  t("title", "Heading"),
  t("description", "Supporting text", "textarea"),
];
const buttons: Field[] = [
  t("primaryLabel", "Main button text"),
  t("primaryHref", "Main button link"),
  t("secondaryLabel", "Second button text"),
  t("secondaryHref", "Second button link"),
];
const titleText: Field[] = [t("title", "Title"), t("text", "Description", "textarea")];

export const blocks: readonly BlockDef[] = [
  {
    type: "hero",
    label: "Hero",
    description: "Large opening section with headline, buttons and image.",
    fields: [
      ...heading,
      ...buttons,
      t("image", "Image", "image"),
      t("imageAlt", "Image description"),
      t("highlights", "Short highlights", "list"),
      t("layout", "Layout", "select", { options: ["Image right", "Image left", "Centered"] }),
    ],
    defaults: {
      eyebrow: "",
      title: "A clear headline for this page",
      description: "A short supporting sentence that explains what you offer.",
      primaryLabel: "Get a quote",
      primaryHref: "/quote",
      secondaryLabel: "",
      secondaryHref: "",
      image: null,
      imageAlt: "",
      highlights: [],
      layout: "Image right",
    },
  },
  {
    type: "services",
    label: "Service cards",
    description: "Cards from your service catalogue.",
    fields: [
      ...heading,
      t("show", "Which services", "select", {
        options: ["Primary", "Additional", "All"],
      }),
      t("images", "Show images", "bool"),
    ],
    defaults: {
      eyebrow: "Services",
      title: "What we do",
      description: "",
      show: "Primary",
      images: true,
    },
  },
  {
    type: "features",
    label: "Columns",
    description: "Two to four columns of short points, optionally with images.",
    fields: [
      ...heading,
      t("columns", "Columns", "select", { options: ["2", "3", "4"] }),
      t("items", "Columns", "items", {
        itemFields: [...titleText, t("image", "Image (optional)", "image")],
      }),
    ],
    defaults: {
      eyebrow: "",
      title: "Section heading",
      description: "",
      columns: "3",
      items: [
        { title: "First point", text: "Describe it briefly.", image: null },
        { title: "Second point", text: "Describe it briefly.", image: null },
        { title: "Third point", text: "Describe it briefly.", image: null },
      ],
    },
  },
  {
    type: "imageText",
    label: "Image & text",
    description: "An image beside a block of text.",
    fields: [
      t("eyebrow", "Small label above the heading"),
      t("title", "Heading"),
      t("body", "Text", "markdown"),
      t("image", "Image", "image"),
      t("imageAlt", "Image description"),
      t("imageSide", "Image position", "select", { options: ["Right", "Left"] }),
      t("buttonLabel", "Button text"),
      t("buttonHref", "Button link"),
    ],
    defaults: {
      eyebrow: "",
      title: "Section heading",
      body: "Write a few sentences here.",
      image: null,
      imageAlt: "",
      imageSide: "Right",
      buttonLabel: "",
      buttonHref: "",
    },
  },
  {
    type: "text",
    label: "Text",
    description: "A heading with formatted text.",
    fields: [t("title", "Heading"), t("body", "Text", "markdown")],
    defaults: { title: "Section heading", body: "Write your text here." },
  },
  {
    type: "process",
    label: "Process steps",
    description: "Numbered steps.",
    fields: [...heading, t("steps", "Steps", "items", { itemFields: titleText })],
    defaults: {
      eyebrow: "Process",
      title: "How we work",
      description: "",
      steps: [
        { title: "Step one", text: "" },
        { title: "Step two", text: "" },
        { title: "Step three", text: "" },
      ],
    },
  },
  {
    type: "projects",
    label: "Project grid",
    description: "Published projects from your portfolio.",
    fields: [
      ...heading,
      t("show", "Which projects", "select", { options: ["Featured", "All"] }),
      t("limit", "How many", "number"),
    ],
    defaults: {
      eyebrow: "Projects",
      title: "Selected work",
      description: "",
      show: "Featured",
      limit: 3,
    },
  },
  {
    type: "testimonials",
    label: "Testimonials",
    description: "Approved testimonials.",
    fields: heading,
    defaults: { eyebrow: "Testimonials", title: "What clients say", description: "" },
  },
  {
    type: "posts",
    label: "Blog preview",
    description: "Latest published articles.",
    fields: [...heading, t("limit", "How many", "number")],
    defaults: { eyebrow: "Blog", title: "From the blog", description: "", limit: 3 },
  },
  {
    type: "faq",
    label: "FAQs",
    description: "Questions and answers.",
    fields: [
      ...heading,
      t("source", "Questions from", "select", { options: ["FAQ library", "This section"] }),
      t("items", "Questions (when using 'This section')", "items", {
        itemFields: [t("q", "Question"), t("a", "Answer", "textarea")],
      }),
    ],
    defaults: {
      eyebrow: "FAQ",
      title: "Common questions",
      description: "",
      source: "FAQ library",
      items: [],
    },
  },
  {
    type: "team",
    label: "Team",
    description: "Published team members.",
    fields: heading,
    defaults: { eyebrow: "Team", title: "The people behind the work", description: "" },
  },
  {
    type: "logos",
    label: "Client logos",
    description: "Published client logos, shown in full.",
    fields: heading,
    defaults: { eyebrow: "", title: "Trusted by", description: "" },
  },
  {
    type: "pricing",
    label: "Pricing",
    description: "Published pricing plans.",
    fields: heading,
    defaults: { eyebrow: "Pricing", title: "Plans", description: "" },
  },
  {
    type: "cta",
    label: "Call to action",
    description: "A strong closing invitation with buttons.",
    fields: [t("title", "Heading"), t("description", "Supporting text", "textarea"), ...buttons],
    defaults: {
      title: "Let's talk about your project",
      description: "",
      primaryLabel: "Get a quote",
      primaryHref: "/quote",
      secondaryLabel: "Contact us",
      secondaryHref: "/contact",
    },
    bg: "dark",
    align: "center",
  },
  {
    type: "contact",
    label: "Enquiry form",
    description: "The enquiry form. Submissions go to the CRM.",
    fields: heading,
    defaults: { eyebrow: "", title: "Send us an enquiry", description: "" },
  },
  {
    type: "video",
    label: "Video",
    description: "A video with controls. It never plays sound automatically.",
    fields: [
      t("title", "Heading"),
      t("url", "Video", "video"),
      t("poster", "Preview image", "image"),
    ],
    defaults: { title: "", url: null, poster: null },
  },
  {
    type: "gallery",
    label: "Image gallery",
    description: "A grid of images, each shown in full.",
    fields: [...heading, t("images", "Images", "images")],
    defaults: { eyebrow: "", title: "", description: "", images: [] },
  },
  {
    type: "image",
    label: "Image",
    description: "A single image, shown in full.",
    fields: [t("image", "Image", "image"), t("alt", "Image description"), t("caption", "Caption")],
    defaults: { image: null, alt: "", caption: "" },
  },
];

export function getBlock(type: string) {
  return blocks.find((b) => b.type === type);
}

export function newSection(type: string, id: string): Section {
  const def = getBlock(type);
  return {
    id,
    type,
    bg: def?.bg ?? "white",
    spacing: "normal",
    align: def?.align ?? "left",
    hidden: false,
    props: structuredClone(def?.defaults ?? {}),
  };
}

/** Which dynamic collections a list of sections needs loaded. */
export function neededData(sections: readonly Section[]) {
  const types = new Set(sections.filter((s) => !s.hidden).map((s) => s.type));
  return {
    services: types.has("services"),
    projects: types.has("projects"),
    testimonials: types.has("testimonials"),
    posts: types.has("posts"),
    faqs: types.has("faq"),
    team: types.has("team"),
    logos: types.has("logos"),
    pricing: types.has("pricing"),
  };
}
