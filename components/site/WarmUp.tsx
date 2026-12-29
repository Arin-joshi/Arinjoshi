"use client";

import { useEffect, useRef, useState } from "react";
import { FALLBACK_EVENT, READY_EVENT } from "@/lib/stage";
import { CHAPTERS } from "@/lib/chapters";

/**
 * Browsers compile their own drawing code the first time they meet each kind of shadow, gradient
 * or clipped text, and that can freeze a frame for 50 to 150 ms. This paints a tiny, practically
 * invisible sample of each while the page loads, so none of it happens in the middle of a scroll.
 */
export default function WarmUp() {
  const [on, setOn] = useState(false);
  const copies = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setOn(true);
    let timer = 0;
    const finish = () => (timer = window.setTimeout(() => setOn(false), 1200));
    addEventListener(READY_EVENT, finish);
    addEventListener(FALLBACK_EVENT, finish);
    return () => {
      clearTimeout(timer);
      removeEventListener(READY_EVENT, finish);
      removeEventListener(FALLBACK_EVENT, finish);
    };
  }, []);
  // Copies of the real text blocks, caught halfway through fading in. The browser prepares for
  // each combination separately, so only the real thing in the real state counts.
  useEffect(() => {
    if (!on) return;
    document.querySelectorAll<HTMLElement>(".ch-pinned .copy, .vendors").forEach((block) => {
      const box = document.createElement("div");
      box.className = `${block.closest(".ch")?.className ?? ""} warm-copy`;
      const copy = block.cloneNode(true) as HTMLElement;
      copy.querySelectorAll("[id], [name], [for]").forEach((el) => ["id", "name", "for"].forEach((a) => el.removeAttribute(a)));
      copy.querySelector("[data-on]")?.setAttribute("data-on", "true");
      copy.style.cssText = "opacity: 1; visibility: visible; transform: none; position: static";
      for (const line of copy.children) (line as HTMLElement).style.cssText = "opacity: 0.5; visibility: visible; transform: translate3d(0, 0.4px, 0)";
      box.append(copy);
      copies.current!.append(box);
    });
    // The header changes from light to dark ink over the light chapters, so that is rehearsed too.
    const header = document.querySelector<HTMLElement>("header.hud-top")!.cloneNode(true) as HTMLElement;
    header.querySelectorAll("a").forEach((a) => a.removeAttribute("href"));
    copies.current!.append(header);
    const timer = window.setTimeout(() => {
      header.style.setProperty("--ink", "#12161b");
      // Redrawing part of a layer is also a case of its own, so the samples move over a little.
      document.querySelectorAll<HTMLElement>(".warm > .btn").forEach((button) => (button.style.marginLeft = "1px"));
    }, 500);
    return () => clearTimeout(timer);
  }, [on]);
  if (!on) return null;
  return (
    <>
    {/* On its own, because a faded line drawn straight onto the page is a case of its own. */}
    <p className="warm-line lead" aria-hidden="true">Arin Joshi</p>
    <div className="warm" aria-hidden="true" inert>
      <div ref={copies} className="warm-copies" />
      {CHAPTERS.map((c) => (
        <div key={c.id} className={c.sheet ? `warm-large ch ch-sheet ch-${c.id}` : `lit lit-${c.id}`}>
          <span className="ltr">A</span>
        </div>
      ))}
      <div className="warm-large ch ch-sheet ch-face"><div className="wall"><div className="warm-turn" /></div></div>
      <div className="ch-sheet"><span className="btn">A</span><span className="btn btn-quiet">A</span></div>
      <span className="btn">A</span>
      <span className="btn btn-quiet">A</span>
      <span className="year">2</span>
      <div className="chips"><span className="chip-thumb" /></div>
      <div className="tally-dots"><i data-on="true" /><i /></div>
      <div className="console" />
      <div className="field"><input tabIndex={-1} disabled /></div>
      <div className="warm-large panel-form" />
      <div className="warm-large window">
        <span className="window-bar">a</span>
        {/* A plain colour: a real photo here would be measured as the page's largest picture. */}
        <img src="/work/plain.webp" alt="" width={900} height={900} />
      </div>
      <div className="hud hud-top" data-flow="true" />
      <span className="medal">
        <span className="medal-turn"><img src="/work/social/linkedin.webp" alt="" width={152} height={152} /></span>
      </span>
    </div>
    </>
  );
}
