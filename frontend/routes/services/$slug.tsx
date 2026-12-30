import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { ArrowRight, Check, CircleAlert } from "lucide-react";
import { Section, SectionHeading } from "@/components/site/Section";
import { ContactForm } from "@/components/site/ContactForm";
import { Photo, ProjectCard } from "@/components/cms/cards";
import { PageError, PageNotFound } from "@/components/cms/CmsPage";
import { JsonLd } from "@/components/cms/JsonLd";
import { Markdown } from "@/components/cms/Markdown";
import { FaqList } from "@/components/cms/SectionRenderer";
import { SmartLink } from "@/components/cms/SmartLink";
import { Button } from "@/components/ui/button";
import { getService } from "@backend/functions/cms.functions";
import { useSite } from "@/lib/cms/queries";
import { breadcrumbJsonLd, pageUrl, seo } from "@/lib/seo";
import { track } from "@/lib/analytics";

const serviceQuery = (slug: string) =>
  queryOptions({ queryKey: ["service", slug], queryFn: () => getService({ data: { slug } }) });

export const Route = createFileRoute("/services/$slug")({
  loader: async ({ context, params }) => {
    const result = await context.queryClient.ensureQueryData(serviceQuery(params.slug));
    if (!result) throw notFound();
    const s = result.service;
    return {
      title: s.seo_title || `${s.title} — Rudrabyte`,
      description: s.seo_description || s.short_description,
      image: s.hero_image,
    };
  },
  head: ({ loaderData, params }) =>
    loaderData
      ? seo({ ...loaderData, path: `/services/${params.slug}` })
      : { meta: [{ title: "Service — Rudrabyte" }, { name: "robots", content: "noindex" }] },
  component: ServicePage,
  notFoundComponent: PageNotFound,
  errorComponent: ({ reset }: ErrorComponentProps) => <PageError reset={reset} />,
});

