import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import type { Json } from "@backend/shared/supabase-types";
import type { Section as SectionData } from "@backend/shared/cms/blocks";
import type { BlockData } from "@backend/shared/cms/types";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/site/Section";
import { ContactForm } from "@/components/site/ContactForm";
import { cn } from "@/lib/utils";
import { Markdown } from "./Markdown";
import { SmartLink } from "./SmartLink";
import { Photo, PostCard, ProjectCard, ServiceCard } from "./cards";

type Props = Record<string, Json>;
const str = (p: Props, k: string) => (typeof p[k] === "string" ? (p[k] as string) : "");
const items = (p: Props, k: string) =>
  (Array.isArray(p[k]) ? p[k] : []).filter(
    (v): v is Record<string, Json> => typeof v === "object" && v !== null && !Array.isArray(v),
  );
const strings = (p: Props, k: string) =>
  (Array.isArray(p[k]) ? p[k] : []).filter((v): v is string => typeof v === "string");

function Heading({ p, align, level = 2 }: { p: Props; align: "left" | "center"; level?: 1 | 2 }) {
  if (!str(p, "title") && !str(p, "eyebrow")) return null;
  return (
    <SectionHeading
      level={level}
      align={align}
      eyebrow={str(p, "eyebrow") || undefined}
      title={str(p, "title")}
      description={str(p, "description") || undefined}
    />
  );
}

function Buttons({ p, center }: { p: Props; center?: boolean }) {
  const primary = str(p, "primaryLabel") && str(p, "primaryHref");
  const secondary = str(p, "secondaryLabel") && str(p, "secondaryHref");
  if (!primary && !secondary) return null;
  return (
    <div className={cn("mt-8 flex flex-wrap gap-3", center && "justify-center")}>
      {primary ? (
        <Button asChild size="lg">
          <SmartLink href={str(p, "primaryHref")}>{str(p, "primaryLabel")}</SmartLink>
        </Button>
      ) : null}
      {secondary ? (
        <Button asChild size="lg" variant="outline">
          <SmartLink href={str(p, "secondaryHref")}>{str(p, "secondaryLabel")}</SmartLink>
        </Button>
      ) : null}
    </div>
  );
}

/** Shown only inside the page builder, where an empty list needs explaining. */
function Empty({ show, children }: { show: boolean; children: ReactNode }) {
  return show ? (
    <p className="text-muted-foreground mt-8 rounded-md border border-dashed p-6 text-sm">
      {children}
    </p>
  ) : null;
}

export function FaqList({ faqs }: { faqs: { q: string; a: string }[] }) {
  return (
    <div className="divide-y rounded-lg border">
      {faqs.map((f) => (
        <details key={f.q} className="group">
          <summary className="hover:bg-surface flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 font-medium [&::-webkit-details-marker]:hidden">
            {f.q}
            <ChevronDown
              className="text-gold size-5 shrink-0 transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <p className="text-muted-foreground px-5 pb-5 leading-relaxed whitespace-pre-line">
            {f.a}
          </p>
        </details>
      ))}
    </div>
  );
}

const grid = "mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3";

