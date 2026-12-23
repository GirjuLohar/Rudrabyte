import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { PageHero, Section, SectionHeading } from "@/components/site/Section";
import { ServiceCard } from "@/components/cms/cards";
import { PageError } from "@/components/cms/CmsPage";
import { Button } from "@/components/ui/button";
import { getServices } from "@backend/functions/cms.functions";
import { seo } from "@/lib/seo";

const servicesQuery = queryOptions({ queryKey: ["services"], queryFn: () => getServices() });

export const Route = createFileRoute("/services/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(servicesQuery),
  head: () =>
    seo({
      title: "Services — Rudrabyte",
      description:
        "Website development, full-stack web applications, HR services, digital marketing, video editing and graphic design — plus SaaS, AI automation, chatbots and portfolio websites.",
      path: "/services",
    }),
  component: Services,
  errorComponent: ({ reset }: ErrorComponentProps) => <PageError reset={reset} />,
  notFoundComponent: () => null,
});

function Services() {
  const { data: services } = useSuspenseQuery(servicesQuery);
  const primary = services.filter((s) => s.is_primary);
  const additional = services.filter((s) => !s.is_primary);
  return (
    <>
      <PageHero
        eyebrow="Services"
        title="Everything your business needs online, from one team"
        description="Six core services lead our work. Around them sit specialist services for software products, automation and portfolios."
      >
        <Button asChild size="lg">
          <Link to="/quote">
            Get a Quote
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </Button>
      </PageHero>

      <Section labelledBy="primary-services">
        <SectionHeading
          id="primary-services"
          eyebrow="Primary services"
          title="Our core services"
          description="The work most growing businesses need, delivered by people who talk to each other."
        />
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {primary.map((s) => (
            <ServiceCard key={s.id} service={s} />
          ))}
        </div>
        {!services.length ? (
          <p className="text-muted-foreground mt-8">Our services are being updated.</p>
        ) : null}
      </Section>

      {additional.length ? (
        <div className="section-cream">
          <Section labelledBy="additional-services">
            <SectionHeading
              id="additional-services"
              eyebrow="Additional services"
              title="More ways we can help"
              description="Specialist services for software products, automation and personal brands."
            />
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {additional.map((s) => (
                <ServiceCard key={s.id} service={s} image={false} />
              ))}
            </div>
          </Section>
        </div>
      ) : null}
    </>
  );
}