function ServicePage() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(serviceQuery(slug));
  const { brand } = useSite().settings;

  useEffect(() => {
    track("service_viewed", { service: slug });
  }, [slug]);

  if (!data) return null;
  const { service: s, related, others } = data;
  const path = `/services/${s.slug}`;

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Service",
              name: s.title,
              description: s.short_description,
              url: pageUrl(path),
              provider: { "@id": `${pageUrl("/")}#organization` },
            },
            breadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: "Services", path: "/services" },
              { name: s.title, path },
            ]),
            ...(s.faqs.length
              ? [
                  {
                    "@type": "FAQPage",
                    mainEntity: s.faqs.map((f) => ({
                      "@type": "Question",
                      name: f.q,
                      acceptedAnswer: { "@type": "Answer", text: f.a },
                    })),
                  },
                ]
              : []),
          ],
        }}
      />

      <div className="border-b">
        <div className="container-page grid items-center gap-10 py-14 md:py-20 lg:grid-cols-2 lg:gap-16">
          <div className="reveal">
            <nav aria-label="Breadcrumb" className="text-muted-foreground mb-6 text-sm">
              <ol className="flex flex-wrap gap-2">
                <li>
                  <Link to="/" className="hover:text-foreground">
                    Home
                  </Link>
                  <span aria-hidden="true"> /</span>
                </li>
                <li>
                  <Link to="/services" className="hover:text-foreground">
                    Services
                  </Link>
                  <span aria-hidden="true"> /</span>
                </li>
                <li aria-current="page" className="text-foreground">
                  {s.title}
                </li>
              </ol>
            </nav>
            <SectionHeading
              level={1}
              eyebrow={s.is_primary ? "Primary service" : "Additional service"}
              title={s.title}
              description={s.short_description}
            />
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <SmartLink
                  href={s.cta_href || "#enquire"}
                  onClick={() => track("request_quote_clicked", { location: "service_hero" })}
                >
                  {s.cta_text || "Get a Quote"}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </SmartLink>
              </Button>
              <Button asChild size="lg" variant="outline">
                <a href="#included">What's included</a>
              </Button>
            </div>
          </div>
          {s.hero_image ? (
            <div className="overflow-hidden rounded-lg border shadow-sm">
              <Photo
                src={s.hero_image}
                alt={`Illustration for ${s.title}`}
                ratio="aspect-[4/3]"
                eager
              />
            </div>
          ) : null}
        </div>
      </div>

      <Section>
        <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <SectionHeading eyebrow="Overview" title={`What ${s.title} means for your business`} />
            <Markdown className="text-muted-foreground mt-6 leading-relaxed">
              {s.description}
            </Markdown>
          </div>
          {s.problems.length ? (
            <aside className="section-cream self-start rounded-lg border p-6">
              <h2 className="font-display text-lg font-semibold">Business challenges we solve</h2>
              <ul className="mt-4 space-y-3 text-sm">
                {s.problems.map((x) => (
                  <li key={x} className="flex gap-3">
                    <CircleAlert className="text-gold mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    <span>{x}</span>
                  </li>
                ))}
              </ul>
            </aside>
          ) : null}
        </div>
      </Section>

      {s.benefits.length ? (
        <div className="section-cream">
          <Section>
            <SectionHeading eyebrow="Benefits" title="What you gain" />
            <ul className="mt-10 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
              {s.benefits.map((b) => (
                <li key={b} className="border-gold-soft border-t-2 pt-4 font-medium">
                  {b}
                </li>
              ))}
            </ul>
          </Section>
        </div>
      ) : null}

      {s.features.length ? (
        <Section id="included">
          <SectionHeading eyebrow="What's included" title="Service features" />
          <ul className="mt-10 grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            {s.features.map((f) => (
              <li key={f} className="flex gap-3">
                <Check className="text-gold mt-1 size-4 shrink-0" aria-hidden="true" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
          {s.gallery.length ? (
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {s.gallery.map((src) => (
                <div key={src} className="bg-surface flex aspect-[4/3] rounded-lg border p-2">
                  <img src={src} alt="" loading="lazy" className="size-full object-contain" />
                </div>
              ))}
            </div>
          ) : null}
        </Section>
      ) : null}

      {s.process.length ? (
        <div className="section-cream">
          <Section>
            <SectionHeading eyebrow="Our process" title="How we work with you" />
            <ol className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
              {s.process.map((step, i) => (
                <li key={step.title} className="border-t pt-5">
                  <span className="text-gold font-display text-sm font-semibold">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="font-display mt-1 text-lg font-semibold">{step.title}</h3>
                  <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{step.text}</p>
                </li>
              ))}
            </ol>
          </Section>
        </div>
      ) : null}

      {brand.whyUs.length ? (
        <Section>
          <SectionHeading eyebrow="Why Rudrabyte" title={`Why choose ${brand.companyName}`} />
          <div className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {brand.whyUs.map((w) => (
              <div key={w.title} className="border-gold-soft border-t-2 pt-5">
                <h3 className="font-display text-lg font-semibold">{w.title}</h3>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{w.text}</p>
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      {related.length ? (
        <div className="section-cream">
          <Section>
            <SectionHeading eyebrow="Related work" title="Projects using this service" />
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => (
                <ProjectCard key={p.id} project={p} />
              ))}
            </div>
          </Section>
        </div>
      ) : null}

      {s.faqs.length ? (
        <Section>
          <div className="mx-auto max-w-3xl">
            <SectionHeading eyebrow="FAQ" title="Common questions" />
            <div className="mt-8">
              <FaqList faqs={s.faqs} />
            </div>
          </div>
        </Section>
      ) : null}

      <div className="section-cream" id="enquire">
        <Section>
          <div className="mx-auto max-w-3xl">
            <SectionHeading
              eyebrow="Get a quote"
              title={`Tell us about your ${s.title.toLowerCase()} project`}
              description="Share what you need and we'll reply with an honest view on scope, approach and timeline."
            />
            <div className="bg-card mt-8 rounded-lg border p-6 md:p-8">
              <ContactForm key={s.slug} defaultService={s.title} source="Service page" />
            </div>
          </div>
        </Section>
      </div>

      {others.length ? (
        <Section>
          <SectionHeading eyebrow="Related services" title="Other ways we can help" />
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {others.map((o) => (
              <li key={o.slug}>
                <Link
                  to="/services/$slug"
                  params={{ slug: o.slug }}
                  className="hover:border-border-strong group flex h-full items-center justify-between gap-3 rounded-lg border p-4 transition-colors"
                >
                  <span className="font-medium">{o.title}</span>
                  <ArrowRight
                    className="text-gold size-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </>
  );
}
