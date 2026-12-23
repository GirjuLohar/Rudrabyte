import type { ReactNode } from "react";
import { isSafeUrl } from "@backend/shared/cms/schema";
import { SmartLink } from "./SmartLink";

/** Inline formatting: **bold**, *italic* and [links](url). Built as elements, never raw HTML. */
function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${key}-${m.index}`;
    if (m[1]) out.push(<strong key={k}>{m[1]}</strong>);
    else if (m[2]) out.push(<em key={k}>{m[2]}</em>);
    else if (m[3] && m[4] && isSafeUrl(m[4]))
      out.push(
        <SmartLink key={k} href={m[4]} className="text-gold underline underline-offset-4">
          {m[3]}
        </SmartLink>,
      );
    else out.push(m[0]);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/**
 * A small, safe formatter for editor-written text: headings (#, ##, ###),
 * bullet and numbered lists, quotes (>), images and paragraphs.
 */
export function Markdown({ children, className }: { children: string; className?: string }) {
  const lines = (children ?? "").replace(/\r/g, "").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i] ?? "";
    const key = `b${i}`;
    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    const image = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(line.trim());
    if (!line.trim()) {
      i++;
    } else if (heading) {
      const Tag = heading[1]!.length === 1 ? "h2" : heading[1]!.length === 2 ? "h3" : "h4";
      blocks.push(
        <Tag
          key={key}
          className="font-display text-foreground mt-8 mb-3 text-xl font-semibold first:mt-0"
        >
          {inline(heading[2] ?? "", key)}
        </Tag>,
      );
      i++;
    } else if (image && isSafeUrl(image[2] ?? "")) {
      blocks.push(
        <img
          key={key}
          src={image[2]}
          alt={image[1]}
          loading="lazy"
          className="my-6 h-auto max-w-full rounded-md border object-contain"
        />,
      );
      i++;
    } else if (/^\s*([-*]|\d+\.)\s+/.test(line)) {
      const ordered = /^\s*\d+\./.test(line);
      const items: string[] = [];
      while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i] ?? "")) {
        items.push((lines[i] ?? "").replace(/^\s*([-*]|\d+\.)\s+/, ""));
        i++;
      }
      const List = ordered ? "ol" : "ul";
      blocks.push(
        <List
          key={key}
          className={
            ordered ? "my-4 list-decimal space-y-1.5 pl-6" : "my-4 list-disc space-y-1.5 pl-6"
          }
        >
          {items.map((it, n) => (
            <li key={n}>{inline(it, `${key}-${n}`)}</li>
          ))}
        </List>,
      );
    } else if (line.startsWith(">")) {
      const quote: string[] = [];
      while (i < lines.length && (lines[i] ?? "").startsWith(">")) {
        quote.push((lines[i] ?? "").replace(/^>\s?/, ""));
        i++;
      }
      blocks.push(
        <blockquote
          key={key}
          className="border-gold-soft text-foreground my-5 border-l-2 pl-4 italic"
        >
          {inline(quote.join(" "), key)}
        </blockquote>,
      );
    } else {
      const para: string[] = [];
      while (
        i < lines.length &&
        (lines[i] ?? "").trim() &&
        !/^(#{1,3}\s|>|\s*([-*]|\d+\.)\s+|!\[)/.test(lines[i] ?? "")
      ) {
        para.push(lines[i] ?? "");
        i++;
      }
      blocks.push(
        <p key={key} className="my-4 first:mt-0 last:mb-0">
          {inline(para.join(" "), key)}
        </p>,
      );
    }
  }
  return <div className={className ?? "text-muted-foreground leading-relaxed"}>{blocks}</div>;
}
