import { createFileRoute } from "@tanstack/react-router";
import { PageHero, Section } from "@/components/site/Section";
import { Button } from "@/components/ui/button";
import { mailtoLink, site } from "@backend/shared/site";
import { seo } from "@/lib/seo";
import { openConsentSettings } from "@/lib/analytics";

export const Route = createFileRoute("/privacy")({
  head: () =>
    seo({
      title: "Privacy policy — Rudrabyte",
      description:
        "How Rudrabyte collects, uses and protects the information you share through our website and contact form.",
      path: "/privacy",
      socialTitle: "Privacy policy — Rudrabyte",
      socialDescription: "What we collect, why we collect it, and how to have it removed.",
    }),
  component: Privacy,
});

function Privacy() {
  return (
    <>
      <PageHero
        eyebrow="Legal"
        title="Privacy policy"
        description="This policy explains what we collect and why. It is written in plain language and should be reviewed by the business before being relied upon as legal advice."
      />

      <Section className="pt-0">
        <div className="prose-rb text-muted-foreground max-w-3xl space-y-8 text-sm leading-relaxed">
          <section>
            <h2 className="font-display text-foreground text-xl font-semibold">What we collect</h2>
            <p className="mt-3">
              When you submit our contact form we collect the details you enter: your name, optional
              company, email address, optional phone number, the service you're interested in, your
              message, and your answers about budget, project type, preferred contact method,
              timeline and how you found us. We also store a one-way hashed form of your IP address
              purely to limit spam and abuse.
            </p>
          </section>

          <section>
            <h2 className="font-display text-foreground text-xl font-semibold">
              Why we collect it
            </h2>
            <p className="mt-3">
              Solely to respond to your enquiry, prepare a proposal, and keep a record of our
              conversation. We do not sell your information, and we do not add you to marketing
              lists without your explicit request.
            </p>
          </section>

          <section>
            <h2 className="font-display text-foreground text-xl font-semibold">
              Analytics, cookies and local storage
            </h2>
            <p className="mt-3">
              Analytics are optional and off by default. Nothing is loaded until you accept the
              analytics banner, and the entire site works if you decline. If you accept, we may
              load:
            </p>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>
                <strong className="text-foreground">Google Analytics</strong> — aggregate usage such
                as pages viewed, buttons clicked and how far down a page people scroll. IP addresses
                are anonymised and advertising signals are switched off.
              </li>
              <li>
                <strong className="text-foreground">Microsoft Clarity</strong> — aggregate
                interaction data that helps us see where the site is confusing.
              </li>
            </ul>
            <p className="mt-3">
              These tools set their own cookies and browser storage once loaded. We never send your
              name, email address, phone number or message content to them. Your consent choice
              itself is kept in your browser's local storage only — it is not sent to us.
            </p>
            <div className="mt-4">
              <Button variant="outline" size="sm" onClick={openConsentSettings}>
                Change my analytics choice
              </Button>
            </div>
          </section>

          <section>
            <h2 className="font-display text-foreground text-xl font-semibold">Third parties</h2>
            <p className="mt-3">
              We use a managed cloud database and hosting provider to run this site and store
              enquiries, an email delivery service to send notifications and confirmations, and —
              only with your consent — Google Analytics and Microsoft Clarity. Each processes data
              under its own privacy terms.
            </p>
          </section>

          <section>
            <h2 className="font-display text-foreground text-xl font-semibold">
              Retention and your rights
            </h2>
            <p className="mt-3">
              We keep enquiries for as long as they're commercially relevant. You can ask us at any
              time to tell you what we hold about you, correct it, or delete it — email{" "}
              <a className="text-gold underline" href={mailtoLink}>
                {site.email}
              </a>{" "}
              and we'll action it.
            </p>
          </section>

          <section>
            <h2 className="font-display text-foreground text-xl font-semibold">Security</h2>
            <p className="mt-3">
              The site is served over HTTPS. Enquiry data is stored in an access-controlled
              database, administrative access requires authentication, and sensitive actions are
              logged. No system is perfectly secure, but we design for least privilege and keep
              credentials server-side only.
            </p>
          </section>

          <section>
            <h2 className="font-display text-foreground text-xl font-semibold">Contact</h2>
            <p className="mt-3">
              Questions about this policy? Email{" "}
              <a className="text-gold underline" href={mailtoLink}>
                {site.email}
              </a>
              . Rudrabyte is a remote-first business and does not operate a public office.
            </p>
          </section>
        </div>
      </Section>
    </>
  );
}
