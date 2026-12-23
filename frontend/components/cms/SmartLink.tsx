import type { MouseEvent, ReactNode } from "react";
import { useRouter } from "@tanstack/react-router";

/**
 * A link whose destination comes from editable content. Addresses inside the
 * site change page without a reload; anything else opens normally.
 */
export function SmartLink({
  href,
  children,
  className,
  onClick,
  ...rest
}: {
  href: string;
  children: ReactNode;
  className?: string | undefined;
  onClick?: (() => void) | undefined;
  "aria-label"?: string | undefined;
  "aria-current"?: "page" | undefined;
}) {
  const router = useRouter();
  const internal = href.startsWith("/") && !href.startsWith("/api/");
  function go(e: MouseEvent<HTMLAnchorElement>) {
    onClick?.();
    if (!internal || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    void router.navigate({ href });
  }
  const external = /^https?:/.test(href);
  return (
    <a
      href={href}
      onClick={go}
      className={className}
      {...(external ? { target: "_blank", rel: "noreferrer noopener" } : {})}
      {...rest}
    >
      {children}
    </a>
  );
}
