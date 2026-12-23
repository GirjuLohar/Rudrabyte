import { useId, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { Json } from "@backend/shared/supabase-types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Markdown } from "@/components/cms/Markdown";
import type { Field } from "@backend/shared/cms/schema";
import { MediaPicker } from "./MediaPicker";

export type Values = { [key: string]: Json };
type Change = (value: Json) => void;

function MediaField({
  value,
  onChange,
  kind,
}: {
  value: string;
  onChange: Change;
  kind: "image" | "video";
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-3">
      {value ? (
        <div className="bg-surface flex h-20 w-28 items-center justify-center rounded-md border p-1">
          {kind === "image" ? (
            <img src={value} alt="" className="max-h-full max-w-full object-contain" />
          ) : (
            <span className="text-muted-foreground text-xs">Video selected</span>
          )}
        </div>
      ) : null}
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        {value ? "Change" : `Choose ${kind}`}
      </Button>
      {value ? (
        <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
          Remove
        </Button>
      ) : null}
      <MediaPicker open={open} onOpenChange={setOpen} kind={kind} onPick={(m) => onChange(m.url)} />
    </div>
  );
}

function MarkdownField({ id, value, onChange }: { id: string; value: string; onChange: Change }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [preview, setPreview] = useState(false);
  function wrap(before: string, after = "", linePrefix = false) {
    const el = ref.current;
    if (!el) return;
    const { selectionStart: a, selectionEnd: b } = el;
    const selected = value.slice(a, b) || "text";
    const next = linePrefix
      ? `${value.slice(0, a)}${selected
          .split("\n")
          .map((l) => before + l)
          .join("\n")}${value.slice(b)}`
      : `${value.slice(0, a)}${before}${selected}${after}${value.slice(b)}`;
    onChange(next);
    el.focus();
  }
  const tools: [string, string, () => void][] = [
    ["B", "Bold", () => wrap("**", "**")],
    ["I", "Italic", () => wrap("*", "*")],
    ["H2", "Heading", () => wrap("## ", "", true)],
    ["H3", "Sub-heading", () => wrap("### ", "", true)],
    ["• List", "Bullet list", () => wrap("- ", "", true)],
    ["1. List", "Numbered list", () => wrap("1. ", "", true)],
    ["“ ”", "Quote", () => wrap("> ", "", true)],
    ["Link", "Link", () => wrap("[", "](https://)")],
  ];
  return (
    <div className="rounded-md border">
      <div className="bg-surface flex flex-wrap items-center gap-1 border-b p-1.5">
        {tools.map(([label, title, run]) => (
          <Button
            key={title}
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            aria-label={title}
            title={title}
            disabled={preview}
            onClick={run}
          >
            {label}
          </Button>
        ))}
        <Button
          type="button"
          variant={preview ? "default" : "outline"}
          size="sm"
          className="ml-auto h-7 px-2 text-xs"
          onClick={() => setPreview((v) => !v)}
        >
          {preview ? "Edit" : "Preview"}
        </Button>
      </div>
      {preview ? (
        <div className="min-h-40 p-3 text-sm">
          <Markdown>{value}</Markdown>
        </div>
      ) : (
        <Textarea
          id={id}
          ref={ref}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={10}
          className="rounded-none border-0 font-mono text-sm shadow-none focus-visible:ring-0"
        />
      )}
    </div>
  );
}

function move<T>(list: T[], from: number, to: number) {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item as T);
  return next;
}

