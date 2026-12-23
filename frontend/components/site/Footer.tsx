import { Link } from "@tanstack/react-router";
import { Linkedin, Instagram, Mail, MessageCircle, ArrowRight } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { SmartLink } from "@/components/cms/SmartLink";
import { useSite, whatsappHref } from "@/lib/cms/queries";
import { track, openConsentSettings } from "@/lib/analytics";
import { cn } from "@/lib/utils";

const heading = "font-display mb-4 text-xs tracking-[0.2em] uppercase";
const link = "text-muted-foreground hover:text-foreground";

export function Footer() {
  const { settings, services } = useSite();
  const { brand, footer, theme } = settings;
  const light = theme.footer === "Light";
  const visible = (l: { visible?: boolean; label: string; href: string }) =>
    l.visible !== false && l.label && l.href;

  const serviceColumn = (title: string, list: typeof services) =>
    list.length ? (
      <nav aria-label={title} className="text-sm">
        <h2 className={heading}>{title}</h2>
        <ul className="space-y-2">
          {list.map((s) => (
            <li key={s.slug}>
              <Link to="/services/$slug" params={{ slug: s.slug }} className={link}>
                {s.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    ) : null;

  return (
    <footer className={cn("mt-24", light ? "section-cream border-t" : "section-dark")}>
      {footer.ctaTitle ? (
        <div className="border-b">
          <div className="container-page flex flex-col items-start justify-between gap-5 py-10 md:flex-row md:items-center">
            <div>
              <p className="font-display text-xl font-semibold">{footer.ctaTitle}</p>
              <p className="text-muted-foreground mt-1 max-w-xl text-sm">{footer.ctaText}</p>
            </div>
            {footer.ctaLabel && footer.ctaHref ? (
              <Button asChild>
                <SmartLink
                  href={footer.ctaHref}
                  onClick={() => track("request_quote_clicked", { location: "footer" })}
                >
                  {footer.ctaLabel}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </SmartLink>
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.2fr]">
        <div>
          <Logo variant={light ? "light" : "dark"} size="lg" className="-ml-2" />
          <p className="text-muted-foreground mt-4 max-w-xs text-sm">{footer.description}</p>
          <div className="mt-5 flex gap-2">
            {brand.linkedin ? (
              <a
                href={brand.linkedin}
                target="_blank"
                rel="noreferrer noopener"
                aria-label={`${brand.companyName} on LinkedIn`}
                className="text-muted-foreground hover:text-gold inline-flex size-11 items-center justify-center rounded-md border transition-colors"
              >
                <Linkedin className="size-4" aria-hidden="true" />
              </a>
            ) : null}
            {brand.instagram ? (
              <a
                href={brand.instagram}
                target="_blank"
                rel="noreferrer noopener"
                aria-label={`${brand.companyName} on Instagram`}
                className="text-muted-foreground hover:text-gold inline-flex size-11 items-center justify-center rounded-md border transition-colors"
              >
                <Instagram className="size-4" aria-hidden="true" />
              </a>
            ) : null}
          </div>
        </div>

        {serviceColumn(
          "Services",
          services.filter((s) => s.is_primary),
        )}
        {serviceColumn(
          "More services",
          services.filter((s) => !s.is_primary),
        )}

        <nav aria-label="Company" className="text-sm">
          <h2 className={heading}>Company</h2>
          <ul className="space-y-2">
            {[...footer.companyLinks, ...footer.legalLinks].filter(visible).map((l) => (
              <li key={l.href}>
                <SmartLink href={l.href} className={link}>
                  {l.label}
                </SmartLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="text-sm">
          <h2 className={heading}>Get in touch</h2>
          <ul className="space-y-3">
            <li>
              <a
                href={`mailto:${brand.email}`}
                className={cn(link, "inline-flex items-center gap-2 leading-5 break-all")}
                onClick={() => track("email_clicked", { location: "footer" })}
              >
                <Mail className="size-4 shrink-0 self-center" aria-hidden="true" />
                <span>{brand.email}</span>
              </a>
            </li>
            <li>
              <a
                href={whatsappHref(brand.phone)}
                target="_blank"
                rel="noreferrer noopener"
                className={cn(link, "inline-flex items-center gap-2 leading-5")}
                onClick={() => track("whatsapp_clicked", { location: "footer" })}
              >
                <MessageCircle className="size-4 shrink-0 self-center" aria-hidden="true" />
                <span>{brand.phone}</span>
              </a>
            </li>
          </ul>
          <p className="text-muted-foreground mt-4 text-xs whitespace-pre-line">
            {brand.address || "Remote-first — we work with clients wherever they are."}
          </p>
        </div>
      </div>

      <div className="border-t">
        <div className="container-page text-muted-foreground flex flex-wrap items-center justify-between gap-3 py-6 text-xs">
          <p>
            © {new Date().getFullYear()} {footer.copyright}
          </p>
          <button
            type="button"
            onClick={openConsentSettings}
            className="hover:text-foreground transition-colors"
          >
            Analytics preferences
          </button>
          <p>{brand.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
