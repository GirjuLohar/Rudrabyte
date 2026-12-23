import { clarityId } from "./config";
import { hasConsent } from "./consent";

declare global {
  interface Window {
    clarity?: (...args: unknown[]) => void;
  }
}

let loaded = false;

/** Loads Microsoft Clarity only when a project ID exists and consent is granted. */
export function loadClarity() {
  if (typeof window === "undefined" || loaded) return;
  if (!clarityId || !hasConsent()) return;
  loaded = true;

  const script = document.createElement("script");
  script.async = true;
  script.defer = true;
  script.src = `https://www.clarity.ms/tag/${clarityId}`;
  document.head.appendChild(script);
}

export function clarityEvent(name: string) {
  if (!clarityId || !hasConsent()) return;
  window.clarity?.("event", name);
}
