import { createFileRoute } from "@tanstack/react-router";
import { Mail, MessageCircle, Phone, Clock } from "lucide-react";
import { PageHero, Section } from "@/components/site/Section";
import { ContactForm } from "@/components/site/ContactForm";
import { mailtoLink, site, whatsappLink } from "@backend/shared/site";
import { track } from "@/lib/analytics";
import { seo } from "@/lib/seo";

type ContactSearch = { service?: string };

export const Route = createFileRoute("/contact")({
  validateSearch: (search: Record<string, unknown>): ContactSearch => {
    const service = typeof search["service"] === "string" ? search["service"] : undefined;
    return service ? { service } : {};
  },
  head: () =>
    seo({
      title: "Contact Rudrabyte — request a quote",
      description:
        "Contact Rudrabyte about websites, web applications, HR support, marketing, video or design and get an honest reply with scope, approach and timeline.",
      path: "/contact",
      socialTitle: "Contact Rudrabyte",
      socialDescription: "Request a quote or start a conversation with the Rudrabyte team.",
    }),
  component: Contact,
});

function Contact() {
  const { service } = Route.useSearch();

  return (
    <>
      <PageHero
        eyebrow="Contact"
        title={
          <>
            Tell us what you're <span className="text-gradient-gold">building</span>
          </>
        }
        description="Share as much or as little as you have. We'll reply with honest thoughts on fit, approach and what it would take."
      />

      <Section className="pt-0">
        <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
          <ContactForm {...(service ? { defaultService: service } : {})} />

          <aside className="space-y-4">
            <div className="bg-card rounded-xl border p-6">
              <h2 className="font-display text-lg font-semibold">Direct channels</h2>
              <ul className="mt-5 space-y-4 text-sm">
                <li>
                  <a
                    href={whatsappLink()}
                    target="_blank"
                    rel="noreferrer noopener"
                    onClick={() => track("whatsapp_clicked", { location: "contact_page" })}
                    className="hover:text-gold flex items-start gap-3 transition-colors"
                  >
                    <MessageCircle className="text-gold mt-0.5 size-4" aria-hidden="true" />
                    <span>
                      <span className="block font-medium">WhatsApp</span>
                      <span className="text-muted-foreground">{site.phone}</span>
                    </span>
                  </a>
                </li>
                <li>
                  <a
                    href={mailtoLink}
                    onClick={() => track("email_clicked", { location: "contact_page" })}
                    className="hover:text-gold flex items-start gap-3 transition-colors"
                  >
                    <Mail className="text-gold mt-0.5 size-4" aria-hidden="true" />
                    <span>
                      <span className="block font-medium">Email</span>
                      <span className="text-muted-foreground">{site.email}</span>
                    </span>
                  </a>
                </li>
                <li>
                  <a
                    href={`tel:${site.phone.replace(/\s/g, "")}`}
                    onClick={() => track("phone_clicked", { location: "contact_page" })}
                    className="hover:text-gold flex items-start gap-3 transition-colors"
                  >
                    <Phone className="text-gold mt-0.5 size-4" aria-hidden="true" />
                    <span>
                      <span className="block font-medium">Phone</span>
                      <span className="text-muted-foreground">{site.phone}</span>
                    </span>
                  </a>
                </li>
              </ul>
            </div>

            <div className="bg-card rounded-xl border p-6">
              <h2 className="font-display flex items-center gap-2 text-lg font-semibold">
                <Clock className="text-gold size-4" aria-hidden="true" />
                Response time
              </h2>
              <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
                We aim to reply to every enquiry within one business day. We're a remote-first team,
                so there's no office to visit — everything runs over calls, email and WhatsApp.
              </p>
            </div>

            <div className="bg-card rounded-xl border p-6">
              <h2 className="font-display text-lg font-semibold">Your information</h2>
              <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
                What you send is stored securely and used only to respond to your enquiry. We never
                sell or share it. See our privacy policy for details.
              </p>
            </div>
          </aside>
        </div>
      </Section>
    </>
  );
}
