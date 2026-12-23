import { createFileRoute } from "@tanstack/react-router";
import { PageHero, Section } from "@/components/site/Section";
import { mailtoLink, site } from "@backend/shared/site";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/terms")({
  head: () =>
    seo({
      title: "Terms of use — Rudrabyte",
      description: "The terms that apply to using the Rudrabyte website and submitting an enquiry.",
      path: "/terms",
    }),
  component: Terms,
});

function Terms() {
  return (
    <>
      <PageHero
        eyebrow="Legal"
        title="Terms of use"
        description="These terms cover use of this website. They are not a services agreement — project work is governed by a separate written scope and agreement. Please have the business review this page before relying on it."
      />

      <Section className="pt-0">
        <div className="text-muted-foreground max-w-3xl space-y-8 text-sm leading-relaxed">
          <section>
            <h2 className="font-display text-foreground text-xl font-semibold">Using this site</h2>
            <p className="mt-3">
              You may browse and share this website freely. You may not attempt to disrupt it, probe
              it for vulnerabilities, scrape it at scale, or submit automated or fraudulent
              enquiries.
            </p>
          </section>

          <section>
            <h2 className="font-display text-foreground text-xl font-semibold">Enquiries</h2>
            <p className="mt-3">
              Submitting the contact form starts a conversation — it does not create a contract,
              reserve capacity, or commit either party to anything. Any pricing discussed before a
              written scope is indicative only.
            </p>
          </section>

          <section>
            <h2 className="font-display text-foreground text-xl font-semibold">
              Content and intellectual property
            </h2>
            <p className="mt-3">
              The Rudrabyte name, logo and the content of this website belong to Rudrabyte unless
              stated otherwise. Ownership of work produced for a client is defined in that project's
              agreement.
            </p>
          </section>

          <section>
            <h2 className="font-display text-foreground text-xl font-semibold">
              Accuracy and availability
            </h2>
            <p className="mt-3">
              We keep this site accurate and current, but descriptions of services are general and
              may change. We don't guarantee uninterrupted availability.
            </p>
          </section>

          <section>
            <h2 className="font-display text-foreground text-xl font-semibold">
              Third-party links
            </h2>
            <p className="mt-3">
              Links to external sites, including our LinkedIn and Instagram profiles, are provided
              for convenience. We aren't responsible for their content or policies.
            </p>
          </section>

          <section>
            <h2 className="font-display text-foreground text-xl font-semibold">
              Changes and contact
            </h2>
            <p className="mt-3">
              We may update these terms as the business evolves. Questions? Email{" "}
              <a className="text-gold underline" href={mailtoLink}>
                {site.email}
              </a>
              .
            </p>
          </section>
        </div>
      </Section>
    </>
  );
}
