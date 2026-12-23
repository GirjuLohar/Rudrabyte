import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SectionRenderer } from "@/components/cms/SectionRenderer";
import type { Section } from "@backend/shared/cms/blocks";
import { emptyBlockData, type BlockData } from "@backend/shared/cms/types";

/**
 * The page-builder canvas. It runs inside a frame so the draft is shown at a
 * true desktop, tablet or mobile width, and receives the unsaved draft from
 * the builder — nothing here is visible to visitors.
 */
export const Route = createFileRoute("/_authenticated/builder-preview")({
  head: () => ({ meta: [{ title: "Preview" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: BuilderPreview,
});

type Draft = { sections: Section[]; data: BlockData; selectedId: string | null };

function BuilderPreview() {
  const [draft, setDraft] = useState<Draft>({
    sections: [],
    data: emptyBlockData,
    selectedId: null,
  });

  useEffect(() => {
    function receive(e: MessageEvent) {
      if (e.origin !== window.location.origin) return;
      const msg = e.data as { type?: string } & Draft;
      if (msg?.type === "rb-preview") setDraft(msg);
    }
    window.addEventListener("message", receive);
    window.parent.postMessage({ type: "rb-preview-ready" }, window.location.origin);
    return () => window.removeEventListener("message", receive);
  }, []);

  useEffect(() => {
    if (!draft.selectedId) return;
    document
      .querySelector(`[data-section="${CSS.escape(draft.selectedId)}"]`)
      ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [draft.selectedId]);

  if (!draft.sections.length)
    return (
      <p className="text-muted-foreground p-10 text-center text-sm">
        This page has no sections yet. Add one from the builder.
      </p>
    );

  return (
    <SectionRenderer
      sections={draft.sections}
      data={draft.data}
      preview
      selectedId={draft.selectedId}
      onSelect={(id) =>
        window.parent.postMessage({ type: "rb-preview-select", id }, window.location.origin)
      }
    />
  );
}
