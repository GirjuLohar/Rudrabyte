import { useEffect, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowRight, ChevronDown, Menu, X, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/site/Logo";
import { SmartLink } from "@/components/cms/SmartLink";
import { useSite, whatsappHref } from "@/lib/cms/queries";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/utils";

export function Navbar() {
  const { settings, services } = useSite();
  const { navigation, brand, theme } = settings;
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLLIElement>(null);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const links = navigation.items.filter((l) => l.visible !== false && l.label && l.href);
  const primary = services.filter((s) => s.is_primary);
  const additional = services.filter((s) => !s.is_primary);
  const dark = theme.header === "Dark";

  const isActive = (to: string) => (to === "/" ? pathname === "/" : pathname.startsWith(to));

  useEffect(() => {
    setOpen(false);
    setMenu(false);
  }, [pathname]);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (
        e instanceof KeyboardEvent
          ? e.key === "Escape"
          : !menuRef.current?.contains(e.target as Node)
      )
        setMenu(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [menu]);

  const linkClass = (to: string) =>
    cn(
      "rounded-md px-3 py-2 text-sm transition-colors",
      isActive(to)
        ? "text-gold font-semibold underline decoration-gold decoration-2 underline-offset-8"
        : "text-muted-foreground hover:text-foreground",
    );

  const serviceList = (title: string, list: typeof services) =>
    list.length ? (
      <div>
        <p className="text-gold font-display mb-2 text-xs tracking-[0.2em] uppercase">{title}</p>
        <ul className="space-y-0.5">
          {list.map((s) => (
            <li key={s.slug}>
              <Link
                to="/services/$slug"
                params={{ slug: s.slug }}
                className="hover:bg-surface block rounded-md px-2 py-1.5 text-sm"
              >
                {s.title}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    ) : null;

  return (
    <header
      className={cn(
        "z-50 border-b",
        dark ? "section-dark" : "bg-background/95 backdrop-blur-sm",
        navigation.sticky !== false && "sticky top-0",
      )}
    >
      <nav
        aria-label="Primary"
        className="container-page flex h-20 items-center justify-between gap-4 md:h-24"
      >
        <Logo variant={dark ? "dark" : "light"} />

        <ul className="hidden items-center gap-1 lg:flex">
          {links.map((l) =>
            l.href === "/services" && services.length ? (
              <li key={l.href} ref={menuRef} className="relative flex items-center">
                <SmartLink
                  href={l.href}
                  className={cn(linkClass(l.href), "pr-1")}
                  aria-current={isActive(l.href) ? "page" : undefined}
                >
                  {l.label}
                </SmartLink>
                <button
                  type="button"
                  aria-label="Show all services"
                  aria-expanded={menu}
                  aria-controls="services-menu"
                  onClick={() => setMenu((v) => !v)}
                  className="text-muted-foreground hover:text-foreground inline-flex size-8 items-center justify-center rounded-md"
                >
                  <ChevronDown
                    className={cn("size-4 transition-transform", menu && "rotate-180")}
                    aria-hidden="true"
                  />
                </button>
                {menu ? (
                  <div
                    id="services-menu"
                    className="bg-popover text-popover-foreground absolute top-full left-0 mt-2 grid w-[32rem] grid-cols-2 gap-6 rounded-lg border p-5 shadow-lg"
                  >
                    {serviceList("Primary services", primary)}
                    {serviceList("Additional services", additional)}
                  </div>
                ) : null}
              </li>
            ) : (
              <li key={l.href}>
                <SmartLink
                  href={l.href}
                  className={linkClass(l.href)}
                  aria-current={isActive(l.href) ? "page" : undefined}
                >
                  {l.label}
                </SmartLink>
              </li>
            ),
          )}
        </ul>

        <div className="hidden items-center gap-2 lg:flex">
          <Button asChild variant="ghost" size="sm">
            <a
              href={whatsappHref(brand.phone)}
              target="_blank"
              rel="noreferrer noopener"
              onClick={() => track("whatsapp_clicked", { location: "navbar" })}
            >
              <MessageCircle aria-hidden="true" />
              WhatsApp
            </a>
          </Button>
          {navigation.ctaLabel && navigation.ctaHref ? (
            <Button asChild size="sm">
              <SmartLink
                href={navigation.ctaHref}
                onClick={() => track("request_quote_clicked", { location: "navbar" })}
              >
                {navigation.ctaLabel}
                <ArrowRight className="size-4" aria-hidden="true" />
              </SmartLink>
            </Button>
          ) : null}
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="min-h-11 min-w-11 lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </Button>
      </nav>

      {open ? (
        <div className="max-h-[calc(100dvh-5rem)] overflow-y-auto border-t lg:hidden">
          <ul className="container-page flex flex-col py-2">
            {links.map((l) => (
              <li key={l.href}>
                <SmartLink
                  href={l.href}
                  className={cn(
                    "block rounded-md px-2 py-3 text-base",
                    isActive(l.href)
                      ? "text-gold font-semibold underline decoration-gold decoration-2 underline-offset-4"
                      : "text-foreground",
                  )}
                  aria-current={isActive(l.href) ? "page" : undefined}
                >
                  {l.label}
                </SmartLink>
                {l.href === "/services" && services.length ? (
                  <details className="px-2 pb-2">
                    <summary className="text-muted-foreground cursor-pointer py-2 text-sm">
                      All services
                    </summary>
                    <div className="grid gap-4 pt-2 sm:grid-cols-2">
                      {serviceList("Primary services", primary)}
                      {serviceList("Additional services", additional)}
                    </div>
                  </details>
                ) : null}
              </li>
            ))}
            <li className="flex flex-col gap-2 py-3">
              {navigation.ctaLabel && navigation.ctaHref ? (
                <Button asChild>
                  <SmartLink href={navigation.ctaHref}>
                    {navigation.ctaLabel}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </SmartLink>
                </Button>
              ) : null}
              <Button asChild variant="outline">
                <a
                  href={whatsappHref(brand.phone)}
                  target="_blank"
                  rel="noreferrer noopener"
                  onClick={() => track("whatsapp_clicked", { location: "mobile_nav" })}
                >
                  <MessageCircle aria-hidden="true" />
                  Chat on WhatsApp
                </a>
              </Button>
            </li>
          </ul>
        </div>
      ) : null}
    </header>
  );
}
