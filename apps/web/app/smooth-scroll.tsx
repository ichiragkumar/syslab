"use client";

import { useEffect, useRef } from "react";
import Lenis from "lenis";

export function useSmoothScroll(routeKey: string) {
  const instance = useRef<Lenis | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lenis: Lenis | null = null;

    function start() {
      if (lenis) {
        lenis.destroy();
        lenis = null;
        instance.current = null;
      }
      if (reduced.matches) return;
      lenis = new Lenis({
        autoRaf: true,
        lerp: 0.1,
        smoothWheel: true,
        wheelMultiplier: 1,
        anchors: false,
      });
      instance.current = lenis;
    }

    start();
    reduced.addEventListener("change", start);
    return () => {
      reduced.removeEventListener("change", start);
      lenis?.destroy();
      instance.current = null;
    };
  }, []);

  useEffect(() => {
    if (instance.current) {
      instance.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [routeKey]);
}
