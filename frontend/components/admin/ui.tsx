import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";

export function AdminHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-foreground text-2xl font-semibold">{title}</h1>
        {description ? <p className="text-muted-foreground mt-1 text-sm">{description}</p> : null}
      </div>
      {children ? <div className="flex shrink-0 flex-wrap gap-2">{children}</div> : null}
    </div>
  );
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <p className="text-muted-foreground flex items-center gap-2 text-sm">
      <Loader2 className="size-4 animate-spin" /> {label}
    </p>
  );
}

export function LoadError({ error, retry }: { error: unknown; retry: () => void }) {
  const forbidden = error instanceof Error && /forbidden/i.test(error.message);
  return (
    <div className="border-destructive/40 bg-card rounded-lg border p-5 text-sm">
      <p className="text-destructive">
        {forbidden
          ? "Your account doesn't have access to this area."
          : "This couldn't be loaded. Please try again."}
      </p>
      {!forbidden ? (
        <button type="button" onClick={retry} className="mt-2 underline underline-offset-4">
          Try again
        </button>
      ) : null}
    </div>
  );
}

export const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");
