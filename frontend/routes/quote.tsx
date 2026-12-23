import { createFileRoute } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { PageHero, Section } from "@/components/site/Section";
import { ContactForm } from "@/components/site/ContactForm";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/quote")({
  validateSearch: (search: Record<string, unknown>): { service?: string } =>
    typeof search["service"] === "string" && search["service"]
      ? { service: search["service"].slice(0, 120) }
      : {},
  head: () =>
    seo({
      title: "Get a quote — Rudrabyte",
      description:
        "Tell Rudrabyte about your project — the service you need, your budget range and timeline — and receive a clear written quote.",
      path: "/quote",
    }),
  component: Quote,
});

const steps = [
  "Tell us what you need — a few sentences is enough.",
  "We reply with questions if anything is unclear.",
  "You receive a written scope, approach, timeline and price.",
];

function Quote() {
  const { service } = Route.useSearch();
  return (
    <>
      <PageHero
        eyebrow="Get a quote"
        title="Tell us about your project"
        description="Share what you're planning and we'll come back with an honest view on scope, approach and cost. No obligation."
      />
      <Section>
        <div className="grid gap-12 lg:grid-cols-[1fr_20rem]">
          <div className="bg-card rounded-lg border p-6 md:p-8">
            <ContactForm defaultService={service} source="Quote request" />
          </div>
          <aside className="section-cream self-start rounded-lg border p-6">
            <h2 className="font-display text-lg font-semibold">What happens next</h2>
            <ol className="mt-4 space-y-3 text-sm">
              {steps.map((s) => (
                <li key={s} className="flex gap-3">
                  <Check className="text-gold mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>{s}</span>
                </li>
              ))}
            </ol>
            <p className="text-muted-foreground mt-5 text-xs">
              Your details are used only to reply to this enquiry. See our privacy page for more.
            </p>
          </aside>
        </div>
      </Section>
    </>
  );
}
