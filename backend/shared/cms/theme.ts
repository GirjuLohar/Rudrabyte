import { defaultSettings, type SiteSettings } from "./defaults";

type Theme = SiteSettings["theme"];

function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** Reasons a theme can't be saved: it would hurt readability or hide the logo. */
export function themeProblems(t: Theme) {
  const problems: string[] = [];
  if (luminance(t.background) < 0.6 || luminance(t.surface) < 0.6)
    problems.push("Backgrounds must stay light so the logo remains fully visible.");
  if (contrast(t.text, t.background) < 4.5 || contrast(t.text, t.surface) < 4.5)
    problems.push("Text needs more contrast against the backgrounds to stay readable.");
  if (contrast(t.primary, "#ffffff") < 4.5)
    problems.push("The primary button colour is too light for its white label.");
  return problems;
}

const radius = { None: "0rem", Subtle: "0.375rem", Rounded: "0.75rem" } as const;
const buttonRadius = { Square: "0rem", Soft: "var(--radius-md)", Pill: "9999px" } as const;
const space = { Compact: "3.5rem", Comfortable: "5rem", Spacious: "7rem" } as const;

/**
 * CSS overrides for a theme. Only values that differ from the built-in
 * Rudrabyte theme are emitted, so the default look is exactly the stylesheet.
 */
export function themeCss(t: Theme, selector = ":root") {
  const d = defaultSettings.theme;
  const v: string[] = [];
  if (t.background !== d.background)
    v.push(`--background:${t.background};--card:${t.background};--popover:${t.background}`);
  if (t.surface !== d.surface)
    v.push(
      `--surface:${t.surface};--secondary:${t.surface};--muted:${t.surface};--sidebar:${t.surface}`,
    );
  if (t.text !== d.text)
    v.push(
      `--foreground:${t.text};--card-foreground:${t.text};--popover-foreground:${t.text};--muted-foreground:color-mix(in oklab, ${t.text} 72%, ${t.background})`,
    );
  if (t.primary !== d.primary) v.push(`--primary:${t.primary};--sidebar-primary:${t.primary}`);
  if (t.accent !== d.accent)
    v.push(
      `--gold-soft:${t.accent};--gold:color-mix(in oklab, ${t.accent} 68%, black);--ring:color-mix(in oklab, ${t.accent} 70%, transparent);--border-strong:color-mix(in oklab, ${t.accent} 55%, transparent)`,
    );
  if (t.headingFont !== d.headingFont) v.push(`--heading-font:"${t.headingFont}"`);
  if (t.bodyFont !== d.bodyFont) v.push(`--body-font:"${t.bodyFont}"`);
  if (t.radius !== d.radius)
    v.push(`--radius:${radius[t.radius as keyof typeof radius] ?? radius.Subtle}`);
  if (t.buttonStyle !== d.buttonStyle)
    v.push(
      `--button-radius:${buttonRadius[t.buttonStyle as keyof typeof buttonRadius] ?? buttonRadius.Soft}`,
    );
  if (t.spacing !== d.spacing)
    v.push(`--section-space:${space[t.spacing as keyof typeof space] ?? space.Comfortable}`);
  return v.length ? `${selector}{${v.join(";")}}` : "";
}

export function fontsHref(t: Theme) {
  const families = [...new Set([t.headingFont, t.bodyFont])]
    .map((f) => `family=${f.replace(/ /g, "+")}:wght@400;500;600;700`)
    .join("&");
  return `https://fonts.googleapis.com/css2?${families}&display=swap`;
}
