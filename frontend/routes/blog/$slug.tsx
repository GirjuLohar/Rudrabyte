import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Link2, Linkedin, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Section, SectionHeading } from "@/components/site/Section";
import { PostCard, formatDate } from "@/components/cms/cards";
import { PageError, PageNotFound } from "@/components/cms/CmsPage";
import { JsonLd } from "@/components/cms/JsonLd";
import { Markdown } from "@/components/cms/Markdown";
import { Button } from "@/components/ui/button";
import { getPost } from "@backend/functions/cms.functions";
import { readingMinutes } from "@backend/shared/cms/types";
import { pageUrl, seo } from "@/lib/seo";

const postQuery = (slug: string) =>
  queryOptions({ queryKey: ["post", slug], queryFn: () => getPost({ data: { slug } }) });

export const Route = createFileRoute("/blog/$slug")({
  loader: async ({ context, params }) => {
    const result = await context.queryClient.ensureQueryData(postQuery(params.slug));
    if (!result) throw notFound();
    const p = result.post;
    return {
      title: p.seo_title || `${p.title} — Rudrabyte`,
      description: p.seo_description || p.excerpt,
      image: p.cover_image,
    };
  },
  head: ({ loaderData, params }) =>
    loaderData
      ? seo({ ...loaderData, path: `/blog/${params.slug}`, type: "article" })
      : { meta: [{ title: "Article — Rudrabyte" }, { name: "robots", content: "noindex" }] },
  component: PostPage,
  notFoundComponent: PageNotFound,
  errorComponent: ({ reset }: ErrorComponentProps) => <PageError reset={reset} />,
});

function Share({ title }: { title: string }) {
  const open = (build: (url: string) => string) => () =>
    window.open(build(encodeURIComponent(window.location.href)), "_blank", "noopener,noreferrer");
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-muted-foreground mr-1 text-sm">Share</span>
      <Button
        variant="outline"
        size="icon"
        aria-label="Share on LinkedIn"
        onClick={open((u) => `https://www.linkedin.com/sharing/share-offsite/?url=${u}`)}
      >
        <Linkedin className="size-4" aria-hidden="true" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        aria-label="Share on WhatsApp"
        onClick={open((u) => `https://wa.me/?text=${encodeURIComponent(title)}%20${u}`)}
      >
        <MessageCircle className="size-4" aria-hidden="true" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        aria-label="Copy link"
        onClick={() =>
          void navigator.clipboard
            .writeText(window.location.href)
            .then(() => toast.success("Link copied"))
        }
      >
        <Link2 className="size-4" aria-hidden="true" />
      </Button>
    </div>
  );
}

function PostPage() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(postQuery(slug));
  if (!data) return null;
  const { post: p, related } = data;

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: p.title,
          description: p.excerpt,
          datePublished: p.published_at,
          dateModified: p.updated_at,
          url: pageUrl(`/blog/${p.slug}`),
          ...(p.author ? { author: { "@type": "Person", name: p.author } } : {}),
          publisher: { "@id": `${pageUrl("/")}#organization` },
        }}
      />
      <article>
        <header className="border-b">
          <div className="container-page max-w-3xl py-14 md:py-20">
            <Link
              to="/blog"
              className="text-muted-foreground hover:text-foreground mb-6 inline-flex items-center gap-1.5 text-sm"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              All articles
            </Link>
            {p.category ? (
              <p className="text-gold font-display mb-4 text-xs tracking-[0.25em] uppercase">
                <Link to="/blog" search={{ category: p.category }}>
                  {p.category}
                </Link>
              </p>
            ) : null}
            <h1 className="font-display text-4xl leading-tight font-semibold text-balance sm:text-5xl">
              {p.title}
            </h1>
            <p className="text-muted-foreground mt-5 text-sm">
              {p.author ? `${p.author} · ` : ""}
              <time dateTime={p.published_at ?? undefined}>{formatDate(p.published_at)}</time>
              {" · "}
              {readingMinutes(p.content)} min read
            </p>
          </div>
        </header>

        <div className="container-page max-w-3xl py-12">
          {p.cover_image ? (
            <img
              src={p.cover_image}
              alt=""
              fetchPriority="high"
              className="mb-10 aspect-[16/9] w-full rounded-lg border object-cover"
            />
          ) : null}
          <Markdown className="text-foreground/90 text-lg leading-relaxed">{p.content}</Markdown>

          <footer className="mt-12 flex flex-col gap-6 border-t pt-8 sm:flex-row sm:items-center sm:justify-between">
            {p.tags.length ? (
              <ul className="flex flex-wrap gap-2 text-sm">
                {p.tags.map((t) => (
                  <li key={t}>
                    <Link
                      to="/blog"
                      search={{ tag: t }}
                      className="bg-surface hover:border-border-strong rounded-sm border px-2 py-1"
                    >
                      #{t}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <span />
            )}
            <Share title={p.title} />
          </footer>
        </div>
      </article>

      {related.length ? (
        <div className="section-cream">
          <Section>
            <SectionHeading eyebrow="Keep reading" title="Related articles" />
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((r) => (
                <PostCard key={r.id} post={r} />
              ))}
            </div>
          </Section>
        </div>
      ) : null}
    </>
  );
}
