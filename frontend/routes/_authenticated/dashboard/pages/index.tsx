import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { AdminHeader, LoadError, Loading, errorText } from "@/components/admin/ui";
import {
  pageCreate,
  pageDelete,
  pageSetLive,
  pagesList,
  type AdminPage,
} from "@backend/functions/cms.functions";

export const Route = createFileRoute("/_authenticated/dashboard/pages/")({
  component: PagesList,
});

const publicPath = (p: AdminPage) => (p.slug === "home" && p.is_system ? "/" : `/${p.slug}`);

function PagesList() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const list = useServerFn(pagesList);
  const create = useServerFn(pageCreate);
  const remove = useServerFn(pageDelete);
  const setLive = useServerFn(pageSetLive);
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["pages"],
    queryFn: () => list(),
  });
  const [title, setTitle] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<AdminPage | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["pages"] });
  const onError = (e: unknown) => toast.error(errorText(e));

  const createMutation = useMutation({
    mutationFn: (t: string) => create({ data: { title: t } }),
    onSuccess: async ({ id }) => {
      await refresh();
      await navigate({ to: "/dashboard/pages/$pageId", params: { pageId: id } });
    },
    onError,
  });
  const liveMutation = useMutation({
    mutationFn: (input: { id: string; live: boolean }) => setLive({ data: input }),
    onSuccess: refresh,
    onError,
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: async () => {
      await refresh();
      setDeleting(null);
      toast.success("Page deleted");
    },
    onError,
  });

  return (
    <div>
      <AdminHeader
        title="Pages & builder"
        description="Build pages from sections, save drafts and publish when ready. Home and About are built here too."
      >
        <Button onClick={() => setTitle("")}>
          <Plus /> New page
        </Button>
      </AdminHeader>

      {isLoading ? (
        <Loading />
      ) : error ? (
        <LoadError error={error} retry={() => void refetch()} />
      ) : (
        <ul className="divide-y rounded-lg border">
          {(data ?? []).map((p) => (
            <li
              key={p.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3 sm:px-4"
            >
              <div className="min-w-0">
                <p className="truncate font-medium">{p.title}</p>
                <p className="text-muted-foreground text-xs">
                  {publicPath(p)}
                  {p.has_changes ? <span className="text-gold"> · Unpublished changes</span> : null}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <label className="text-muted-foreground mr-2 flex items-center gap-2 text-xs">
                  <span className="hidden sm:inline">{p.is_published ? "Published" : "Draft"}</span>
                  <Switch
                    checked={p.is_published}
                    disabled={p.is_system}
                    aria-label={`Published: ${p.title}`}
                    onCheckedChange={(live) => liveMutation.mutate({ id: p.id, live })}
                  />
                </label>
                {p.is_published ? (
                  <Button asChild variant="ghost" size="icon" className="size-8">
                    <a href={publicPath(p)} target="_blank" rel="noreferrer" aria-label="View page">
                      <ExternalLink className="size-4" />
                    </a>
                  </Button>
                ) : null}
                <Button asChild variant="outline" size="sm">
                  <Link to="/dashboard/pages/$pageId" params={{ pageId: p.id }}>
                    <Pencil /> Edit
                  </Link>
                </Button>
                {!p.is_system ? (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    aria-label={`Delete ${p.title}`}
                    onClick={() => setDeleting(p)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={title !== null} onOpenChange={(o) => !o && setTitle(null)}>
        <DialogContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (title?.trim()) createMutation.mutate(title.trim());
            }}
          >
            <DialogHeader>
              <DialogTitle>New page</DialogTitle>
            </DialogHeader>
            <div className="my-4 space-y-1.5">
              <Label htmlFor="page-title">Page title</Label>
              <Input
                id="page-title"
                value={title ?? ""}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Careers"
                autoFocus
              />
              <p className="text-muted-foreground text-xs">
                The web address is created from the title. The page starts as a draft.
              </p>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={createMutation.isPending || !title?.trim()}>
                Create and open builder
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleting !== null} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>
              The page and its sections are removed permanently and its address stops working.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleting && deleteMutation.mutate(deleting.id)}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
