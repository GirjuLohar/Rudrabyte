import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { PageHero, Section } from "@/components/site/Section";
import { ProjectCard } from "@/components/cms/cards";
import { PageError } from "@/components/cms/CmsPage";
import { Button } from "@/components/ui/button";
import { projectsQuery } from "@/lib/cms/queries";
import { seo } from "@/lib/seo";
import { track, useScrollDepth } from "@/lib/analytics";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/projects/")({
  validateSearch: (search: Record<string, unknown>): { category?: string } =>
    typeof search["category"] === "string" && search["category"]
      ? { category: search["category"] }
      : {},
  loader: ({ context }) => context.queryClient.ensureQueryData(projectsQuery),
  head: () =>
    seo({
      title: "Projects — Rudrabyte",
      description:
        "Websites, web applications, marketing campaigns, video and design work by Rudrabyte.",
      path: "/projects",
    }),
  component: Projects,
  errorComponent: ({ reset }: ErrorComponentProps) => <PageError reset={reset} />,
  notFoundComponent: () => null,
});

function Projects() {
  const { data: projects } = useSuspenseQuery(projectsQuery);
  const { category } = Route.useSearch();
  useScrollDepth("projects");
  useEffect(() => {
    track("portfolio_viewed");
  }, []);
  const categories = [...new Set(projects.map((p) => p.category).filter(Boolean))] as string[];
  const shown = category ? projects.filter((p) => p.category === category) : projects;
  const chip = (active: boolean) =>
    cn(
      "rounded-full border px-4 py-2 text-sm transition-colors",
      active ? "bg-primary text-primary-foreground border-primary" : "hover:border-border-strong",
    );

  return (
    <>
      <PageHero
        eyebrow="Projects"
        title="Work we've delivered"
        description="A growing record of websites, applications, campaigns and creative work. We only show real projects, with the client's permission."
      />
      <Section>
        {projects.length ? (
          <>
            {categories.length > 1 ? (
              <nav aria-label="Filter projects by category" className="mb-10 flex flex-wrap gap-2">
                <Link to="/projects" className={chip(!category)}>
                  All
                </Link>
                {categories.map((c) => (
                  <Link
                    key={c}
                    to="/projects"
                    search={{ category: c }}
                    className={chip(category === c)}
                  >
                    {c}
                  </Link>
                ))}
              </nav>
            ) : null}
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((p) => (
                <div
                  key={p.id}
                  onClick={() => track("portfolio_project_clicked", { project: p.slug })}
                >
                  <ProjectCard project={p} />
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="section-cream mx-auto max-w-2xl rounded-lg border p-10 text-center">
            <h2 className="font-display text-2xl font-semibold">Projects are on their way</h2>
            <p className="text-muted-foreground mt-3">
              We're preparing our first published projects and won't fill this page with invented
              work. In the meantime, tell us about yours.
            </p>
            <Button asChild className="mt-6">
              <Link to="/quote">Get a Quote</Link>
            </Button>
          </div>
        )}
      </Section>
    </>
  );
}