function ItemsField({
  field,
  value,
  onChange,
}: {
  field: Field;
  value: Values[];
  onChange: Change;
}) {
  const blank = Object.fromEntries(
    (field.itemFields ?? []).map((f) => [f.name, f.type === "bool" ? true : ""]),
  );
  return (
    <div className="space-y-3">
      {value.map((item, i) => (
        <div key={i} className="bg-surface/60 rounded-md border p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-muted-foreground text-xs">Item {i + 1}</span>
            <span className="flex gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7"
                aria-label="Move up"
                disabled={i === 0}
                onClick={() => onChange(move(value, i, i - 1))}
              >
                <ArrowUp className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7"
                aria-label="Move down"
                disabled={i === value.length - 1}
                onClick={() => onChange(move(value, i, i + 1))}
              >
                <ArrowDown className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7"
                aria-label="Remove item"
                onClick={() => onChange(value.filter((_, n) => n !== i))}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </span>
          </div>
          <RecordForm
            fields={field.itemFields ?? []}
            value={item}
            onChange={(next) => onChange(value.map((v, n) => (n === i ? next : v)))}
            compact
          />
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={() => onChange([...value, blank])}>
        <Plus /> Add item
      </Button>
    </div>
  );
}

function ImagesField({ value, onChange }: { value: string[]; onChange: Change }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <ul className="flex flex-wrap gap-2">
        {value.map((src, i) => (
          <li key={src} className="bg-surface relative flex h-20 w-28 rounded-md border p-1">
            <img src={src} alt="" className="size-full object-contain" />
            <button
              type="button"
              aria-label="Remove image"
              onClick={() => onChange(value.filter((_, n) => n !== i))}
              className="bg-background absolute -top-2 -right-2 rounded-full border p-1"
            >
              <Trash2 className="size-3" />
            </button>
          </li>
        ))}
      </ul>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-2"
        onClick={() => setOpen(true)}
      >
        <Plus /> Add image
      </Button>
      <MediaPicker
        open={open}
        onOpenChange={setOpen}
        onPick={(m) => !value.includes(m.url) && onChange([...value, m.url])}
      />
    </div>
  );
}

export function FieldInput({
  field,
  value,
  onChange,
}: {
  field: Field;
  value: Json;
  onChange: Change;
}) {
  const id = useId();
  const text = typeof value === "string" ? value : "";
  let control;
  switch (field.type) {
    case "bool":
      return (
        <div className="flex items-center justify-between gap-4 rounded-md border px-3 py-2">
          <Label htmlFor={id} className="font-normal">
            {field.label}
            {field.help ? (
              <span className="text-muted-foreground block text-xs">{field.help}</span>
            ) : null}
          </Label>
          <Switch id={id} checked={value === true} onCheckedChange={onChange} />
        </div>
      );
    case "textarea":
      control = (
        <Textarea id={id} value={text} rows={3} onChange={(e) => onChange(e.target.value)} />
      );
      break;
    case "markdown":
      control = <MarkdownField id={id} value={text} onChange={onChange} />;
      break;
    case "image":
    case "video":
      control = <MediaField value={text} onChange={onChange} kind={field.type} />;
      break;
    case "number":
      control = (
        <Input
          id={id}
          type="number"
          value={typeof value === "number" ? value : 0}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-32"
        />
      );
      break;
    case "select":
      control = (
        <Select value={text} onValueChange={onChange}>
          <SelectTrigger id={id}>
            <SelectValue placeholder="Choose…" />
          </SelectTrigger>
          <SelectContent>
            {(field.options ?? []).map((o) => (
              <SelectItem key={o} value={o}>
                {o}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
      break;
    case "list":
      control = (
        <Textarea
          id={id}
          rows={4}
          placeholder="One per line"
          value={Array.isArray(value) ? value.join("\n") : ""}
          onChange={(e) => onChange(e.target.value.split("\n"))}
        />
      );
      break;
    case "items":
      control = (
        <ItemsField
          field={field}
          value={(Array.isArray(value) ? value : []) as Values[]}
          onChange={onChange}
        />
      );
      break;
    case "images":
      control = (
        <ImagesField value={(Array.isArray(value) ? value : []) as string[]} onChange={onChange} />
      );
      break;
    case "datetime":
      control = (
        <Input
          id={id}
          type="datetime-local"
          className="w-60"
          value={
            text
              ? new Date(new Date(text).getTime() - new Date().getTimezoneOffset() * 60000)
                  .toISOString()
                  .slice(0, 16)
              : ""
          }
          onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : null)}
        />
      );
      break;
    case "color":
      control = (
        <div className="flex items-center gap-2">
          <input
            id={id}
            type="color"
            value={text || "#000000"}
            onChange={(e) => onChange(e.target.value)}
            className="size-10 cursor-pointer rounded-md border p-1"
          />
          <Input
            value={text}
            aria-label={`${field.label} hex value`}
            onChange={(e) => onChange(e.target.value)}
            className="w-28 font-mono"
          />
        </div>
      );
      break;
    default:
      control = <Input id={id} value={text} onChange={(e) => onChange(e.target.value)} />;
  }
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>
        {field.label}
        {field.required ? <span className="text-destructive"> *</span> : null}
      </Label>
      {control}
      {field.help ? <p className="text-muted-foreground text-xs">{field.help}</p> : null}
    </div>
  );
}

/** A form generated from field definitions — used by every admin module. */
export function RecordForm({
  fields,
  value,
  onChange,
  compact = false,
}: {
  fields: readonly Field[];
  value: Values;
  onChange: (next: Values) => void;
  compact?: boolean;
}) {
  return (
    <div className={compact ? "space-y-3" : "space-y-5"}>
      {fields.map((f) => (
        <FieldInput
          key={f.name}
          field={f}
          value={value[f.name] ?? null}
          onChange={(v) => onChange({ ...value, [f.name]: v })}
        />
      ))}
    </div>
  );
}
