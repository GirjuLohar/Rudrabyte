import type { Database } from "@backend/shared/supabase-types";
import type { Section } from "./blocks";

type Row<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];
type Step = { title: string; text: string };
type Qa = { q: string; a: string };

export type Service = Omit<
  Row<"services">,
  "features" | "benefits" | "process" | "faqs" | "gallery" | "problems"
> & {
  features: string[];
  benefits: string[];
  problems: string[];
  gallery: string[];
  process: Step[];
  faqs: Qa[];
};
export type Project = Omit<Row<"projects">, "services" | "technologies" | "gallery"> & {
  services: string[];
  technologies: string[];
  gallery: string[];
};
export type Post = Omit<Row<"posts">, "tags"> & { tags: string[] };
export type PostSummary = Omit<Post, "content"> & { minutes: number };
export type Testimonial = Row<"testimonials">;
export type TeamMember = Row<"team_members">;
export type ClientLogo = Row<"client_logos">;
export type PricingPlan = Omit<Row<"pricing_plans">, "features"> & { features: string[] };
export type Faq = Row<"faqs">;
export type MediaItem = Row<"media">;
export type ServiceLink = Pick<Service, "slug" | "title" | "is_primary">;

export type PageRecord = {
  id: string;
  slug: string;
  title: string;
  sections: Section[];
  seo_title: string;
  seo_description: string;
};

/** Collections a page's sections may draw on. */
export type BlockData = {
  services: Service[];
  projects: Project[];
  testimonials: Testimonial[];
  posts: PostSummary[];
  faqs: Faq[];
  team: TeamMember[];
  logos: ClientLogo[];
  pricing: PricingPlan[];
};

export const emptyBlockData: BlockData = {
  services: [],
  projects: [],
  testimonials: [],
  posts: [],
  faqs: [],
  team: [],
  logos: [],
  pricing: [],
};

export function readingMinutes(text: string) {
  return Math.max(1, Math.round(text.trim().split(/\s+/).length / 220));
}
