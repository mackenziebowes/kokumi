import type { ScrollSpyPort, ScrollSpySignal } from "../ports/scroll-spy";

export function createScrollSpyObserver(): ScrollSpyPort {
  return {
    observe(ids: readonly string[], onSignal: (signal: ScrollSpySignal) => void): () => void {
      if (typeof window === "undefined" || typeof document === "undefined") return () => {};
      const cleanups: (() => void)[] = [];

      if (typeof IntersectionObserver !== "undefined") {
        const observer = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (entry.target.id) {
                onSignal({ type: "intersect", id: entry.target.id, isIntersecting: entry.isIntersecting });
              }
            }
          },
          { rootMargin: "-88px 0px -62% 0px", threshold: [0, 0.1] },
        );
        for (const id of ids) {
          const el = document.getElementById(id);
          if (el) observer.observe(el);
        }
        cleanups.push(() => observer.disconnect());
      }

      let lastAtBottom = false;
      const checkBottom = () => {
        const atBottom =
          window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
        if (atBottom !== lastAtBottom) {
          lastAtBottom = atBottom;
          onSignal({ type: "scroll_edge", atBottom });
        }
      };
      window.addEventListener("scroll", checkBottom, { passive: true });
      cleanups.push(() => window.removeEventListener("scroll", checkBottom));

      return () => {
        for (const fn of cleanups) fn();
      };
    },
  };
}
