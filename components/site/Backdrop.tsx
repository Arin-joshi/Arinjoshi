"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { CHAPTERS } from "@/lib/chapters";
import { clamp01, smooth, span } from "@/lib/motion";

/**
 * The studio behind everything. Each dark chapter is one pre-painted lighting layer, and
 * scrolling only fades between two of them, so the light changes without a hard edge or a repaint.
 */
export default function Backdrop() {
  const layers = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    let tops: number[] = [];
    const measure = () => {
      const sections = CHAPTERS.map((c) => document.getElementById(c.anchor));
      if (sections.every((s) => s !== null)) tops = sections.map((s) => s.getBoundingClientRect().top + scrollY);
    };
    const shown = CHAPTERS.map(() => -1);
    const paint = (i: number, opacity: number) => {
      const el = layers.current[i];
      if (!el || shown[i] === opacity) return;
      shown[i] = opacity;
      el.style.opacity = String(opacity);
      el.style.visibility = opacity > 0 ? "visible" : "hidden";
    };
    const tick = () => {
      if (!tops.length) return;
      const y = scrollY;
      let n = 0;
      while (n < CHAPTERS.length - 1 && tops[n + 1] <= y + 0.5) n++;
      const last = CHAPTERS.length - 1;
      const e = n < last ? clamp01((y + innerHeight - tops[n + 1]) / innerHeight) : 0;
      // A light sheet covers the studio, so the next lighting is already set up behind it.
      const under = CHAPTERS[n].sheet ? n + 1 : n;
      const over = !CHAPTERS[n].sheet && n < last && !CHAPTERS[n + 1].sheet ? smooth(span(e, 0.12, 0.88)) : 0;
      CHAPTERS.forEach((_, i) => paint(i, i === under ? 1 : i === n + 1 ? Math.round(over * 250) / 250 : 0));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    gsap.ticker.add(tick);
    return () => {
      observer.disconnect();
      gsap.ticker.remove(tick);
    };
  }, []);

  return (
    <div className="studio" aria-hidden="true">
      {CHAPTERS.map((c, i) => c.sheet ? null : (
        <div key={c.id} ref={(el) => { layers.current[i] = el; }} className={`lit lit-${c.id}`} style={i ? undefined : { opacity: 1, visibility: "visible" }} />
      ))}
      <div className="grain" />
    </div>
  );
}
