import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDown, ArrowUp, ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { RecordForm, type Values } from "@/components/admin/FieldEditor";
import { AdminHeader, LoadError, Loading, errorText } from "@/components/admin/ui";
import { cmsDelete, cmsList, cmsReorder, cmsSave } from "@backend/functions/cms.functions";
import { getCollection, type Collection } from "@backend/shared/cms/schema";

export const Route = createFileRoute("/_authenticated/dashboard/content/$collection")({
  component: CollectionPage,
});

function blank(c: Collection): Values {
  const out: Values = {};
  for (const f of c.fields) {
    out[f.name] =
      f.type === "bool"
        ? (c.preset?.[f.name] ?? f.name === "show_on_home")
        : f.type === "number"
          ? 0
          : ["list", "items", "images"].includes(f.type)
            ? []
            : ["image", "video", "datetime", "select"].includes(f.type)
              ? null
              : "";
  }
  return out;
}

function CollectionPage() {
  const { collection: key } = Route.useParams();
  const c = getCollection(key);
  if (!c) return <p className="text-muted-foreground text-sm">This content type doesn't exist.</p>;
  return <CollectionManager key={c.key} c={c} />;
}

function CollectionManager({ c }: { c: Collection }) {
  const queryClient = useQueryClient();
  const list = useServerFn(cmsList);
  const save = useServerFn(cmsSave);
  const remove = useServerFn(cmsDelete);
  const reorder = useServerFn(cmsReorder);
  const queryKey = ["cms", c.key];
  const { data, isLoading, error, refetch } = useQuery({
    queryKey,
    queryFn: () => list({ data: { collection: c.key } }),
  });
  const [editing, setEditing] = useState<{ id: string | null; values: Values } | null>(null);
  const [deleting, setDeleting] = useState<Values | null>(null);
  const [q, setQ] = useState("");

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["cms"] }),
      queryClient.invalidateQueries({ queryKey: ["site"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] }),
    ]);
  const onError = (e: unknown) => toast.error(errorText(e));

  const saveMutation = useMutation({
    mutationFn: (input: { id: string | null; values: Values }) =>
      save({ data: { collection: c.key, ...input } }),
    onSuccess: async () => {
      await refresh();
      setEditing(null);
      toast.success("Saved");
    },
    onError,
  });
  const toggle = useMutation({
    mutationFn: (input: { id: string; values: Values }) =>
      save({ data: { collection: c.key, ...input } }),
    onSuccess: refresh,
    onError,
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => remove({ data: { collection: c.key, id } }),
    onSuccess: async () => {
      await refresh();
      setDeleting(null);
      toast.success("Deleted");
    },
    onError,
  });
  const reorderMutation = useMutation({
    mutationFn: (ids: string[]) => reorder({ data: { collection: c.key, ids } }),
    onSuccess: refresh,
    onError,
  });

  const rows = data ?? [];
  const shown = rows.filter((r) =>
    String(r[c.titleField] ?? "")
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  const sortable = c.orderBy === "sort_order" && !q;
  function shift(index: number, by: number) {
    const ids = rows.map((r) => String(r["id"]));
    const target = index + by;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target]!, ids[index]!];
    reorderMutation.mutate(ids);
  }
  const flags = c.fields.filter((f) => f.type === "bool" && c.listFields.includes(f.name));
  const textCols = c.fields.filter((f) => f.type !== "bool" && c.listFields.includes(f.name));

  return (
    <div>
      <AdminHeader title={c.label} description={c.description}>
        <Button onClick={() => setEditing({ id: null, values: blank(c) })}>
          <Plus /> Add {c.singular}
        </Button>
      </AdminHeader>

      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={`Search ${c.label.toLowerCase()}`}
        aria-label={`Search ${c.label.toLowerCase()}`}
        className="mb-4 max-w-sm"
      />

      {isLoading ? (
        <Loading />
      ) : error ? (
        <LoadError error={error} retry={() => void refetch()} />
      ) : !shown.length ? (
        <div className="text-muted-foreground rounded-lg border border-dashed p-10 text-center text-sm">
          {rows.length
            ? "Nothing matches your search."
            : `No ${c.label.toLowerCase()} yet. Add your first ${c.singular} — only genuine content, please.`}
        </div>
      ) : (
        <ul className="divide-y rounded-lg border">
          {shown.map((row, i) => {
            const id = String(row["id"]);
            const live = row["is_published"] === true;
            return (
              <li
                key={id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3 sm:px-4"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{String(row[c.titleField] ?? "Untitled")}</p>
                  <p className="text-muted-foreground flex flex-wrap gap-x-3 text-xs">
                    {textCols.map((f) =>
                      row[f.name] ? <span key={f.name}>{String(row[f.name])}</span> : null,
                    )}
                    {flags
                      .filter((f) => f.name !== "is_published" && row[f.name] === true)
                      .map((f) => (
                        <span key={f.name} className="text-gold">
                          {f.label.split(" (")[0]}
                        </span>
                      ))}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {flags.some((f) => f.name === "is_published") ? (
                    <label className="text-muted-foreground mr-2 flex items-center gap-2 text-xs">
                      <span className="hidden sm:inline">{live ? "Published" : "Hidden"}</span>
                      <Switch
                        checked={live}
                        aria-label={`Published: ${String(row[c.titleField])}`}
                        onCheckedChange={(v) => toggle.mutate({ id, values: { is_published: v } })}
                      />
                    </label>
                  ) : null}
                  {sortable ? (
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="hidden size-8 sm:inline-flex"
                        aria-label="Move up"
                        disabled={i === 0 || reorderMutation.isPending}
                        onClick={() => shift(i, -1)}
                      >
                        <ArrowUp className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="hidden size-8 sm:inline-flex"
                        aria-label="Move down"
                        disabled={i === shown.length - 1 || reorderMutation.isPending}
                        onClick={() => shift(i, 1)}
                      >
                        <ArrowDown className="size-4" />
                      </Button>
                    </>
                  ) : null}
                  {c.publicPath && live && row["slug"] ? (
                    <Button asChild variant="ghost" size="icon" className="size-8">
                      <a
                        href={`${c.publicPath}${String(row["slug"])}`}
                        target="_blank"
                        rel="noreferrer"
                        aria-label="View on website"
                      >
                        <ExternalLink className="size-4" />
                      </a>
                    </Button>
                  ) : null}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    aria-label={`Edit ${String(row[c.titleField])}`}
                    onClick={() => setEditing({ id, values: { ...blank(c), ...row } })}
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    aria-label={`Delete ${String(row[c.titleField])}`}
                    onClick={() => setDeleting(row)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Sheet open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>
              {editing?.id ? "Edit" : "Add"} {c.singular}
            </SheetTitle>
          </SheetHeader>
          {editing ? (
            <form
              className="space-y-6 px-4 pb-6"
              onSubmit={(e) => {
                e.preventDefault();
                saveMutation.mutate(editing);
              }}
            >
              <RecordForm
                fields={c.fields}
                value={editing.values}
                onChange={(values) => setEditing({ ...editing, values })}
              />
              <div className="bg-background sticky bottom-0 flex gap-2 border-t py-4">
                <Button type="submit" disabled={saveMutation.isPending}>
                  {saveMutation.isPending ? "Saving…" : "Save"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
              </div>
            </form>
          ) : null}
        </SheetContent>
      </Sheet>

      <AlertDialog open={deleting !== null} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this {c.singular}?</AlertDialogTitle>
            <AlertDialogDescription>
              “{String(deleting?.[c.titleField] ?? "")}” will be removed permanently. This can't be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleting && deleteMutation.mutate(String(deleting["id"]))}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
