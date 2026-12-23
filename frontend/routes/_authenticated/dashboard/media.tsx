import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Copy, Loader2, RefreshCw, Trash2, Upload } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MediaThumb, useMediaLibrary, useMediaUpload } from "@/components/admin/MediaPicker";
import { MEDIA_ACCEPT, formatSize } from "@/components/admin/upload";
import { AdminHeader, LoadError, Loading, errorText } from "@/components/admin/ui";
import { mediaDelete, mediaUpdate } from "@backend/functions/cms.functions";
import type { MediaItem } from "@backend/shared/cms/types";

export const Route = createFileRoute("/_authenticated/dashboard/media")({
  component: MediaLibrary,
});

function MediaLibrary() {
  const queryClient = useQueryClient();
  const { data, isLoading, error, refetch } = useMediaLibrary();
  const upload = useMediaUpload();
  const update = useServerFn(mediaUpdate);
  const remove = useServerFn(mediaDelete);
  const uploadInput = useRef<HTMLInputElement>(null);
  const replaceInput = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [type, setType] = useState("all");
  const [folder, setFolder] = useState("all");
  const [editing, setEditing] = useState<MediaItem | null>(null);
  const [deleting, setDeleting] = useState<MediaItem | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["media"] });

  const updateMutation = useMutation({
    mutationFn: (m: MediaItem) =>
      update({ data: { id: m.id, name: m.name, alt: m.alt, folder: m.folder } }),
    onSuccess: async () => {
      await refresh();
      setEditing(null);
      toast.success("Saved");
    },
    onError: (e) => toast.error(errorText(e)),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: async () => {
      await refresh();
      setDeleting(null);
      setEditing(null);
      toast.success("Deleted");
    },
    onError: (e) => toast.error(errorText(e)),
  });

  const all = data ?? [];
  const folders = [...new Set(all.map((m) => m.folder).filter(Boolean))].sort();
  const items = all.filter(
    (m) =>
      (type === "all" || m.mime_type.startsWith(type)) &&
      (folder === "all" || m.folder === folder) &&
      `${m.name} ${m.alt}`.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div>
      <AdminHeader
        title="Media library"
        description="Images, logos and videos used across the website. Images up to 10 MB, videos up to 50 MB."
      >
        <input
          ref={uploadInput}
          type="file"
          hidden
          multiple
          accept={MEDIA_ACCEPT}
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = "";
            if (files.length)
              upload.mutate(
                { files },
                { onSuccess: (done) => toast.success(`${done.length} file(s) uploaded`) },
              );
          }}
        />
        <Button disabled={upload.isPending} onClick={() => uploadInput.current?.click()}>
          {upload.isPending ? <Loader2 className="animate-spin" /> : <Upload />}
          Upload files
        </Button>
      </AdminHeader>

      <div className="mb-4 flex flex-wrap gap-2">
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name or description"
          aria-label="Search media"
          className="max-w-xs"
        />
        <Select value={type} onValueChange={setType}>
          <SelectTrigger className="w-36" aria-label="Filter by type">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="image">Images</SelectItem>
            <SelectItem value="video">Videos</SelectItem>
          </SelectContent>
        </Select>
        {folders.length ? (
          <Select value={folder} onValueChange={setFolder}>
            <SelectTrigger className="w-40" aria-label="Filter by folder">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All folders</SelectItem>
              {folders.map((f) => (
                <SelectItem key={f} value={f}>
                  {f}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
      </div>

      {isLoading ? (
        <Loading />
      ) : error ? (
        <LoadError error={error} retry={() => void refetch()} />
      ) : items.length ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {items.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => setEditing(m)}
                className="hover:border-border-strong w-full rounded-md border p-2 text-left transition-colors"
              >
                <span className="bg-surface block aspect-square rounded-sm p-1">
                  <MediaThumb item={m} />
                </span>
                <span className="mt-2 block truncate text-xs font-medium">{m.name}</span>
                <span className="text-muted-foreground block text-xs">
                  {m.size ? formatSize(m.size) : "Built-in"}
                  {m.alt ? "" : " · no description"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground rounded-lg border border-dashed p-10 text-center text-sm">
          {all.length ? "Nothing matches your filters." : "No media yet. Upload your first file."}
        </p>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          {editing ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateMutation.mutate(editing);
              }}
            >
              <DialogHeader>
                <DialogTitle>File details</DialogTitle>
              </DialogHeader>
              <div className="my-4 space-y-4">
                <div className="bg-surface flex h-48 items-center justify-center rounded-md border p-2">
                  {editing.mime_type.startsWith("video/") ? (
                    <video src={editing.url} controls preload="metadata" className="max-h-full" />
                  ) : (
                    <img
                      src={editing.url}
                      alt={editing.alt}
                      className="max-h-full object-contain"
                    />
                  )}
                </div>
                {(
                  [
                    ["name", "Name"],
                    ["alt", "Description (alt text)"],
                    ["folder", "Folder"],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key} className="space-y-1.5">
                    <Label htmlFor={`media-${key}`}>{label}</Label>
                    <Input
                      id={`media-${key}`}
                      value={editing[key]}
                      onChange={(e) => setEditing({ ...editing, [key]: e.target.value })}
                    />
                  </div>
                ))}
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      void navigator.clipboard
                        .writeText(new URL(editing.url, window.location.origin).href)
                        .then(() => toast.success("Address copied"))
                    }
                  >
                    <Copy /> Copy address
                  </Button>
                  {editing.path ? (
                    <>
                      <input
                        ref={replaceInput}
                        type="file"
                        hidden
                        accept={MEDIA_ACCEPT}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (file)
                            upload.mutate(
                              { files: [file], replaceId: editing.id },
                              {
                                onSuccess: ([item]) => {
                                  if (item) setEditing(item);
                                  toast.success(
                                    "File replaced. Places that used the old file need the new one chosen again.",
                                  );
                                },
                              },
                            );
                        }}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={upload.isPending}
                        onClick={() => replaceInput.current?.click()}
                      >
                        <RefreshCw /> Replace file
                      </Button>
                    </>
                  ) : null}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setDeleting(editing)}
                  >
                    <Trash2 /> Delete
                  </Button>
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={updateMutation.isPending}>
                  Save details
                </Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleting !== null} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Only delete files that are no longer used — any page still showing this file will lose
              it. This can't be undone.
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
