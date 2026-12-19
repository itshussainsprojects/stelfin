"use client";

import { useEffect, type ReactNode } from "react";
import Lenis from "lenis";

interface SmoothScrollProps {
  children: ReactNode;
}

/** Provide smooth scrolling without overriding the user's motion preference. */
export function SmoothScroll({ children }: SmoothScrollProps) {
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lenis: Lenis | undefined;
    let frame: number | undefined;

    function tick(time: number) {
      if (!lenis) return;
      lenis.raf(time);
      frame = requestAnimationFrame(tick);
    }

    function stop() {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = undefined;
      lenis?.destroy();
      lenis = undefined;
    }

    function syncPreference() {
      if (preference.matches) {
        stop();
      } else if (!lenis) {
        lenis = new Lenis({
          duration: 1.2,
          easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
          touchMultiplier: 1.5,
        });
        frame = requestAnimationFrame(tick);
      }
    }

    function handleAnchor(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.altKey ||
          event.ctrlKey || event.metaKey || event.shiftKey) return;
      const anchor = event.target instanceof Element ? event.target.closest("a") : null;
      if (!anchor || anchor.hasAttribute("download") ||
          (anchor.target && anchor.target !== "_self")) return;
      const href = anchor.getAttribute("href");
      if (!href?.startsWith("#") || href === "#") return;

      let id: string;
      try {
        id = decodeURIComponent(href.slice(1));
      } catch {
        return;
      }
      const target = document.getElementById(id);
      if (!target) return;

      // Focus immediately so Tab continues at the destination, even while scrolling.
      if (!target.hasAttribute("tabindex") && target.tabIndex < 0) {
        target.setAttribute("tabindex", "-1");
        target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
      }
      target.focus({ preventScroll: true });

      // With reduced motion, leave the fragment navigation and scrolling to the browser.
      if (lenis) {
        event.preventDefault();
        lenis.scrollTo(target, { offset: -80 });
      }
    }

    syncPreference();
    preference.addEventListener("change", syncPreference);
    document.addEventListener("click", handleAnchor);
    return () => {
      preference.removeEventListener("change", syncPreference);
      document.removeEventListener("click", handleAnchor);
      stop();
    };
  }, []);

  return <>{children}</>;
}
