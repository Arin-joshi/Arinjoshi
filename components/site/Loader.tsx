"use client";

import { useEffect, useRef, useState } from "react";
import { trackLoading } from "@/lib/loading";
import { FALLBACK_EVENT, READY_EVENT } from "@/lib/stage";
import { LoadingCoin } from "./CoinWait";

/**
 * Covers the site on a first visit until everything on the page is ready, then the coin is tossed
 * away and the page opens. Plain HTML and CSS, so it is there before any script. If something
 * hangs, the stylesheet opens the page by itself after a while (loader-give-up).
 */
export default function Loader() {
  const [on, setOn] = useState(true);
  const cover = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = cover.current;
    if (!el) return;
    let timer = 0;
    let gone = false;
    const open = () => {
      if (gone || el.dataset.open) return;
      if (covered()) {
        el.dataset.open = "true";
        timer = window.setTimeout(() => setOn(false), 1100);
      } else setOn(false);
      // Pictures further down now load quietly, so scrolling never meets an empty frame.
      const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
      if (!saver) document.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((img) => (img.loading = "eager"));
    };
    const hold = (e: Event) => e.preventDefault();
    el.addEventListener("wheel", hold, { passive: false });

    let loading: ReturnType<typeof trackLoading> | null = null;
    if (document.querySelector(".ch-intro")) {
      // The 3D stage does the counting on the home page and says when it is ready.
      addEventListener(READY_EVENT, open);
      addEventListener(FALLBACK_EVENT, open);
      // It may have said so already.
      if (document.documentElement.dataset.gl) open();
    } else {
      loading = trackLoading();
      const pictures = [...document.images].filter((img) => img.loading !== "lazy" && !img.complete);
      const share = 0.55 / (pictures.length + 1);
      const jobs = pictures.map((img) => img.decode().catch(() => undefined));
      Promise.all([...jobs, document.fonts.ready].map((job) => loading!.step(share, Promise.resolve<unknown>(job))))
        .then(() => loading!.finish())
        .then(open);
    }
    return () => {
      gone = true;
      clearTimeout(timer);
      loading?.stop();
      el.removeEventListener("wheel", hold);
      removeEventListener(READY_EVENT, open);
      removeEventListener(FALLBACK_EVENT, open);
    };
  }, []);

  if (!on) return null;
  return (
    <div ref={cover} className="loader" data-lenis-prevent>
      <p className="sr-only" role="status">Loading</p>
      <LoadingCoin />
      <noscript>
        <style>{".loader{display:none}"}</style>
      </noscript>
    </div>
  );
}

/** Whether the loading screen is still in front of the page. */
export function covered() {
  const el = document.querySelector<HTMLElement>(".loader");
  return Boolean(el && !el.dataset.open && getComputedStyle(el).visibility === "visible");
}
