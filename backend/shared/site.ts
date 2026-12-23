/**
 * Single source of truth for public business configuration.
 * Every value can be overridden through configuration without touching code;
 * the defaults are the current, real Rudrabyte contact details.
 */
function env(key: string, fallback: string) {
  const value = (import.meta.env as Record<string, string | undefined>)[key];
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

const contactEmail = env("VITE_CONTACT_EMAIL", "Rudrabyte@hotmail.com");
const contactPhone = env("VITE_WHATSAPP_NUMBER", "+91 9358028092");

export const site = {
  name: "Rudrabyte",
  tagline: "Code. Create. Conquer.",
  description:
    "Rudrabyte is a remote-first AI & digital solutions studio building AI chatbots, automation, web apps, SaaS products and brand-grade digital experiences.",
  email: contactEmail,
  phone: contactPhone,
  phoneDigits: contactPhone.replace(/\D/g, ""),
  linkedin: "https://www.linkedin.com/company/rudrabyte/",
  instagram: "https://www.instagram.com/rudrabyte/",
} as const;

export const siteUrl = (() => {
  const fromEnv = import.meta.env["VITE_SITE_URL"] as string | undefined;
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  if (typeof window !== "undefined") return window.location.origin;
  return "";
})();

export function whatsappLink(message?: string) {
  const text = encodeURIComponent(message ?? `Hi Rudrabyte, I'd like to discuss a project.`);
  return `https://wa.me/${site.phoneDigits}?text=${text}`;
}

export const mailtoLink = `mailto:${site.email}`;

export type ServiceSlug =
  | "ai-chatbots"
  | "portfolio-websites"
  | "full-stack-web-apps"
  | "saas-development"
  | "ai-automation"
  | "video-editing"
  | "graphic-design"
  | "seo"
  | "digital-marketing";

export type Service = {
  slug: ServiceSlug;
  name: string;
  short: string;
  overview: string;
  icon: string;
  problems: string[];
  offerings: string[];
  process: { title: string; body: string }[];
  technologies: string[];
  deliverables: string[];
  faq: { q: string; a: string }[];
};

const commonProcess = [
  {
    title: "Discovery",
    body: "We map your goals, users, constraints and success criteria before writing a line of code.",
  },
  {
    title: "Blueprint",
    body: "Scope, architecture, timeline and deliverables are agreed in writing so there are no surprises.",
  },
  {
    title: "Build",
    body: "We work in short cycles with regular previews, so you see progress instead of waiting on a reveal.",
  },
  {
    title: "Launch & support",
    body: "Testing, handover documentation and an agreed support window after go-live.",
  },
];

export const services: Service[] = [
  {
    slug: "ai-chatbots",
    name: "AI Chatbots",
    short:
      "Assistants trained on your own content that answer customers, qualify leads and hand off to your team.",
    overview:
      "We design and ship AI assistants grounded in your real documentation, product data and policies — so answers stay accurate and on-brand instead of improvised.",
    icon: "Bot",
    problems: [
      "Repetitive questions consuming your team's day",
      "Slow first responses losing warm enquiries",
      "Support knowledge scattered across documents and inboxes",
      "Generic chatbots answering with irrelevant or invented information",
    ],
    offerings: [
      "Assistants grounded in your own knowledge base",
      "Lead capture and qualification inside the conversation",
      "Human handover paths and escalation rules",
      "Website, WhatsApp-style and in-app placements",
      "Conversation review and ongoing tuning",
    ],
    process: commonProcess,
    technologies: [
      "Retrieval-augmented generation",
      "Vector search",
      "OpenAI / Gemini models",
      "TypeScript",
      "Serverless functions",
      "PostgreSQL",
    ],
    deliverables: [
      "Configured, deployed assistant",
      "Knowledge ingestion pipeline",
      "Escalation and fallback rules",
      "Analytics on conversations and deflection",
      "Handover documentation",
    ],
    faq: [
      {
        q: "Will it make things up?",
        a: "We ground responses in your approved content and add guardrails plus fallbacks, so the assistant defers to a human rather than guessing.",
      },
      {
        q: "Can it pass conversations to us?",
        a: "Yes. Escalation rules can route a conversation to email, WhatsApp or your inbox of choice with the full transcript.",
      },
    ],
  },
  {
    slug: "portfolio-websites",
    name: "Portfolio Websites",
    short: "Fast, elegant personal and studio sites that make serious work look serious.",
    overview:
      "A portfolio is a credibility instrument. We build restrained, fast, accessible sites that put your work first and load instantly on any device.",
    icon: "LayoutTemplate",
    problems: [
      "Template sites that look like everyone else's",
      "Slow, heavy pages that lose visitors",
      "Work presented without context or outcome",
      "No clear path from admirer to enquiry",
    ],
    offerings: [
      "Custom visual direction and typography system",
      "Case-study layouts with real structure",
      "Content model you can update without a developer",
      "Performance, accessibility and SEO baked in",
      "Contact and enquiry flow",
    ],
    process: commonProcess,
    technologies: [
      "React",
      "TypeScript",
      "Tailwind CSS",
      "Image optimisation",
      "Headless content sources",
    ],
    deliverables: [
      "Designed and built responsive site",
      "Reusable component library",
      "SEO metadata and sitemap",
      "Analytics setup",
      "Deployment and handover",
    ],
    faq: [
      {
        q: "Can I update content myself?",
        a: "Yes — we agree on an editing approach up front, from a simple content file to a full content source.",
      },
      {
        q: "Do you write the copy?",
        a: "We structure and edit your copy, and can draft sections for your approval. We never invent results or credentials.",
      },
    ],
  },
  {
    slug: "full-stack-web-apps",
    name: "Full-Stack Web Apps",
    short:
      "Custom applications with real authentication, databases, dashboards and server-side logic.",
    overview:
      "When a website isn't enough, we build the application: accounts, permissions, data, workflows, integrations and an admin surface your team can actually operate.",
    icon: "Layers",
    problems: [
      "Spreadsheets and manual processes holding the business together",
      "Off-the-shelf tools that almost fit",
      "Data locked in disconnected systems",
      "No safe way to give team members access",
    ],
    offerings: [
      "Authentication, roles and permissions",
      "Relational data modelling",
      "Admin dashboards and reporting",
      "Third-party API integrations",
      "Server-side validation and authorisation",
    ],
    process: commonProcess,
    technologies: [
      "React",
      "TypeScript",
      "PostgreSQL",
      "Row-level security",
      "Server functions",
      "Tailwind CSS",
    ],
    deliverables: [
      "Deployed application",
      "Database schema and migrations",
      "Admin interface",
      "Technical documentation",
      "Post-launch support window",
    ],
    faq: [
      {
        q: "Do we own the code?",
        a: "Yes. Source, schema and documentation are handed over to you.",
      },
      {
        q: "Can you take over an existing app?",
        a: "Often yes. We start with a short audit before committing to any scope.",
      },
    ],
  },
  {
    slug: "saas-development",
    name: "SaaS Development",
    short: "Multi-tenant products with subscriptions, onboarding and an admin backbone.",
    overview:
      "From a first usable version to a product that can take payments and onboard customers without you in the loop — built so it can grow rather than be rebuilt.",
    icon: "Boxes",
    problems: [
      "An idea that needs a credible first version",
      "Prototypes that can't handle real customers",
      "Billing, onboarding and access control left as afterthoughts",
      "Architecture that blocks the next feature",
    ],
    offerings: [
      "Multi-tenant data architecture",
      "Subscription and billing integration",
      "Onboarding and account management",
      "Usage analytics and internal admin tools",
      "Scalable, documented foundations",
    ],
    process: commonProcess,
    technologies: [
      "React",
      "TypeScript",
      "PostgreSQL",
      "Stripe-style billing",
      "Serverless functions",
      "Row-level security",
    ],
    deliverables: [
      "Working product release",
      "Billing and plan configuration",
      "Admin console",
      "Architecture documentation",
      "Release and rollback process",
    ],
    faq: [
      {
        q: "Can we start small?",
        a: "That's the recommended path: a focused first release with the architecture prepared for later modules.",
      },
      {
        q: "Which payment provider?",
        a: "We integrate the provider that fits your market and compliance needs, and keep credentials server-side.",
      },
    ],
  },
  {
    slug: "ai-automation",
    name: "AI Automation",
    short: "Workflows that remove manual steps between your tools, inbox and data.",
    overview:
      "We identify the repetitive work in your operations and automate it end to end — with logging, error handling and human checkpoints where judgement matters.",
    icon: "Workflow",
    problems: [
      "Copy-pasting between tools every day",
      "Manual reporting that's always out of date",
      "Enquiries and documents processed by hand",
      "Automation that silently fails with no audit trail",
    ],
    offerings: [
      "Workflow mapping and automation design",
      "Document and email processing",
      "Data sync between systems",
      "Scheduled jobs and alerts",
      "Monitoring, logging and human approval steps",
    ],
    process: commonProcess,
    technologies: [
      "TypeScript",
      "Serverless functions",
      "Scheduled jobs",
      "Webhooks",
      "LLM APIs",
      "PostgreSQL",
    ],
    deliverables: [
      "Documented workflow map",
      "Deployed automations",
      "Failure alerts and logs",
      "Operating guide for your team",
    ],
    faq: [
      {
        q: "What if the automation gets it wrong?",
        a: "High-risk steps keep a human approval checkpoint, and every run is logged so mistakes are visible and reversible.",
      },
      {
        q: "Do you work with our existing tools?",
        a: "Wherever they expose an API or webhook, yes. We confirm feasibility during discovery.",
      },
    ],
  },
  {
    slug: "video-editing",
    name: "Video Editing",
    short: "Short-form and brand video edited for attention, clarity and consistency.",
    overview:
      "Editing that respects your brand: clean pacing, readable captions, consistent typography and audio that doesn't fight the message.",
    icon: "Clapperboard",
    problems: [
      "Footage sitting unused",
      "Inconsistent look across channels",
      "Edits that bury the point",
      "Slow turnaround on a content calendar",
    ],
    offerings: [
      "Short-form vertical edits",
      "Brand and product videos",
      "Captions, titles and lower thirds",
      "Sound cleanup and mixing",
      "Repurposing one shoot into many cuts",
    ],
    process: commonProcess,
    technologies: ["Adobe Premiere Pro", "After Effects", "DaVinci Resolve", "Audio cleanup tools"],
    deliverables: [
      "Exported masters per platform",
      "Caption files",
      "Project files on request",
      "Agreed revision rounds",
    ],
    faq: [
      {
        q: "What turnaround should we expect?",
        a: "It depends on volume and footage quality — we confirm a per-batch turnaround before starting.",
      },
      {
        q: "Can you work to our brand guidelines?",
        a: "Yes. If you don't have one, we can define a simple, repeatable video style.",
      },
    ],
  },
  {
    slug: "graphic-design",
    name: "Graphic Design",
    short: "Identity, brand systems and campaign assets with a consistent visual language.",
    overview:
      "Design as a system rather than one-off files: a defined palette, type scale and asset library your team can reuse without drifting.",
    icon: "PenTool",
    problems: [
      "Inconsistent visuals across channels",
      "No usable source files or guidelines",
      "Design requests blocking marketing",
      "Assets that don't adapt across formats",
    ],
    offerings: [
      "Logo and identity design",
      "Brand guideline documents",
      "Social and campaign asset kits",
      "Presentation and document templates",
      "Reusable design system files",
    ],
    process: commonProcess,
    technologies: ["Figma", "Adobe Illustrator", "Photoshop", "Design tokens"],
    deliverables: [
      "Source and export files",
      "Brand guideline document",
      "Template library",
      "Usage instructions",
    ],
    faq: [
      {
        q: "Do we get the source files?",
        a: "Yes, along with exports and instructions for reuse.",
      },
      {
        q: "Can you refresh an existing brand?",
        a: "Yes — an evolution that keeps recognition is often better value than a full rebrand.",
      },
    ],
  },
  {
    slug: "seo",
    name: "SEO",
    short: "Technical and content SEO that makes your site findable and fast, without gimmicks.",
    overview:
      "We fix the technical foundations, structure content around real search intent, and measure what actually moves — no keyword stuffing, no purchased links.",
    icon: "Search",
    problems: [
      "Pages that never appear in search",
      "Slow Core Web Vitals hurting rankings",
      "Thin or duplicated content",
      "No reporting on what changed or why",
    ],
    offerings: [
      "Technical audit and fixes",
      "Metadata, sitemap and structured data",
      "Content structure and internal linking",
      "Core Web Vitals performance work",
      "Search Console setup and reporting",
    ],
    process: commonProcess,
    technologies: [
      "Google Search Console",
      "Structured data (schema.org)",
      "Lighthouse",
      "Analytics",
    ],
    deliverables: [
      "Audit report with prioritised actions",
      "Implemented technical fixes",
      "Content and keyword map",
      "Ongoing performance reporting",
    ],
    faq: [
      {
        q: "How long until we see results?",
        a: "Technical gains can show within weeks; content and authority typically take months. We don't promise rankings.",
      },
      {
        q: "Do you buy backlinks?",
        a: "No. We focus on technical quality, content and legitimate visibility.",
      },
    ],
  },
  {
    slug: "digital-marketing",
    name: "Digital Marketing",
    short: "Campaigns, landing pages and measurement that connect spend to enquiries.",
    overview:
      "Marketing built on tracking you can trust: clear funnels, landing pages that match the ad, and reporting that ties activity to leads.",
    icon: "Megaphone",
    problems: [
      "Spend with no attributable outcome",
      "Traffic that never converts",
      "Broken or missing tracking",
      "Creative and landing pages that don't match",
    ],
    offerings: [
      "Campaign strategy and funnel design",
      "Landing page design and build",
      "Conversion tracking and event setup",
      "Creative and copy production",
      "Reporting dashboards",
    ],
    process: commonProcess,
    technologies: [
      "Google Analytics",
      "Microsoft Clarity",
      "Meta & Google Ads",
      "Landing page tooling",
    ],
    deliverables: [
      "Campaign plan",
      "Landing pages",
      "Tracking implementation",
      "Performance reporting",
    ],
    faq: [
      {
        q: "Do you manage ad spend?",
        a: "We can plan, build and measure campaigns; ad account management scope is agreed case by case.",
      },
      {
        q: "Can you fix our tracking first?",
        a: "Usually the right starting point — decisions without reliable data are guesses.",
      },
    ],
  },
];

export function getService(slug: string) {
  return services.find((s) => s.slug === slug);
}

export const serviceNames = services.map((s) => s.name);

export const budgetOptions = [
  "Under ₹50,000",
  "₹50,000 – ₹1,50,000",
  "₹1,50,000 – ₹5,00,000",
  "₹5,00,000+",
  "Not sure yet",
];

export const projectTypeOptions = [
  "New project",
  "Redesign / rebuild",
  "Ongoing support",
  "Consultation",
];

export const timelineOptions = [
  "As soon as possible",
  "Within 1 month",
  "1–3 months",
  "3+ months",
  "Just exploring",
];

export const contactMethodOptions = ["Email", "Phone", "WhatsApp"];

export const referralOptions = ["Google search", "LinkedIn", "Instagram", "Referral", "Other"];

export const leadStatuses = ["NEW", "CONTACTED", "DISCUSSION", "PROPOSAL", "WON", "LOST"] as const;

export type LeadStatus = (typeof leadStatuses)[number];
