import { Link } from "@tanstack/react-router";
import monogram from "@/assets/rudrabyte-monogram.png.asset.json";
import { useSite } from "@/lib/cms/queries";
import { cn } from "@/lib/utils";

// Intrinsic sizes of the built-in artwork, so the browser reserves the right shape.
const intrinsic: Record<string, { width: number; height: number }> = {
  [monogram.url]: { width: 1254, height: 1254 },
};

/**
 * The full Rudrabyte logo. It is always shown complete: the height is set and
 * the width follows the artwork's own proportions (object-contain), so it can
 * never be cropped, stretched or clipped — including a logo replaced in the admin.
 */
export function Logo({
  className,
  variant = "light",
  size = "md",
}: {
  className?: string;
  /** "light" for white or cream backgrounds, "dark" for dark bands. */
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
}) {
  const { brand } = useSite().settings;
  const src = (variant === "dark" ? brand.logoDark : brand.logo) || monogram.url;
  const isBuiltInMonogram = src === monogram.url;
  return (
    <Link
      to="/"
      aria-label={`${brand.companyName} — home`}
      className={cn("inline-flex shrink-0 items-center gap-2.5", className)}
    >
      <img
        src={src}
        alt={`${brand.companyName} — ${brand.tagline}`}
        {...intrinsic[src]}
        className={cn(
          "w-auto max-w-full object-contain",
          size === "sm" && "h-10",
          size === "md" && "h-11 md:h-12",
          size === "lg" && "h-20 md:h-24",
          // Lets the white backdrop of the light artwork blend into cream surfaces.
          variant === "light" ? "mix-blend-multiply" : "rounded-lg bg-white p-0.5",
        )}
      />
      {isBuiltInMonogram ? (
        <span
          className={cn(
            "font-display font-semibold tracking-[0.12em] uppercase",
            size === "sm" && "text-base",
            size === "md" && "text-lg md:text-xl",
            size === "lg" && "text-2xl md:text-3xl",
          )}
        >
          {brand.companyName.toLowerCase() === "rudrabyte" ? (
            <>
              RUDRA<span className="text-gold">BYTE</span>
            </>
          ) : (
            brand.companyName
          )}
        </span>
      ) : null}
    </Link>
  );
}
