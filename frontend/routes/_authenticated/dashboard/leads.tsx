import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  listLeads,
  getLeadNotes,
  addLeadNote,
  updateLead,
  updateLeadStatus,
  deleteLead,
  exportLeadsCsv,
  type Lead,
  type LeadStatus,
} from "@backend/functions/admin.functions";
import { useSite } from "@/lib/cms/queries";
import { settingsGet } from "@backend/functions/cms.functions";
import { leadSources, leadStatusLabels } from "@backend/shared/lead-schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Download, Loader2, Search, Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard/leads")({
  component: LeadsPage,
});

const STATUSES: LeadStatus[] = ["NEW", "CONTACTED", "DISCUSSION", "PROPOSAL", "WON", "LOST"];
const STATUS_LABEL: Record<string, string> = leadStatusLabels;

const ALL = "__all__";

function statusClass(status: string) {
  if (status === "WON") return "border-success/50 text-success";
  if (status === "LOST") return "border-destructive/50 text-destructive";
  if (status === "NEW") return "border-primary/50 text-primary";
  return "border-border text-muted-foreground";
}

function fmt(value: string | null) {
  return value && value.trim() ? value : "—";
}

function LeadsPage() {
  const queryClient = useQueryClient();
  const fetchLeads = useServerFn(listLeads);
  const exportCsv = useServerFn(exportLeadsCsv);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>(ALL);
  const [service, setService] = useState<string>(ALL);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState("newest");
  const [selected, setSelected] = useState<Lead | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Lead | null>(null);
  const { services } = useSite();

  const { data, isLoading, error } = useQuery({
    queryKey: ["leads"],
    queryFn: () => fetchLeads(),
  });

  const removeLead = useServerFn(deleteLead);
  const deleteMutation = useMutation({
    mutationFn: (leadId: string) => removeLead({ data: { leadId } }),
    onSuccess: () => {
      toast.success("Lead deleted");
      setConfirmDelete(null);
      setSelected(null);
      void queryClient.invalidateQueries({ queryKey: ["leads"] });
    },
    onError: () => toast.error("Couldn't delete that lead"),
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let rows = (data ?? []).filter((lead) => {
      if (status !== ALL && lead.status !== status) return false;
      if (service !== ALL && lead.service !== service) return false;
      if (from && new Date(lead.created_at) < new Date(from)) return false;
      if (to && new Date(lead.created_at) > new Date(`${to}T23:59:59`)) return false;
      if (!q) return true;
      return [lead.name, lead.email, lead.company, lead.phone, lead.message]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
    rows = [...rows].sort((a, b) => {
      if (sort === "oldest") return a.created_at.localeCompare(b.created_at);
      if (sort === "name") return a.name.localeCompare(b.name);
      if (sort === "status") return a.status.localeCompare(b.status);
      return b.created_at.localeCompare(a.created_at);
    });
    return rows;
  }, [data, search, status, service, from, to, sort]);

  async function onExport() {
    try {
      const { csv, count } = await exportCsv({ data: undefined });
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `rudrabyte-leads-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${count} lead${count === 1 ? "" : "s"}`);
    } catch {
      toast.error("Export failed. Please try again.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-foreground">Leads</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Every enquiry submitted through the website.
          </p>
        </div>
        <Button variant="outline" onClick={() => void onExport()}>
          <Download className="mr-2 size-4" />
          Export CSV
        </Button>
      </div>

      <div className="grid gap-3 rounded-lg border border-border bg-card p-4 md:grid-cols-2 xl:grid-cols-5">
        <div className="relative">
          <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
          <Input
            aria-label="Search leads"
            placeholder="Search name, email, message…"
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger aria-label="Filter by status">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All statuses</SelectItem>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {STATUS_LABEL[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={service} onValueChange={setService}>
          <SelectTrigger aria-label="Filter by service">
            <SelectValue placeholder="Service" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All services</SelectItem>
            {services.map((s) => (
              <SelectItem key={s.slug} value={s.title}>
                {s.title}
              </SelectItem>
            ))}
            <SelectItem value="Not sure yet">Not sure yet</SelectItem>
          </SelectContent>
        </Select>

        <div className="flex gap-2">
          <div className="flex-1">
            <Label htmlFor="from" className="sr-only">
              From date
            </Label>
            <Input id="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="flex-1">
            <Label htmlFor="to" className="sr-only">
              To date
            </Label>
            <Input id="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        </div>

        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger aria-label="Sort leads">
            <SelectValue placeholder="Sort" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest first</SelectItem>
            <SelectItem value="oldest">Oldest first</SelectItem>
            <SelectItem value="name">Name A–Z</SelectItem>
            <SelectItem value="status">Status</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Loading leads…
        </div>
      ) : error ? (
        <div className="rounded-lg border border-destructive/40 bg-card p-5 text-sm text-destructive">
          We couldn't load your leads. Refresh the page to try again.
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          {(data ?? []).length === 0
            ? "No leads yet. Enquiries from the website will appear here."
            : "No leads match these filters."}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-border text-left text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Service</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Received</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((lead) => (
                <tr
                  key={lead.id}
                  className="border-b border-border last:border-0 hover:bg-accent/40"
                >
                  <td className="px-4 py-3">
                    <div className="text-foreground">{lead.name}</div>
                    <div className="text-xs text-muted-foreground">{lead.email}</div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {lead.service}
                    <div className="text-xs">
                      {lead.source}
                      {lead.assigned_to ? ` · ${lead.assigned_to}` : ""}
                      {lead.follow_up_at ? ` · follow up ${lead.follow_up_at}` : ""}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className={statusClass(lead.status)}>
                      {STATUS_LABEL[lead.status]}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {new Date(lead.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button variant="ghost" size="sm" onClick={() => setSelected(lead)}>
                      Open
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          {selected && (
            <LeadDetail
              lead={selected}
              onDeleted={() => setConfirmDelete(selected)}
              onSaved={(updated) => setSelected(updated)}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirmDelete} onOpenChange={(open) => !open && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this lead?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes {confirmDelete?.name}'s enquiry and its internal notes. This
              can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => confirmDelete && deleteMutation.mutate(confirmDelete.id)}
            >
              <Trash2 className="mr-2 size-4" />
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function LeadDetail({
  lead,
  onDeleted,
  onSaved,
}: {
  lead: Lead;
  onDeleted: () => void;
  onSaved: (lead: Lead) => void;
}) {
  const queryClient = useQueryClient();
  const setStatusFn = useServerFn(updateLeadStatus);
  const saveLead = useServerFn(updateLead);
  const fetchNotes = useServerFn(getLeadNotes);
  const createNote = useServerFn(addLeadNote);

  const [form, setForm] = useState({
    name: lead.name,
    company: lead.company ?? "",
    email: lead.email,
    phone: lead.phone ?? "",
    service: lead.service,
    budget: lead.budget ?? "",
    project_type: lead.project_type ?? "",
    preferred_contact_method: lead.preferred_contact_method ?? "",
    timeline: lead.timeline ?? "",
    referral_source: lead.referral_source ?? "",
    message: lead.message,
    source: lead.source,
    assigned_to: lead.assigned_to ?? "",
    follow_up_at: lead.follow_up_at ?? "",
  });
  const [note, setNote] = useState("");
  const [noteKind, setNoteKind] = useState<"note" | "follow_up">("note");
  const fetchSettings = useServerFn(settingsGet);
  // Assignee suggestions come from CRM preferences; a failed lookup only removes the suggestions.
  const assignees =
    useQuery({ queryKey: ["settings"], queryFn: () => fetchSettings(), retry: false }).data?.crm
      .assignees ?? [];

  const notesQuery = useQuery({
    queryKey: ["lead-notes", lead.id],
    queryFn: () => fetchNotes({ data: { leadId: lead.id } }),
  });

  const statusMutation = useMutation({
    mutationFn: (status: LeadStatus) => setStatusFn({ data: { leadId: lead.id, status } }),
    onSuccess: (_r, status) => {
      toast.success(`Status set to ${STATUS_LABEL[status]}`);
      void queryClient.invalidateQueries({ queryKey: ["lead-notes", lead.id] });
      onSaved({ ...lead, status });
      void queryClient.invalidateQueries({ queryKey: ["leads"] });
    },
    onError: () => toast.error("Couldn't change the status"),
  });

  const saveMutation = useMutation({
    mutationFn: () =>
      saveLead({
        data: {
          leadId: lead.id,
          name: form.name,
          company: form.company || null,
          email: form.email,
          phone: form.phone || null,
          service: form.service,
          budget: form.budget || null,
          project_type: form.project_type || null,
          preferred_contact_method: form.preferred_contact_method || null,
          timeline: form.timeline || null,
          referral_source: form.referral_source || null,
          message: form.message,
          source: form.source || "Contact form",
          assigned_to: form.assigned_to || null,
          follow_up_at: form.follow_up_at || null,
        },
      }),
    onSuccess: () => {
      toast.success("Lead updated");
      void queryClient.invalidateQueries({ queryKey: ["leads"] });
    },
    onError: () => toast.error("Couldn't save those changes"),
  });

  const noteMutation = useMutation({
    mutationFn: () => createNote({ data: { leadId: lead.id, note, kind: noteKind } }),
    onSuccess: () => {
      setNote("");
      toast.success("Note added");
      void queryClient.invalidateQueries({ queryKey: ["lead-notes", lead.id] });
    },
    onError: () => toast.error("Couldn't add that note"),
  });

  const field = (key: keyof typeof form, label: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={`f-${key}`}>{label}</Label>
      <Input
        id={`f-${key}`}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      />
    </div>
  );

  return (
    <>
      <DialogHeader>
        <DialogTitle className="font-display">{lead.name}</DialogTitle>
        <DialogDescription>
          Received {new Date(lead.created_at).toLocaleString()} · last updated{" "}
          {new Date(lead.updated_at).toLocaleString()}
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          <Label htmlFor="status-select" className="text-sm">
            Status
          </Label>
          <Select value={lead.status} onValueChange={(v) => statusMutation.mutate(v as LeadStatus)}>
            <SelectTrigger id="status-select" className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {STATUS_LABEL[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto text-destructive hover:text-destructive"
            onClick={onDeleted}
          >
            <Trash2 className="mr-2 size-4" />
            Delete
          </Button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="grid gap-4 sm:grid-cols-2"
        >
          {field("name", "Name")}
          {field("company", "Company")}
          {field("email", "Email")}
          {field("phone", "Phone")}
          {field("service", "Service")}
          {field("budget", "Budget")}
          {field("project_type", "Project type")}
          {field("preferred_contact_method", "Preferred contact method")}
          {field("timeline", "Timeline")}
          {field("referral_source", "How did they hear about us?")}
          <div className="space-y-1.5">
            <Label htmlFor="f-source">Enquiry source</Label>
            <Input
              id="f-source"
              list="lead-sources"
              value={form.source}
              onChange={(e) => setForm({ ...form, source: e.target.value })}
            />
            <datalist id="lead-sources">
              {[...leadSources, "WhatsApp", "Phone", "Email", "Referral"].map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="f-assigned">Assigned to</Label>
            <Input
              id="f-assigned"
              list="lead-assignees"
              placeholder="Unassigned"
              value={form.assigned_to}
              onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}
            />
            <datalist id="lead-assignees">
              {assignees.map((a) => (
                <option key={a} value={a} />
              ))}
            </datalist>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="f-follow">Next follow-up</Label>
            <Input
              id="f-follow"
              type="date"
              value={form.follow_up_at}
              onChange={(e) => setForm({ ...form, follow_up_at: e.target.value })}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="f-message">Message</Label>
            <Textarea
              id="f-message"
              rows={5}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={saveMutation.isPending}>
              {saveMutation.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
              Save changes
            </Button>
          </div>
        </form>

        <section className="rounded-lg border border-border p-4">
          <h3 className="font-display text-sm font-semibold text-foreground">
            Notes, follow-ups &amp; history
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Private to this dashboard — never shown on the website.
          </p>
          <form
            className="mt-3 space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (note.trim()) noteMutation.mutate();
            }}
          >
            <Label htmlFor="note" className="sr-only">
              Add a note
            </Label>
            <Textarea
              id="note"
              rows={3}
              placeholder="Add a private note…"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <div className="flex flex-wrap items-center gap-2">
              <Select value={noteKind} onValueChange={(v) => setNoteKind(v as typeof noteKind)}>
                <SelectTrigger className="w-40" aria-label="Entry type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="note">Internal note</SelectItem>
                  <SelectItem value="follow_up">Follow-up made</SelectItem>
                </SelectContent>
              </Select>
              <Button type="submit" size="sm" disabled={!note.trim() || noteMutation.isPending}>
                Add entry
              </Button>
            </div>
          </form>

          <ul className="mt-4 space-y-3">
            {(notesQuery.data ?? []).length === 0 ? (
              <li className="text-sm text-muted-foreground">No notes yet.</li>
            ) : (
              (notesQuery.data ?? []).map((n) => (
                <li key={n.id} className="rounded-md bg-muted/40 p-3 text-sm">
                  <p className="text-gold text-xs font-medium">
                    {n.kind === "follow_up"
                      ? "Follow-up"
                      : n.kind === "history"
                        ? "History"
                        : "Note"}
                  </p>
                  <p className="whitespace-pre-wrap text-foreground">{n.note}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {new Date(n.created_at).toLocaleString()}
                  </p>
                </li>
              ))
            )}
          </ul>
        </section>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs text-muted-foreground">
          <div>
            <dt className="inline">Lead ID: </dt>
            <dd className="inline">{lead.id}</dd>
          </div>
          <div>
            <dt className="inline">Current service: </dt>
            <dd className="inline">{fmt(lead.service)}</dd>
          </div>
        </dl>
      </div>
    </>
  );
}
