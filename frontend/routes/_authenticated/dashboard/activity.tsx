import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Input } from "@/components/ui/input";
import { AdminHeader, LoadError, Loading } from "@/components/admin/ui";
import { listAuditLogs } from "@backend/functions/admin.functions";

export const Route = createFileRoute("/_authenticated/dashboard/activity")({
  component: Activity,
});

const actionLabel = (action: string) =>
  action.charAt(0) + action.slice(1).toLowerCase().replace(/_/g, " ");

function Activity() {
  const list = useServerFn(listAuditLogs);
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["audit"],
    queryFn: () => list(),
  });
  const [q, setQ] = useState("");
  const rows = (data ?? []).filter((r) =>
    `${r.action} ${r.entity_type} ${JSON.stringify(r.metadata)}`
      .toLowerCase()
      .includes(q.toLowerCase()),
  );

  return (
    <div>
      <AdminHeader
        title="Activity log"
        description="The most recent 300 sensitive actions: sign-ins, content changes, enquiry updates, exports and deletions."
      />
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Filter activity"
        aria-label="Filter activity"
        className="mb-4 max-w-sm"
      />
      {isLoading ? (
        <Loading />
      ) : error ? (
        <LoadError error={error} retry={() => void refetch()} />
      ) : rows.length ? (
        <ul className="divide-y rounded-lg border text-sm">
          {rows.map((r) => {
            const meta = (r.metadata ?? {}) as Record<string, unknown>;
            const detail = [meta["title"], meta["name"], meta["group"], meta["status"]]
              .filter((v) => typeof v === "string" && v)
              .join(" · ");
            return (
              <li
                key={r.id}
                className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 p-3 sm:px-4"
              >
                <span>
                  <span className="font-medium">{actionLabel(r.action)}</span>
                  <span className="text-muted-foreground"> · {r.entity_type}</span>
                  {detail ? <span className="text-muted-foreground"> · {detail}</span> : null}
                </span>
                <time className="text-muted-foreground text-xs" dateTime={r.created_at}>
                  {new Date(r.created_at).toLocaleString()}
                </time>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-muted-foreground rounded-lg border border-dashed p-10 text-center text-sm">
          No activity recorded yet.
        </p>
      )}
    </div>
  );
}
