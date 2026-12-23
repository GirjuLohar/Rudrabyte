import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listLeads, type Lead } from "@backend/functions/admin.functions";
import { dashboardStats } from "@backend/functions/cms.functions";
import { leadStatusLabels } from "@backend/shared/lead-schema";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  component: DashboardOverview,
});

const GOLD = "#B8962E";
const GRID = "#E7E2D6";
const AXIS = "#6B665C";
const TOOLTIP = { background: "#FFFFFF", border: "1px solid #E7E2D6", color: "#1A1A1A" };
const STATUS_LABEL: Record<string, string> = leadStatusLabels;
const STATUS_COLORS: Record<string, string> = {
  New: "#C9A227",
  Contacted: "#A8871F",
  Qualified: "#857019",
  "Proposal Sent": "#5E5013",
  Converted: "#2F7D4F",
  Closed: "#8A8A8A",
};

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 font-display text-3xl font-semibold text-foreground">{value}</p>
    </div>
  );
}

function ChartCard({
  title,
  empty,
  children,
}: {
  title: string;
  empty: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <h2 className="font-display text-base font-semibold text-foreground">{title}</h2>
      <div className="mt-4 h-64">
        {empty ? (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            No enquiry data yet.
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}

function monthKey(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function countBy(leads: Lead[], pick: (l: Lead) => string) {
  const map = new Map<string, number>();
  leads.forEach((l) => {
    const k = pick(l);
    map.set(k, (map.get(k) ?? 0) + 1);
  });
  return [...map.entries()].map(([name, value]) => ({ name, value }));
}

function DashboardOverview() {
  const fetchLeads = useServerFn(listLeads);
  const fetchStats = useServerFn(dashboardStats);
  const stats = useQuery({ queryKey: ["dashboard-stats"], queryFn: () => fetchStats() });
  const seesLeads = stats.data ? stats.data.leads !== null : false;
  const {
    data,
    isLoading: leadsLoading,
    error: leadsError,
  } = useQuery({
    queryKey: ["leads"],
    queryFn: () => fetchLeads(),
    enabled: seesLeads,
  });
  const isLoading = stats.isLoading || (seesLeads && leadsLoading);
  const error = stats.error ?? leadsError;

  const leads = data ?? [];
  const total = leads.length;
  const count = (s: string) => leads.filter((l) => l.status === s).length;

  const byService = countBy(leads, (l) => l.service).sort((a, b) => b.value - a.value);
  const byMonth = countBy(leads, (l) => monthKey(l.created_at)).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  const byStatus = countBy(leads, (l) => STATUS_LABEL[l.status] ?? l.status);

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Loading dashboard…
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-destructive/40 bg-card p-5">
        <p className="text-sm text-destructive">
          We couldn't load the dashboard. Refresh the page to try again.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold text-foreground">Overview</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Live figures from your website and enquiries — nothing here is estimated.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {seesLeads ? (
          <>
            <StatCard label="Total enquiries" value={total} />
            <StatCard label="New enquiries" value={count("NEW")} />
            <StatCard label="Converted" value={count("WON")} />
            <StatCard label="Closed" value={count("LOST")} />
          </>
        ) : null}
        <StatCard label="Published services" value={stats.data?.services ?? 0} />
        <StatCard label="Published projects" value={stats.data?.projects ?? 0} />
        <StatCard label="Published blog posts" value={stats.data?.posts ?? 0} />
        <StatCard label="Published pages" value={stats.data?.pages ?? 0} />
      </div>

      {seesLeads ? (
        <div className="rounded-lg border border-border bg-card p-5">
          <h2 className="font-display text-base font-semibold text-foreground">Recent activity</h2>
          {stats.data?.activity.length ? (
            <ul className="mt-3 divide-y text-sm">
              {stats.data.activity.map((a) => (
                <li key={String(a["id"])} className="flex flex-wrap justify-between gap-x-4 py-2">
                  <span>
                    {String(a["action"]).charAt(0) +
                      String(a["action"]).slice(1).toLowerCase().replace(/_/g, " ")}
                    <span className="text-muted-foreground"> · {String(a["entity_type"])}</span>
                  </span>
                  <time className="text-muted-foreground text-xs">
                    {new Date(String(a["created_at"])).toLocaleString()}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">No activity yet.</p>
          )}
        </div>
      ) : null}

      <div className={seesLeads ? "grid gap-4 lg:grid-cols-2" : "hidden"}>
        <ChartCard title="Enquiries by service" empty={byService.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byService} layout="vertical" margin={{ left: 24 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
              <XAxis type="number" allowDecimals={false} stroke={AXIS} />
              <YAxis
                type="category"
                dataKey="name"
                width={140}
                stroke={AXIS}
                tick={{ fontSize: 12 }}
              />
              <Tooltip contentStyle={TOOLTIP} />
              <Bar dataKey="value" fill={GOLD} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Enquiries by month" empty={byMonth.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byMonth}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID} />
              <XAxis dataKey="name" stroke={AXIS} tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} stroke={AXIS} />
              <Tooltip contentStyle={TOOLTIP} />
              <Bar dataKey="value" fill={GOLD} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Status distribution" empty={byStatus.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={byStatus}
                dataKey="value"
                nameKey="name"
                innerRadius={50}
                outerRadius={90}
                paddingAngle={2}
              >
                {byStatus.map((entry) => (
                  <Cell key={entry.name} fill={STATUS_COLORS[entry.name] ?? GOLD} />
                ))}
              </Pie>
              <Tooltip contentStyle={TOOLTIP} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <div className="rounded-lg border border-border bg-card p-5">
          <h2 className="font-display text-base font-semibold text-foreground">Manage enquiries</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Search, filter, update statuses, add private notes and export your enquiries.
          </p>
          <Link
            to="/dashboard/leads"
            className="mt-4 inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Open CRM
          </Link>
        </div>
      </div>
    </div>
  );
}
