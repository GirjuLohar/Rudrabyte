import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
import { Section, SectionHeading } from "@/components/site/Section";
import { ProjectCard } from "@/components/cms/cards";
import { PageError, PageNotFound } from "@/components/cms/CmsPage";
import { JsonLd } from "@/components/cms/JsonLd";
import { Markdown } from "@/components/cms/Markdown";
import { Button } from "@/components/ui/button";
import { getProject } from "@backend/functions/cms.functions";
import { breadcrumbJsonLd, seo } from "@/lib/seo";

const projectQuery = (slug: string) =>
  queryOptions({ queryKey: ["project", slug], queryFn: () => getProject({ data: { slug } }) });

export const Route = createFileRoute("/projects/$slug")({
  loader: async ({ context, params }) => {
    const result = await context.queryClient.ensureQueryData(projectQuery(params.slug));
    if (!result) throw notFound();
    const p = result.project;
    return {
      title: p.seo_title || `${p.title} — Rudrabyte project`,
      description: p.seo_description || p.overview.slice(0, 160),
      image: p.main_image,
      // Demo content is never offered to search engines as real work.
      noindex: p.is_demo,
    };
  },
  head: ({ loaderData, params }) =>
    loaderData
      ? seo({ ...loaderData, path: `/projects/${params.slug}`, type: "article" })
      : { meta: [{ title: "Project — Rudrabyte" }, { name: "robots", content: "noindex" }] },
  component: ProjectPage,
  notFoundComponent: PageNotFound,
  errorComponent: ({ reset }: ErrorComponentProps) => <PageError reset={reset} />,
});

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-muted-foreground text-xs tracking-[0.15em] uppercase">{label}</dt>
      <dd className="mt-1 font-medium">{children}</dd>
    </div>
  );
}

function ProjectPage() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(projectQuery(slug));
  if (!data) return null;
  const { project: p, related } = data;
  const parts = [
    ["Objectives", p.objectives],
    ["The challenge", p.challenge],
    ["Strategy & process", p.strategy],
    ["The solution", p.solution],
    ["Outcome", p.outcome],
  ].filter(([, text]) => text?.trim()) as [string, string][];

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Projects", path: "/projects" },
          { name: p.title, path: `/projects/${p.slug}` },
        ])}
      />
      <div className="border-b">
        <div className="container-page py-14 md:py-20">
          <Link
            to="/projects"
            className="text-muted-foreground hover:text-foreground mb-6 inline-flex items-center gap-1.5 text-sm"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            All projects
          </Link>
          {p.is_demo ? (
            <p className="bg-foreground text-background mb-4 w-fit rounded-sm px-2 py-1 text-xs font-medium">
              Demo content — not a real client project
            </p>
          ) : null}
          <SectionHeading
            level={1}
            eyebrow={p.is_case_study ? "Case study" : (p.category ?? "Project")}
            title={p.title}
            description={p.overview}
          />
          <dl className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {p.client_name ? <Fact label="Client">{p.client_name}</Fact> : null}
            {p.industry ? <Fact label="Industry">{p.industry}</Fact> : null}
            {p.category ? <Fact label="Category">{p.category}</Fact> : null}
            {p.services.length ? <Fact label="Services">{p.services.join(", ")}</Fact> : null}
          </dl>
          {p.external_url ? (
            <Button asChild variant="outline" className="mt-8">
              <a href={p.external_url} target="_blank" rel="noreferrer noopener">
                Visit the live project
                <ExternalLink className="size-4" aria-hidden="true" />
              </a>
            </Button>
          ) : null}
        </div>
      </div>

      {p.main_image ? (
        <div className="section-cream">
          <div className="container-page py-10">
            <img
              src={p.main_image}
              alt={`${p.title} — main view`}
              fetchPriority="high"
              className="mx-auto h-auto max-h-[70vh] max-w-full rounded-lg border object-contain"
            />
          </div>
        </div>
      ) : null}

      {parts.length || p.technologies.length ? (
        <Section>
          <div className="grid gap-12 lg:grid-cols-[1fr_18rem]">
            <div className="max-w-3xl space-y-12">
              {parts.map(([title, text]) => (
                <section key={title}>
                  <h2 className="font-display text-2xl font-semibold">{title}</h2>
                  <Markdown className="text-muted-foreground mt-4 leading-relaxed">{text}</Markdown>
                </section>
              ))}
            </div>
            {p.technologies.length ? (
              <aside className="self-start rounded-lg border p-6">
                <h2 className="font-display font-semibold">Technologies &amp; tools</h2>
                <ul className="mt-4 flex flex-wrap gap-1.5 text-sm">
                  {p.technologies.map((t) => (
                    <li key={t} className="bg-surface rounded-sm border px-2 py-1">
                      {t}
                    </li>
                  ))}
                </ul>
              </aside>
            ) : null}
          </div>
        </Section>
      ) : null}

      {p.video_url ? (
        <Section className="pt-0 md:pt-0">
          <video
            controls
            preload="none"
            playsInline
            poster={p.main_image ?? undefined}
            className="mx-auto aspect-video w-full max-w-4xl rounded-lg border bg-black object-contain"
          >
            <source src={p.video_url} />
          </video>
        </Section>
      ) : null}

      {p.gallery.length ? (
        <div className="section-cream">
          <Section>
            <h2 className="font-display text-2xl font-semibold">Gallery</h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {p.gallery.map((src, i) => (
                <div key={src} className="bg-background flex rounded-lg border p-2">
                  <img
                    src={src}
                    alt={`${p.title} — image ${i + 1}`}
                    loading="lazy"
                    className="h-auto w-full object-contain"
                  />
                </div>
              ))}
            </div>
          </Section>
        </div>
      ) : null}

      {related.length ? (
        <Section>
          <SectionHeading eyebrow="More work" title="Related projects" />
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => (
              <ProjectCard key={r.id} project={r} />
            ))}
          </div>
        </Section>
      ) : null}

      <div className="section-dark">
        <div className="container-page py-16 text-center">
          <h2 className="font-display text-3xl font-semibold">Have a similar project in mind?</h2>
          <Button asChild size="lg" className="mt-6">
            <Link to="/quote">
              Get a Quote
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </>
  );
}
