import { useEffect, useRef } from "react";

const EVENTS = ["mousemove", "keydown", "click", "scroll", "touchstart"];

/** Signs the admin out after a period with no interaction. */
export function useInactivityLogout(onTimeout: () => void, minutes = 30) {
  const cb = useRef(onTimeout);
  cb.current = onTimeout;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(() => cb.current(), minutes * 60 * 1000);
    };
    EVENTS.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    reset();
    return () => {
      clearTimeout(timer);
      EVENTS.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [minutes]);
}
