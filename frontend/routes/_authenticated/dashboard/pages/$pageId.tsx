import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookmarkPlus,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  Monitor,
  Plus,
  Smartphone,
  Tablet,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { RecordForm } from "@/components/admin/FieldEditor";
import { LoadError, Loading, errorText } from "@/components/admin/ui";
import {
  pageGet,
  pageSave,
  savedSectionDelete,
  savedSectionSave,
} from "@backend/functions/cms.functions";
import { blocks, getBlock, newSection, type Section } from "@backend/shared/cms/blocks";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dashboard/pages/$pageId")({
  component: Builder,
});

const newId = () => crypto.randomUUID().slice(0, 8);
const devices = [
  { key: "desktop", label: "Desktop", icon: Monitor, width: "100%" },
  { key: "tablet", label: "Tablet", icon: Tablet, width: "768px" },
  { key: "mobile", label: "Mobile", icon: Smartphone, width: "390px" },
] as const;

type Meta = { title: string; slug: string; seo_title: string; seo_description: string };

function Builder() {
  const { pageId } = Route.useParams();
  const queryClient = useQueryClient();
  const load = useServerFn(pageGet);
  const save = useServerFn(pageSave);
  const saveSection = useServerFn(savedSectionSave);
  const deleteSaved = useServerFn(savedSectionDelete);
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["page-edit", pageId],
    queryFn: () => load({ data: { id: pageId } }),
  });

  const [sections, setSections] = useState<Section[]>([]);
  const [meta, setMeta] = useState<Meta>({
    title: "",
    slug: "",
    seo_title: "",
    seo_description: "",
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [device, setDevice] = useState<(typeof devices)[number]["key"]>("desktop");
  const [panel, setPanel] = useState<"sections" | "edit" | "preview">("sections");
  const [adding, setAdding] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const loadedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!data || loadedFor.current === data.page.id) return;
    loadedFor.current = data.page.id;
    setSections(data.page.draft);
    setMeta({
      title: data.page.title,
      slug: data.page.slug,
      seo_title: data.page.seo_title,
      seo_description: data.page.seo_description,
    });
  }, [data]);

  const blockData = data?.blockData;
  const send = useCallback(() => {
    if (!blockData) return;
    frame.current?.contentWindow?.postMessage(
      { type: "rb-preview", sections, data: blockData, selectedId },
      window.location.origin,
    );
  }, [sections, blockData, selectedId]);

  useEffect(send, [send]);
  useEffect(() => {
    function receive(e: MessageEvent) {
      if (e.origin !== window.location.origin) return;
      const msg = e.data as { type?: string; id?: string };
      if (msg?.type === "rb-preview-ready") send();
      if (msg?.type === "rb-preview-select" && msg.id) {
        setSelectedId(msg.id);
        setPanel("edit");
      }
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [send]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const change = (next: Section[]) => {
    setSections(next);
    setDirty(true);
  };
  const update = (id: string, patch: Partial<Section>) =>
    change(sections.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const moveTo = (from: number, to: number) => {
    if (to < 0 || to >= sections.length || from === to) return;
    const next = [...sections];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item!);
    change(next);
  };
  const add = (section: Section) => {
    const index = sections.findIndex((s) => s.id === selectedId);
    const next = [...sections];
    next.splice(index < 0 ? next.length : index + 1, 0, section);
    change(next);
    setSelectedId(section.id);
    setAdding(false);
    setPanel("edit");
  };

  const saveMutation = useMutation({
    mutationFn: (publish: boolean) =>
      save({ data: { id: pageId, ...meta, draft: sections, publish } }),
    onSuccess: async (page, publish) => {
      setDirty(false);
      setSections(page.draft);
      setMeta((m) => ({ ...m, slug: page.slug }));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["pages"] }),
        queryClient.invalidateQueries({ queryKey: ["page"] }),
        queryClient.invalidateQueries({ queryKey: ["page-edit", pageId] }),
      ]);
      toast.success(publish ? "Published — the website now shows this version" : "Draft saved");
    },
    onError: (e) => toast.error(errorText(e)),
  });
  const saveSectionMutation = useMutation({
    mutationFn: (section: Section) => {
      const name = window.prompt("Name this reusable section", getBlock(section.type)?.label ?? "");
      if (!name?.trim()) return Promise.resolve(null);
      return saveSection({ data: { name: name.trim(), section } });
    },
    onSuccess: async (saved) => {
      if (!saved) return;
      await queryClient.invalidateQueries({ queryKey: ["page-edit", pageId] });
      toast.success("Saved for reuse");
    },
    onError: (e) => toast.error(errorText(e)),
  });
  const deleteSavedMutation = useMutation({
    mutationFn: (id: string) => deleteSaved({ data: { id } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["page-edit", pageId] }),
    onError: (e) => toast.error(errorText(e)),
  });

  if (isLoading) return <Loading label="Opening the builder…" />;
  if (error) return <LoadError error={error} retry={() => void refetch()} />;
  if (!data) return <p className="text-muted-foreground text-sm">This page no longer exists.</p>;

  const selected = sections.find((s) => s.id === selectedId) ?? null;
  const selectedDef = selected ? getBlock(selected.type) : undefined;
  const livePath = data.page.is_system && data.page.slug === "home" ? "/" : `/${meta.slug}`;
  const show = (p: typeof panel) => (panel === p ? "block" : "hidden");

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <Link
            to="/dashboard/pages"
            className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm"
          >
            <ArrowLeft className="size-4" /> All pages
          </Link>
          <h1 className="font-display truncate text-2xl font-semibold">
            {meta.title || "Untitled"}
          </h1>
          <p className="text-muted-foreground text-xs">
            {dirty
              ? "Unsaved changes"
              : data.page.has_changes
                ? "Draft saved — not yet published"
                : data.page.is_published
                  ? "Published"
                  : "Draft"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {data.page.is_published ? (
            <Button asChild variant="ghost">
              <a href={livePath} target="_blank" rel="noreferrer">
                View live
              </a>
            </Button>
          ) : null}
          <Button
            variant="outline"
            disabled={saveMutation.isPending}
            onClick={() => saveMutation.mutate(false)}
          >
            Save draft
          </Button>
          <Button disabled={saveMutation.isPending} onClick={() => saveMutation.mutate(true)}>
            Publish
          </Button>
        </div>
      </div>

      <div className="mb-3 grid grid-cols-3 gap-1 rounded-md border p-1 xl:hidden" role="tablist">
        {(["sections", "edit", "preview"] as const).map((p) => (
          <button
            key={p}
            type="button"
            role="tab"
            aria-selected={panel === p}
            onClick={() => setPanel(p)}
            className={cn(
              "rounded-sm py-1.5 text-sm capitalize",
              panel === p && "bg-primary text-primary-foreground",
            )}
          >
            {p}
          </button>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[17rem_minmax(0,1fr)_20rem]">
        {/* Sections */}
        <div className={cn(show("sections"), "space-y-4 xl:block")}>
          <details className="rounded-lg border p-3">
            <summary className="cursor-pointer text-sm font-medium">Page settings</summary>
            <div className="mt-3 space-y-3">
              {(
                [
                  ["title", "Page title"],
                  ["slug", "Web address"],
                  ["seo_title", "SEO title"],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="space-y-1">
                  <Label htmlFor={`meta-${key}`}>{label}</Label>
                  <Input
                    id={`meta-${key}`}
                    value={meta[key]}
                    disabled={key === "slug" && data.page.is_system}
                    onChange={(e) => {
                      setMeta({ ...meta, [key]: e.target.value });
                      setDirty(true);
                    }}
                  />
                </div>
              ))}
              <div className="space-y-1">
                <Label htmlFor="meta-desc">SEO description</Label>
                <Textarea
                  id="meta-desc"
                  rows={3}
                  value={meta.seo_description}
                  onChange={(e) => {
                    setMeta({ ...meta, seo_description: e.target.value });
                    setDirty(true);
                  }}
                />
              </div>
            </div>
          </details>

          <div className="rounded-lg border">
            <p className="border-b px-3 py-2 text-sm font-medium">Sections</p>
            <ul>
              {sections.map((s, i) => (
                <li
                  key={s.id}
                  draggable
                  onDragStart={() => setDragId(s.id)}
                  onDragEnd={() => setDragId(null)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    const from = sections.findIndex((x) => x.id === dragId);
                    if (from >= 0) moveTo(from, i);
                    setDragId(null);
                  }}
                  className={cn(
                    "border-b last:border-b-0",
                    selectedId === s.id && "bg-accent",
                    dragId === s.id && "opacity-50",
                    s.hidden && "text-muted-foreground",
                  )}
                >
                  <div className="flex items-center gap-1 px-1 py-1.5">
                    <GripVertical
                      className="text-muted-foreground size-4 shrink-0 cursor-grab"
                      aria-hidden="true"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(s.id);
                        setPanel("edit");
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <span className="block truncate text-sm font-medium">
                        {getBlock(s.type)?.label ?? s.type}
                      </span>
                      <span className="text-muted-foreground block truncate text-xs">
                        {String(s.props["title"] ?? "") || (s.hidden ? "Hidden" : "—")}
                      </span>
                    </button>
                  </div>
                  {selectedId === s.id ? (
                    <div className="flex flex-wrap gap-0.5 px-1 pb-1.5">
                      {(
                        [
                          ["Move up", ArrowUp, () => moveTo(i, i - 1)],
                          ["Move down", ArrowDown, () => moveTo(i, i + 1)],
                          ["Duplicate", Copy, () => add({ ...structuredClone(s), id: newId() })],
                          [
                            s.hidden ? "Show" : "Hide",
                            s.hidden ? Eye : EyeOff,
                            () => update(s.id, { hidden: !s.hidden }),
                          ],
                          ["Save for reuse", BookmarkPlus, () => saveSectionMutation.mutate(s)],
                          [
                            "Delete",
                            Trash2,
                            () => {
                              if (window.confirm("Remove this section from the page?"))
                                change(sections.filter((x) => x.id !== s.id));
                            },
                          ],
                        ] as const
                      ).map(([label, Icon, run]) => (
                        <Button
                          key={label}
                          variant="ghost"
                          size="icon"
                          className="size-7"
                          aria-label={label}
                          title={label}
                          onClick={run}
                        >
                          <Icon className="size-3.5" />
                        </Button>
                      ))}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
            <div className="p-2">
              <Button variant="outline" className="w-full" onClick={() => setAdding(true)}>
                <Plus /> Add section
              </Button>
            </div>
          </div>
          <p className="text-muted-foreground text-xs">
            Drag sections to reorder them, or use the arrows.
          </p>
        </div>

        {/* Preview */}
        <div className={cn(show("preview"), "min-w-0 xl:block")}>
          <div className="mb-2 flex justify-center gap-1">
            {devices.map((d) => (
              <Button
                key={d.key}
                variant={device === d.key ? "default" : "outline"}
                size="sm"
                aria-pressed={device === d.key}
                onClick={() => setDevice(d.key)}
              >
                <d.icon /> {d.label}
              </Button>
            ))}
          </div>
          <div className="bg-surface-2 overflow-x-auto rounded-lg border p-2">
            <iframe
              ref={frame}
              src="/builder-preview"
              title="Page preview"
              className="bg-background mx-auto block h-[75vh] rounded-md border"
              style={{
                width: devices.find((d) => d.key === device)?.width,
                maxWidth: device === "desktop" ? "100%" : "none",
              }}
            />
          </div>
        </div>

        {/* Editor */}
        <div className={cn(show("edit"), "xl:block")}>
          {selected && selectedDef ? (
            <div className="space-y-5 rounded-lg border p-4">
              <div>
                <p className="font-display font-semibold">{selectedDef.label}</p>
                <p className="text-muted-foreground text-xs">{selectedDef.description}</p>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ["bg", "Background", ["white", "cream", "dark"]],
                    ["spacing", "Spacing", ["compact", "normal", "spacious"]],
                    ["align", "Alignment", ["left", "center"]],
                  ] as const
                ).map(([key, label, options]) => (
                  <div key={key} className="space-y-1">
                    <Label className="text-xs">{label}</Label>
                    <Select
                      value={selected[key]}
                      onValueChange={(v) => update(selected.id, { [key]: v } as Partial<Section>)}
                    >
                      <SelectTrigger aria-label={label} className="capitalize">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {options.map((o) => (
                          <SelectItem key={o} value={o} className="capitalize">
                            {o}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
              <RecordForm
                fields={selectedDef.fields}
                value={selected.props}
                onChange={(props) => update(selected.id, { props })}
              />
            </div>
          ) : (
            <p className="text-muted-foreground rounded-lg border border-dashed p-6 text-sm">
              Select a section — in the list or by clicking it in the preview — to edit its text,
              images, buttons, background and spacing.
            </p>
          )}
        </div>
      </div>

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add a section</DialogTitle>
          </DialogHeader>
          {data.saved.length ? (
            <div>
              <p className="mb-2 text-sm font-medium">Your saved sections</p>
              <ul className="grid gap-2 sm:grid-cols-2">
                {data.saved.map((s) => (
                  <li key={s.id} className="flex items-center gap-1 rounded-md border">
                    <button
                      type="button"
                      className="hover:bg-surface min-w-0 flex-1 rounded-md p-3 text-left text-sm"
                      onClick={() => add({ ...structuredClone(s.section), id: newId() })}
                    >
                      <span className="block truncate font-medium">{s.name}</span>
                      <span className="text-muted-foreground text-xs">
                        {getBlock(s.section.type)?.label}
                      </span>
                    </button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="mr-1 size-8"
                      aria-label={`Delete saved section ${s.name}`}
                      onClick={() => deleteSavedMutation.mutate(s.id)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div>
            <p className="mb-2 text-sm font-medium">Block library</p>
            <ul className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
              {blocks.map((b) => (
                <li key={b.type}>
                  <button
                    type="button"
                    onClick={() => add(newSection(b.type, newId()))}
                    className="hover:border-border-strong h-full w-full rounded-md border p-3 text-left transition-colors"
                  >
                    <span className="block text-sm font-medium">{b.label}</span>
                    <span className="text-muted-foreground text-xs">{b.description}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