function Body({
  s,
  data,
  preview,
  first,
}: {
  s: SectionData;
  data: BlockData;
  preview: boolean;
  first: boolean;
}) {
  const p = s.props;
  const align = s.align;
  const level = first ? 1 : 2;

  switch (s.type) {
    case "hero": {
      const image = str(p, "image");
      const centered = str(p, "layout") === "Centered" || !image;
      const text = (
        <div className={cn(centered && "mx-auto max-w-3xl text-center")}>
          <Heading p={p} align={centered ? "center" : "left"} level={level} />
          <Buttons p={p} center={centered} />
          {strings(p, "highlights").length ? (
            <ul
              className={cn(
                "text-muted-foreground mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm",
                centered && "justify-center",
              )}
            >
              {strings(p, "highlights").map((h) => (
                <li key={h} className="flex items-center gap-2">
                  <span className="bg-gold-soft size-1.5 rounded-full" aria-hidden="true" />
                  {h}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      );
      if (!image) return text;
      const picture = (
        <div className="overflow-hidden rounded-lg border bg-background shadow-sm">
          <img
            src={image}
            alt={str(p, "imageAlt")}
            loading={first ? "eager" : "lazy"}
            {...(first ? { fetchPriority: "high" as const } : {})}
            decoding="async"
            className="block h-auto w-full object-contain"
          />
        </div>
      );
      if (centered)
        return (
          <>
            {text}
            <div className="mx-auto mt-12 max-w-4xl">{picture}</div>
          </>
        );
      return (
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div className={cn(str(p, "layout") === "Image left" && "lg:order-2")}>{text}</div>
          {picture}
        </div>
      );
    }
    case "services": {
      const show = str(p, "show");
      const list = data.services.filter((x) =>
        show === "Primary" ? x.is_primary : show === "Additional" ? !x.is_primary : true,
      );
      return (
        <>
          <Heading p={p} align={align} level={level} />
          <div className={grid}>
            {list.map((x) => (
              <ServiceCard key={x.id} service={x} image={p["images"] !== false} />
            ))}
          </div>
          <Empty show={preview && !list.length}>No published services match this section.</Empty>
        </>
      );
    }
    case "features": {
      const cols = str(p, "columns");
      return (
        <>
          <Heading p={p} align={align} level={level} />
          <div
            className={cn(
              "mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2",
              cols === "3" && "lg:grid-cols-3",
              cols === "4" && "lg:grid-cols-4",
            )}
          >
            {items(p, "items").map((it, i) => (
              <div key={i} className="border-gold-soft border-t-2 pt-5">
                {typeof it["image"] === "string" && it["image"] ? (
                  <img
                    src={it["image"]}
                    alt=""
                    loading="lazy"
                    className="mb-4 h-40 w-full rounded-md object-cover"
                  />
                ) : null}
                <h3 className="font-display text-lg font-semibold">{String(it["title"] ?? "")}</h3>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                  {String(it["text"] ?? "")}
                </p>
              </div>
            ))}
          </div>
        </>
      );
    }
    case "imageText": {
      const image = str(p, "image");
      return (
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div className={cn(str(p, "imageSide") === "Left" && "lg:order-2")}>
            <Heading p={p} align="left" level={level} />
            <Markdown className="text-muted-foreground mt-5 leading-relaxed">
              {str(p, "body")}
            </Markdown>
            {str(p, "buttonLabel") && str(p, "buttonHref") ? (
              <Button asChild className="mt-6">
                <SmartLink href={str(p, "buttonHref")}>{str(p, "buttonLabel")}</SmartLink>
              </Button>
            ) : null}
          </div>
          {image ? (
            <div className="overflow-hidden rounded-lg border">
              <Photo src={image} alt={str(p, "imageAlt")} ratio="aspect-[4/3]" />
            </div>
          ) : null}
        </div>
      );
    }
    case "text":
      return (
        <div className={cn("max-w-3xl", align === "center" && "mx-auto")}>
          <Heading p={p} align={align} level={level} />
          <Markdown className="text-muted-foreground mt-5 leading-relaxed">
            {str(p, "body")}
          </Markdown>
        </div>
      );
    case "process":
      return (
        <>
          <Heading p={p} align={align} level={level} />
          <ol className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {items(p, "steps").map((it, i) => (
              <li key={i} className="relative border-t pt-5">
                <span className="text-gold font-display text-sm font-semibold">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="font-display mt-1 text-lg font-semibold">
                  {String(it["title"] ?? "")}
                </h3>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                  {String(it["text"] ?? "")}
                </p>
              </li>
            ))}
          </ol>
        </>
      );
    case "projects": {
      const limit = typeof p["limit"] === "number" && p["limit"] > 0 ? p["limit"] : 3;
      const list = data.projects
        .filter((x) => str(p, "show") !== "Featured" || x.is_featured)
        .slice(0, limit);
      if (!list.length && !preview) return null;
      return (
        <>
          <Heading p={p} align={align} level={level} />
          <div className={grid}>
            {list.map((x) => (
              <ProjectCard key={x.id} project={x} />
            ))}
          </div>
          <Empty show={!list.length}>
            No published projects yet — this section stays hidden on the website until you add one.
          </Empty>
        </>
      );
    }
    case "testimonials":
      if (!data.testimonials.length && !preview) return null;
      return (
        <>
          <Heading p={p} align={align} level={level} />
          <div className={grid}>
            {data.testimonials.map((t) => (
              <figure key={t.id} className="bg-card flex flex-col rounded-lg border p-6">
                <blockquote className="leading-relaxed">“{t.quote}”</blockquote>
                <figcaption className="mt-auto flex items-center gap-3 pt-6 text-sm">
                  {t.avatar ? (
                    <img
                      src={t.avatar}
                      alt=""
                      loading="lazy"
                      className="size-10 rounded-full object-cover"
                    />
                  ) : null}
                  <span>
                    <span className="font-medium">{t.name}</span>
                    <span className="text-muted-foreground block">
                      {[t.role, t.company].filter(Boolean).join(", ")}
                    </span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
          <Empty show={!data.testimonials.length}>
            No approved testimonials yet — this section stays hidden on the website until you add
            one.
          </Empty>
        </>
      );
    case "posts": {
      const limit = typeof p["limit"] === "number" && p["limit"] > 0 ? p["limit"] : 3;
      const list = data.posts.slice(0, limit);
      if (!list.length && !preview) return null;
      return (
        <>
          <Heading p={p} align={align} level={level} />
          <div className={grid}>
            {list.map((x) => (
              <PostCard key={x.id} post={x} />
            ))}
          </div>
          <Empty show={!list.length}>
            No published articles yet — this section stays hidden on the website until you publish
            one.
          </Empty>
        </>
      );
    }
    case "faq": {
      const own = str(p, "source") === "This section";
      const faqs = own
        ? items(p, "items").map((it) => ({ q: String(it["q"] ?? ""), a: String(it["a"] ?? "") }))
        : data.faqs.map((f) => ({ q: f.question, a: f.answer }));
      if (!faqs.length && !preview) return null;
      return (
        <div className="mx-auto max-w-3xl">
          <Heading p={p} align={align} level={level} />
          <div className="mt-8">
            <FaqList faqs={faqs} />
          </div>
          <Empty show={!faqs.length}>No questions to show yet.</Empty>
        </div>
      );
    }
    case "team":
      if (!data.team.length && !preview) return null;
      return (
        <>
          <Heading p={p} align={align} level={level} />
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {data.team.map((m) => (
              <div key={m.id} className="bg-card overflow-hidden rounded-lg border">
                <Photo src={m.photo} alt={m.name} ratio="aspect-square" />
                <div className="p-5">
                  <h3 className="font-display font-semibold">{m.name}</h3>
                  <p className="text-gold text-sm">{m.role}</p>
                  {m.bio ? <p className="text-muted-foreground mt-2 text-sm">{m.bio}</p> : null}
                </div>
              </div>
            ))}
          </div>
          <Empty show={!data.team.length}>
            No team members published yet — this section stays hidden on the website until you add
            one.
          </Empty>
        </>
      );
    case "logos":
      if (!data.logos.length && !preview) return null;
      return (
        <>
          <Heading p={p} align={align} level={level} />
          <ul className="mt-10 grid grid-cols-2 items-center gap-8 sm:grid-cols-3 lg:grid-cols-5">
            {data.logos.map((l) => (
              <li key={l.id} className="flex h-16 items-center justify-center">
                {l.logo ? (
                  <img
                    src={l.logo}
                    alt={l.name}
                    loading="lazy"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <span className="text-muted-foreground text-sm">{l.name}</span>
                )}
              </li>
            ))}
          </ul>
          <Empty show={!data.logos.length}>No client logos published yet.</Empty>
        </>
      );
    case "pricing":
      if (!data.pricing.length && !preview) return null;
      return (
        <>
          <Heading p={p} align={align} level={level} />
          <div className={grid}>
            {data.pricing.map((plan) => (
              <div
                key={plan.id}
                className={cn(
                  "bg-card flex flex-col rounded-lg border p-6",
                  plan.is_featured && "border-border-strong shadow-md",
                )}
              >
                <h3 className="font-display text-lg font-semibold">{plan.name}</h3>
                <p className="mt-3">
                  <span className="font-display text-3xl font-semibold">{plan.price}</span>
                  {plan.period ? (
                    <span className="text-muted-foreground text-sm"> {plan.period}</span>
                  ) : null}
                </p>
                <p className="text-muted-foreground mt-3 text-sm">{plan.description}</p>
                <ul className="mt-5 space-y-2 text-sm">
                  {plan.features.map((f) => (
                    <li key={f} className="flex gap-2">
                      <span className="text-gold" aria-hidden="true">
                        ✓
                      </span>
                      {f}
                    </li>
                  ))}
                </ul>
                {plan.cta_text && plan.cta_href ? (
                  <Button
                    asChild
                    className="mt-auto"
                    variant={plan.is_featured ? "default" : "outline"}
                  >
                    <SmartLink href={plan.cta_href} className="mt-6">
                      {plan.cta_text}
                    </SmartLink>
                  </Button>
                ) : null}
              </div>
            ))}
          </div>
          <Empty show={!data.pricing.length}>No pricing plans published yet.</Empty>
        </>
      );
    case "cta":
      return (
        <div className={cn("max-w-3xl", align === "center" && "mx-auto text-center")}>
          <Heading p={p} align={align} level={level} />
          <Buttons p={p} center={align === "center"} />
        </div>
      );
    case "contact":
      return (
        <div className="mx-auto max-w-3xl">
          <Heading p={p} align={align} level={level} />
          <div className="mt-8">
            {preview ? (
              <p className="text-muted-foreground rounded-md border border-dashed p-6 text-sm">
                The enquiry form appears here on the website.
              </p>
            ) : (
              <ContactForm />
            )}
          </div>
        </div>
      );
    case "video":
      return (
        <div className="mx-auto max-w-4xl">
          {str(p, "title") ? (
            <h2 className="font-display mb-6 text-3xl font-semibold">{str(p, "title")}</h2>
          ) : null}
          {str(p, "url") ? (
            <video
              controls
              preload="none"
              playsInline
              poster={str(p, "poster") || undefined}
              className="aspect-video w-full rounded-lg border bg-black object-contain"
            >
              <source src={str(p, "url")} />
            </video>
          ) : (
            <Empty show={preview}>Choose a video for this section.</Empty>
          )}
        </div>
      );
    case "gallery":
      return (
        <>
          <Heading p={p} align={align} level={level} />
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {strings(p, "images").map((src) => (
              <div key={src} className="bg-surface flex aspect-[4/3] rounded-lg border p-2">
                <img src={src} alt="" loading="lazy" className="size-full object-contain" />
              </div>
            ))}
          </div>
          <Empty show={preview && !strings(p, "images").length}>Add images to this gallery.</Empty>
        </>
      );
    case "image":
      return str(p, "image") ? (
        <figure className="mx-auto max-w-4xl">
          <img
            src={str(p, "image")}
            alt={str(p, "alt")}
            loading="lazy"
            className="mx-auto h-auto max-w-full rounded-lg object-contain"
          />
          {str(p, "caption") ? (
            <figcaption className="text-muted-foreground mt-3 text-center text-sm">
              {str(p, "caption")}
            </figcaption>
          ) : null}
        </figure>
      ) : (
        <Empty show={preview}>Choose an image for this section.</Empty>
      );
    default:
      return null;
  }
}

const spacing = {
  compact: "py-[calc(var(--section-space,5rem)*0.6)]",
  normal: "py-[var(--section-space,5rem)]",
  spacious: "py-[calc(var(--section-space,5rem)*1.4)]",
} as const;

/** Renders page-builder sections. The same component draws the live site and the builder preview. */
export function SectionRenderer({
  sections,
  data,
  preview = false,
  onSelect,
  selectedId,
}: {
  sections: readonly SectionData[];
  data: BlockData;
  preview?: boolean;
  onSelect?: (id: string) => void;
  selectedId?: string | null;
}) {
  const visible = sections.filter((s) => preview || !s.hidden);
  return (
    <>
      {visible.map((s, i) => {
        const body = <Body s={s} data={data} preview={preview} first={i === 0} />;
        return (
          <section
            key={s.id}
            data-section={s.id}
            onClickCapture={
              onSelect
                ? (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onSelect(s.id);
                  }
                : undefined
            }
            className={cn(
              s.bg === "cream" && "section-cream",
              s.bg === "dark" && "section-dark",
              s.type === "hero" && i === 0 && "border-b",
              preview && "cursor-pointer outline-offset-[-3px]",
              preview && selectedId === s.id && "outline-gold outline-3",
              preview && s.hidden && "opacity-40",
            )}
          >
            <div
              className={cn(
                "container-page empty:hidden",
                spacing[s.spacing],
                i > 0 && !preview && "reveal-scroll",
              )}
            >
              {body}
            </div>
          </section>
        );
      })}
    </>
  );
}
