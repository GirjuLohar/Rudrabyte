import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { RecordForm, type Values } from "@/components/admin/FieldEditor";
import { AdminHeader, LoadError, Loading, errorText } from "@/components/admin/ui";
import { settingsGet, settingsSave } from "@backend/functions/cms.functions";
import { defaultSettings, type SiteSettings } from "@backend/shared/cms/defaults";
import { getSettingsGroup, type SettingsGroup } from "@backend/shared/cms/schema";
import { fontsHref, themeCss, themeProblems } from "@backend/shared/cms/theme";

export const Route = createFileRoute("/_authenticated/dashboard/site/$group")({
  component: SettingsPage,
});

function SettingsPage() {
  const { group: key } = Route.useParams();
  const group = getSettingsGroup(key);
  if (!group)
    return <p className="text-muted-foreground text-sm">This settings page doesn't exist.</p>;
  return <SettingsForm key={group.key} group={group} />;
}

function ThemePreview({ theme }: { theme: SiteSettings["theme"] }) {
  return (
    <div className="lg:sticky lg:top-8">
      <p className="mb-2 text-sm font-medium">Live preview</p>
      <link rel="stylesheet" href={fontsHref(theme)} />
      <style>{themeCss(theme, ".theme-preview")}</style>
      <div className="theme-preview bg-background text-foreground overflow-hidden rounded-lg border font-sans">
        <div className="p-6">
          <p className="text-gold font-display text-xs tracking-[0.25em] uppercase">Preview</p>
          <p className="font-display mt-2 text-2xl font-semibold">A heading in your heading font</p>
          <p className="text-muted-foreground mt-2 text-sm">
            Body text in your body font, on the main background colour.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button type="button">Primary button</Button>
            <Button type="button" variant="outline">
              Secondary
            </Button>
          </div>
        </div>
        <div className="section-cream p-6">
          <div className="bg-card rounded-lg border p-4">
            <p className="font-display font-semibold">A card on the secondary background</p>
            <p className="text-muted-foreground mt-1 text-sm">
              Corners follow your rounding choice.
            </p>
            <span className="bg-gold-soft mt-3 block h-1 w-16 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

function SettingsForm({ group }: { group: SettingsGroup }) {
  const queryClient = useQueryClient();
  const load = useServerFn(settingsGet);
  const save = useServerFn(settingsSave);
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["settings"],
    queryFn: () => load(),
  });
  const [value, setValue] = useState<Values | null>(null);

  useEffect(() => {
    if (data && value === null) setValue(data[group.key] as unknown as Values);
  }, [data, value, group.key]);

  const mutation = useMutation({
    mutationFn: (v: Values) => save({ data: { key: group.key, value: v } }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["settings"] }),
        queryClient.invalidateQueries({ queryKey: ["site"] }),
      ]);
      toast.success("Saved — the website is updated");
    },
    onError: (e) => toast.error(errorText(e)),
  });

  if (isLoading || (!error && !value)) return <Loading />;
  if (error || !value) return <LoadError error={error} retry={() => void refetch()} />;

  const isTheme = group.key === "theme";
  const theme = { ...defaultSettings.theme, ...value } as SiteSettings["theme"];
  const validHex = Object.entries(theme).every(
    ([k, v]) => !/^(background|surface|text|primary|accent)$/.test(k) || /^#[0-9a-f]{6}$/i.test(v),
  );
  const problems = isTheme
    ? validHex
      ? themeProblems(theme)
      : ["Colours must be six-digit hex values, such as #c9a227."]
    : [];

  return (
    <div>
      <AdminHeader
        title={isTheme ? "Theme designer" : group.label}
        description={group.description}
      />
      <form
        className={isTheme ? "grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]" : "max-w-2xl"}
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate(value);
        }}
      >
        <div className="space-y-6">
          <RecordForm fields={group.fields} value={value} onChange={setValue} />
          {problems.length ? (
            <ul
              role="alert"
              className="border-destructive/40 text-destructive space-y-1 rounded-md border p-3 text-sm"
            >
              {problems.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={mutation.isPending || problems.length > 0}>
              {mutation.isPending ? "Saving…" : "Save changes"}
            </Button>
            {isTheme ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => setValue(defaultSettings.theme as unknown as Values)}
              >
                Reset to the Rudrabyte theme
              </Button>
            ) : null}
          </div>
        </div>
        {isTheme && validHex ? <ThemePreview theme={theme} /> : null}
      </form>
    </div>
  );
}
