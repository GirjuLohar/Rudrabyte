import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Film, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { mediaList, mediaRegister } from "@backend/functions/cms.functions";
import type { MediaItem } from "@backend/shared/cms/types";
import { MEDIA_ACCEPT, uploadToLibrary } from "./upload";

export function useMediaLibrary() {
  const list = useServerFn(mediaList);
  return useQuery({ queryKey: ["media"], queryFn: () => list() });
}

/** Uploads one or more files and adds them to the library. */
export function useMediaUpload() {
  const register = useServerFn(mediaRegister);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ files, replaceId }: { files: File[]; replaceId?: string }) => {
      const out: MediaItem[] = [];
      for (const file of files) {
        const stored = await uploadToLibrary(file);
        const result = await register({ data: { ...stored, id: replaceId ?? null } });
        out.push(result.item);
      }
      return out;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["media"] }),
    onError: (e) => toast.error(e instanceof Error ? e.message : "Upload failed"),
  });
}

export function MediaThumb({ item }: { item: Pick<MediaItem, "url" | "mime_type" | "alt"> }) {
  return item.mime_type.startsWith("video/") ? (
    <span className="text-muted-foreground flex size-full items-center justify-center">
      <Film className="size-8" aria-hidden="true" />
    </span>
  ) : (
    // Always shown in full: thumbnails never crop a logo or screenshot.
    <img src={item.url} alt={item.alt} loading="lazy" className="size-full object-contain" />
  );
}

export function MediaPicker({
  open,
  onOpenChange,
  onPick,
  kind = "image",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPick: (item: MediaItem) => void;
  kind?: "image" | "video";
}) {
  const { data, isLoading } = useMediaLibrary();
  const upload = useMediaUpload();
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const items = (data ?? []).filter(
    (m) =>
      m.mime_type.startsWith(`${kind}/`) &&
      `${m.name} ${m.alt} ${m.folder}`.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Choose {kind === "video" ? "a video" : "an image"}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-wrap gap-2">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search the library"
            aria-label="Search the library"
            className="min-w-40 flex-1"
          />
          <input
            ref={input}
            type="file"
            hidden
            accept={MEDIA_ACCEPT.split(",")
              .filter((t) => t.startsWith(kind))
              .join(",")}
            onChange={(e) => {
              const files = [...(e.target.files ?? [])];
              e.target.value = "";
              if (files.length)
                upload.mutate(
                  { files },
                  {
                    onSuccess: ([item]) => {
                      if (item) {
                        onPick(item);
                        onOpenChange(false);
                      }
                    },
                  },
                );
            }}
          />
          <Button
            type="button"
            variant="outline"
            disabled={upload.isPending}
            onClick={() => input.current?.click()}
          >
            {upload.isPending ? <Loader2 className="animate-spin" /> : <Upload />}
            Upload new
          </Button>
        </div>
        {isLoading ? (
          <p className="text-muted-foreground text-sm">Loading…</p>
        ) : items.length ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {items.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => {
                    onPick(m);
                    onOpenChange(false);
                  }}
                  className="hover:border-border-strong w-full rounded-md border p-2 text-left transition-colors"
                >
                  <span className="bg-surface block aspect-square rounded-sm">
                    <MediaThumb item={m} />
                  </span>
                  <span className="mt-2 block truncate text-xs">{m.name}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground rounded-md border border-dashed p-8 text-center text-sm">
            Nothing here yet. Upload a file to get started.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
