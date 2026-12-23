import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { PageHero, Section } from "@/components/site/Section";
import { ProjectCard } from "@/components/cms/cards";
import { PageError } from "@/components/cms/CmsPage";
import { Button } from "@/components/ui/button";
import { seo } from "@/lib/seo";
import { projectsQuery } from "@/lib/cms/queries";

export const Route = createFileRoute("/case-studies")({
  loader: ({ context }) => context.queryClient.ensureQueryData(projectsQuery),
  head: () =>
    seo({
      title: "Case studies — Rudrabyte",
      description:
        "In-depth accounts of Rudrabyte projects: the problem, the objectives, the strategy and the solution.",
      path: "/case-studies",
    }),
  component: CaseStudies,
  errorComponent: ({ reset }: ErrorComponentProps) => <PageError reset={reset} />,
  notFoundComponent: () => null,
});

function CaseStudies() {
  const { data } = useSuspenseQuery(projectsQuery);
  const studies = data.filter((p) => p.is_case_study);
  return (
    <>
      <PageHero
        eyebrow="Case studies"
        title="How the work was done"
        description="Projects told in depth — the problem, the objectives, the approach and what was delivered. Outcomes are only stated when they're verified."
      />
      <Section>
        {studies.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {studies.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        ) : (
          <div className="section-cream mx-auto max-w-2xl rounded-lg border p-10 text-center">
            <h2 className="font-display text-2xl font-semibold">Case studies are being written</h2>
            <p className="text-muted-foreground mt-3">
              We publish a case study only when the project is real and the client has agreed.
            </p>
            <Button asChild className="mt-6">
              <Link to="/quote">Start your project</Link>
            </Button>
          </div>
        )}
      </Section>
    </>
  );
}
