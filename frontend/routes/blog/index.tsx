import {
  createFileRoute,
  Link,
  useNavigate,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { PageHero, Section } from "@/components/site/Section";
import { PostCard } from "@/components/cms/cards";
import { PageError } from "@/components/cms/CmsPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getPosts } from "@backend/functions/cms.functions";
import { seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

type BlogSearch = { q?: string; category?: string; tag?: string; page?: number };

const postsQuery = (search: BlogSearch) =>
  queryOptions({ queryKey: ["posts", search], queryFn: () => getPosts({ data: search }) });

export const Route = createFileRoute("/blog/")({
  validateSearch: (search: Record<string, unknown>): BlogSearch => {
    const text = (k: string) =>
      typeof search[k] === "string" && search[k] ? { [k]: (search[k] as string).slice(0, 80) } : {};
    const page = Math.floor(Number(search["page"]));
    return {
      ...text("q"),
      ...text("category"),
      ...text("tag"),
      ...(page > 1 && page <= 500 ? { page } : {}),
    };
  },
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(postsQuery(deps)),
  head: () =>
    seo({
      title: "Blog — Rudrabyte",
      description:
        "Practical articles from Rudrabyte on websites, web applications, hiring, marketing, video and design.",
      path: "/blog",
    }),
  component: Blog,
  errorComponent: ({ reset }: ErrorComponentProps) => <PageError reset={reset} />,
  notFoundComponent: () => null,
});

function Blog() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/blog/" });
  const { data } = useSuspenseQuery(postsQuery(search));
  const page = search.page ?? 1;
  const pages = Math.max(1, Math.ceil(data.total / data.pageSize));
  const filtered = Boolean(search.q || search.category || search.tag);
  const chip = (active: boolean) =>
    cn(
      "rounded-full border px-4 py-2 text-sm transition-colors",
      active ? "bg-primary text-primary-foreground border-primary" : "hover:border-border-strong",
    );

  return (
    <>
      <PageHero
        eyebrow="Blog"
        title="Ideas and practical guides"
        description="Notes from our work on websites, software, hiring, marketing, video and design."
      />
      <Section>
        <div className="mb-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <nav aria-label="Filter articles by category" className="flex flex-wrap gap-2">
            <Link to="/blog" className={chip(!search.category)}>
              All
            </Link>
            {data.categories.map((c) => (
              <Link
                key={c}
                to="/blog"
                search={{ category: c }}
                className={chip(search.category === c)}
              >
                {c}
              </Link>
            ))}
          </nav>
          <form
            role="search"
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
              void navigate({ to: ".", search: q ? { q } : {} });
            }}
          >
            <label htmlFor="blog-search" className="sr-only">
              Search articles
            </label>
            <Input
              id="blog-search"
              name="q"
              type="search"
              defaultValue={search.q ?? ""}
              placeholder="Search articles"
              className="w-full lg:w-64"
            />
            <Button type="submit" variant="outline" aria-label="Search">
              <Search className="size-4" aria-hidden="true" />
            </Button>
          </form>
        </div>

        {search.tag ? (
          <p className="text-muted-foreground mb-6 text-sm">
            Articles tagged “{search.tag}” ·{" "}
            <Link to="/blog" className="text-gold underline underline-offset-4">
              clear
            </Link>
          </p>
        ) : null}

        {data.posts.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.posts.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
          </div>
        ) : (
          <div className="section-cream mx-auto max-w-2xl rounded-lg border p-10 text-center">
            <h2 className="font-display text-2xl font-semibold">
              {filtered ? "No articles match your search" : "No articles published yet"}
            </h2>
            <p className="text-muted-foreground mt-3">
              {filtered
                ? "Try a different word or category."
                : "Our first articles are on their way."}
            </p>
            {filtered ? (
              <Button asChild variant="outline" className="mt-6">
                <Link to="/blog">Show all articles</Link>
              </Button>
            ) : null}
          </div>
        )}

        {pages > 1 ? (
          <nav aria-label="Pages" className="mt-12 flex items-center justify-center gap-4 text-sm">
            {page > 1 ? (
              <Link
                to="/blog"
                search={(prev) => ({ ...prev, page: page - 1 })}
                className="hover:text-gold font-medium"
              >
                ← Newer
              </Link>
            ) : null}
            <span className="text-muted-foreground">
              Page {page} of {pages}
            </span>
            {page < pages ? (
              <Link
                to="/blog"
                search={(prev) => ({ ...prev, page: page + 1 })}
                className="hover:text-gold font-medium"
              >
                Older →
              </Link>
            ) : null}
          </nav>
        ) : null}
      </Section>
    </>
  );
}
