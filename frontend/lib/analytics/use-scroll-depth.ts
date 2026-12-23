import { useEffect, useRef } from "react";
import { track } from "./events";

const MILESTONES = [25, 50, 75, 90] as const;

/**
 * Fires `scroll_depth` once per milestone per page view.
 * Passive listener, throttled to animation frames — no event storms.
 */
export function useScrollDepth(pageKey: string) {
  const fired = useRef<Set<number>>(new Set());

  useEffect(() => {
    fired.current = new Set();
    let ticking = false;

    function measure() {
      ticking = false;
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable <= 0) return;
      const percent =
        ((window.scrollY + window.innerHeight) / (scrollable + window.innerHeight)) * 100;
      for (const m of MILESTONES) {
        if (percent >= m && !fired.current.has(m)) {
          fired.current.add(m);
          track("scroll_depth", { percent: m, page: pageKey });
        }
      }
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(measure);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    measure();
    return () => window.removeEventListener("scroll", onScroll);
  }, [pageKey]);
}
