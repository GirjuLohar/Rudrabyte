import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { PageHero, Section } from "@/components/site/Section";
import { PageError } from "@/components/cms/CmsPage";
import { JsonLd } from "@/components/cms/JsonLd";
import { FaqList } from "@/components/cms/SectionRenderer";
import { Button } from "@/components/ui/button";
import { getFaqs } from "@backend/functions/cms.functions";
import { seo } from "@/lib/seo";

const faqsQuery = queryOptions({ queryKey: ["faqs"], queryFn: () => getFaqs() });

export const Route = createFileRoute("/faqs")({
  loader: ({ context }) => context.queryClient.ensureQueryData(faqsQuery),
  head: () =>
    seo({
      title: "FAQs — Rudrabyte",
      description:
        "Answers to common questions about working with Rudrabyte: starting a project, pricing, timelines and support.",
      path: "/faqs",
    }),
  component: Faqs,
  errorComponent: ({ reset }: ErrorComponentProps) => <PageError reset={reset} />,
  notFoundComponent: () => null,
});

function Faqs() {
  const { data: faqs } = useSuspenseQuery(faqsQuery);
  const groups = [...new Set(faqs.map((f) => f.category || "General"))];
  return (
    <>
      {faqs.length ? (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs.map((f) => ({
              "@type": "Question",
              name: f.question,
              acceptedAnswer: { "@type": "Answer", text: f.answer },
            })),
          }}
        />
      ) : null}
      <PageHero
        eyebrow="FAQs"
        title="Questions, answered plainly"
        description="If yours isn't here, ask us directly — we're happy to help."
      />
      <Section>
        <div className="mx-auto max-w-3xl space-y-12">
          {groups.map((g) => (
            <section key={g}>
              {groups.length > 1 ? (
                <h2 className="font-display mb-4 text-xl font-semibold">{g}</h2>
              ) : null}
              <FaqList
                faqs={faqs
                  .filter((f) => (f.category || "General") === g)
                  .map((f) => ({ q: f.question, a: f.answer }))}
              />
            </section>
          ))}
          {!faqs.length ? (
            <p className="text-muted-foreground text-center">No questions published yet.</p>
          ) : null}
          <div className="text-center">
            <Button asChild>
              <Link to="/contact">Ask us a question</Link>
            </Button>
          </div>
        </div>
      </Section>
    </>
  );
}
