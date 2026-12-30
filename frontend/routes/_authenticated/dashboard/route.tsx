import { createFileRoute, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { logoutSession } from "@backend/functions/auth.functions";
import { logAuthEvent } from "@backend/functions/admin.functions";
import { hasSupabaseClientEnv } from "@/lib/auth-client";
import { useInactivityLogout } from "@/hooks/use-inactivity-logout";
import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  PanelsTopLeft,
  Briefcase,
  FolderKanban,
  BookOpenCheck,
  Newspaper,
  Quote,
  UserRound,
  Building2,
  Tag,
  CircleHelp,
  Images,
  Store,
  Navigation,
  PanelBottom,
  Palette,
  Search,
  SlidersHorizontal,
  ShieldCheck,
  History,
  ExternalLink,
  type LucideIcon,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { SmartLink } from "@/components/cms/SmartLink";
import { getMe } from "@backend/functions/cms.functions";
import {
  ADMIN_ROLES,
  ALL_ROLES,
  CONTENT_ROLES,
  LEAD_ROLES,
  PROJECT_ROLES,
  SUPER_ROLES,
  canAccess,
  getCollection,
  type Role,
} from "@backend/shared/cms/schema";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [{ title: "Dashboard — Rudrabyte" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: DashboardLayout,
});

type NavItem = { to: string; label: string; icon: LucideIcon; roles: readonly Role[] };
const content = (key: string, icon: LucideIcon): NavItem => {
  const c = getCollection(key)!;
  return { to: `/dashboard/content/${key}`, label: c.label, icon, roles: c.roles };
};
const setting = (key: string, label: string, icon: LucideIcon): NavItem => ({
  to: `/dashboard/site/${key}`,
  label,
  icon,
  roles: ADMIN_ROLES,
});

/** Every admin module. A new module is one more line here plus its route file. */
const navGroups: { title: string; items: NavItem[] }[] = [
  {
    title: "",
    items: [
      { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ALL_ROLES },
      { to: "/dashboard/leads", label: "Enquiries & CRM", icon: Users, roles: LEAD_ROLES },
    ],
  },
  {
    title: "Website",
    items: [
      {
        to: "/dashboard/pages",
        label: "Pages & builder",
        icon: PanelsTopLeft,
        roles: CONTENT_ROLES,
      },
      content("services", Briefcase),
      content("projects", FolderKanban),
      content("case-studies", BookOpenCheck),
      content("posts", Newspaper),
      content("testimonials", Quote),
      content("team", UserRound),
      content("logos", Building2),
      content("pricing", Tag),
      content("faqs", CircleHelp),
      { to: "/dashboard/media", label: "Media library", icon: Images, roles: PROJECT_ROLES },
    ],
  },
  {
    title: "Site settings",
    items: [
      setting("brand", "Business details", Store),
      setting("navigation", "Navigation", Navigation),
      setting("footer", "Footer", PanelBottom),
      setting("theme", "Theme designer", Palette),
      setting("seo", "SEO settings", Search),
      setting("crm", "CRM preferences", SlidersHorizontal),
    ],
  },
  {
    title: "Administration",
    items: [
      { to: "/dashboard/users", label: "Users & roles", icon: ShieldCheck, roles: SUPER_ROLES },
      { to: "/dashboard/activity", label: "Activity log", icon: History, roles: LEAD_ROLES },
      {
        to: "/dashboard/settings",
        label: "Account & integrations",
        icon: Settings,
        roles: ALL_ROLES,
      },
    ],
  },
];

function DashboardLayout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const logEvent = useServerFn(logAuthEvent);
  const signOutServer = useServerFn(logoutSession);
  const fetchMe = useServerFn(getMe);
  const me = useQuery({ queryKey: ["me"], queryFn: () => fetchMe(), staleTime: 60_000 });
  const roles = me.data?.roles ?? [];

  async function signOut(auditAction: "LOGOUT" | "TIMEOUT" = "LOGOUT") {
    if (auditAction === "LOGOUT") {
      try {
        await logEvent({ data: { action: "LOGOUT" } });
      } catch {
        /* never block sign out */
      }
    }
    await queryClient.cancelQueries();
    queryClient.clear();
    try {
      await signOutServer();
    } catch {
      /* never block sign out */
    }
    if (hasSupabaseClientEnv()) {
      try {
        const { supabase } = await import("@/integrations/supabase/client");
        await supabase.auth.signOut();
      } catch {
        /* ignore if Supabase is unused */
      }
    }
    await navigate({ to: "/auth", replace: true });
  }

  useInactivityLogout(() => void signOut("TIMEOUT"), 30);

  const sidebar = (
    <nav aria-label="Admin" className="flex h-full flex-col p-4">
      <div className="mb-6 px-2">
        <Logo size="sm" />
        <p className="mt-2 text-xs tracking-wide text-muted-foreground uppercase">Admin</p>
      </div>

      {navGroups.map((group) => {
        const items = group.items.filter((item) => canAccess(roles, item.roles));
        if (!items.length) return null;
        return (
          <div key={group.title} className="mb-3">
            {group.title ? (
              <p className="text-muted-foreground mt-3 mb-1 px-3 text-xs tracking-wide uppercase">
                {group.title}
              </p>
            ) : null}
            {items.map((item) => {
              const active =
                item.to === "/dashboard" ? pathname === item.to : pathname.startsWith(item.to);
              return (
                <SmartLink
                  key={item.to}
                  href={item.to}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground",
                  )}
                >
                  <item.icon className="size-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </SmartLink>
              );
            })}
          </div>
        );
      })}
      {me.isError ? (
        <p className="text-destructive px-3 text-sm">
          Your account has no admin role. Ask a Super Admin for access.
        </p>
      ) : null}

      <div className="mt-auto space-y-1 pt-6">
        <Button asChild variant="ghost" className="w-full justify-start gap-3">
          <a href="/" target="_blank" rel="noreferrer">
            <ExternalLink className="size-4" />
            View website
          </a>
        </Button>
        {me.data?.email ? (
          <p className="text-muted-foreground truncate px-4 text-xs">{me.data.email}</p>
        ) : null}
        <Button
          variant="ghost"
          className="w-full justify-start gap-3"
          onClick={() => void signOut()}
        >
          <LogOut className="size-4" />
          Sign out
        </Button>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-background">
      <div className="flex">
        <aside className="bg-sidebar hidden w-64 shrink-0 overflow-y-auto border-r border-border lg:sticky lg:top-0 lg:block lg:h-screen">
          {sidebar}
        </aside>

        <div className="min-w-0 flex-1">
          <header className="flex items-center justify-between border-b border-border px-4 py-3 lg:hidden">
            <Logo size="sm" />
            <Button
              variant="ghost"
              size="icon"
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </Button>
          </header>

          {open && <div className="bg-sidebar border-b border-border lg:hidden">{sidebar}</div>}

          <div className="p-4 md:p-8">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
