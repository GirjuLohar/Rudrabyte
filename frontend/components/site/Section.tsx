import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Section({
  children,
  className,
  id,
  as: As = "section",
  labelledBy,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
  as?: "section" | "div";
  labelledBy?: string;
}) {
  return (
    <As
      id={id}
      aria-labelledby={labelledBy}
      className={cn("container-page py-16 md:py-24", className)}
    >
      {children}
    </As>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="text-gold font-display mb-4 text-xs tracking-[0.25em] uppercase">{children}</p>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  id,
  align = "left",
  level = 2,
}: {
  eyebrow?: string | undefined;
  title: ReactNode;
  description?: ReactNode | undefined;
  id?: string | undefined;
  align?: "left" | "center";
  level?: 1 | 2;
}) {
  const Tag = level === 1 ? "h1" : "h2";
  return (
    <div className={cn("max-w-3xl", align === "center" && "mx-auto text-center")}>
      {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
      <Tag
        id={id}
        className={cn(
          "font-display font-semibold text-balance",
          level === 1
            ? "text-4xl leading-[1.05] sm:text-5xl lg:text-6xl"
            : "text-3xl leading-tight sm:text-4xl",
        )}
      >
        {title}
      </Tag>
      {description ? (
        <p className="text-muted-foreground mt-5 text-base leading-relaxed sm:text-lg">
          {description}
        </p>
      ) : null}
    </div>
  );
}

export function PageHero({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="border-b">
      <div className="container-page py-16 md:py-24">
        <div className="reveal">
          <SectionHeading level={1} eyebrow={eyebrow} title={title} description={description} />
          {children ? <div className="mt-8">{children}</div> : null}
        </div>
      </div>
    </div>
  );
}
