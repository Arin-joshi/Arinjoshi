"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { CHAPTER_EVENT, FALLBACK_EVENT, READY_EVENT, stage, type ChapterChange } from "@/lib/stage";
import { land, ring } from "@/lib/sound";
import type { Engine } from "./engine";
import { VENDORS, metresTo } from "./vendors";

const OVER_CONTENT = new Set(["work", "skills", "contact"]);

/** The fixed 3D canvas. Three.js loads after first paint, so text never waits for it. */
export default function Stage() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // A fresh canvas each time: once released, a WebGL canvas cannot be used again.
    const el = document.createElement("canvas");
    el.className = "stage";
    host.current!.append(el);
    let engine: Engine | null = null;
    let gone = false;
    let width = innerWidth;
    let observer: ResizeObserver | null = null;

    const tick = (_: number, delta: number) => {
      if (document.hidden || !engine) return;
      stage.scroll = window.scrollY;
      // The browser's own frame time: performance.now() wobbles by a few ms, which shows as judder.
      engine.frame(Number(document.timeline.currentTime ?? performance.now()) / 1000, Math.min(delta / 1000, 0.05));
    };
    const onResize = () => {
      // Mobile address bars change the height constantly; only a new width matters there.
      if (innerWidth === width && matchMedia("(pointer: coarse)").matches) {
        engine?.measure();
        return;
      }
      width = innerWidth;
      engine?.resize();
    };
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      gsap.to(stage.pointer, {
        x: (e.clientX / innerWidth) * 2 - 1,
        y: 1 - (e.clientY / innerHeight) * 2,
        duration: 1.1,
        ease: "power3.out",
        overwrite: true,
      });
    };

    // Grab the coin, spin it, and flick it upwards to throw it.
    let held: { id: number; x: number; y: number; at: number; up: number } | null = null;
    const root = document.documentElement;
    const over = (e: PointerEvent) =>
      Boolean(engine?.reachable(e.clientX, e.clientY)) && !(e.target as Element).closest?.("a, button, input, select, textarea, label, [role=dialog]");
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || !over(e)) return;
      if (e.pointerType === "mouse") e.preventDefault();
      held = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, up: 0 };
      engine!.grab();
      land(0.22);
      root.dataset.hand = "closed";
    };
    const onDrag = (e: PointerEvent) => {
      if (!held) {
        const hand = e.pointerType === "mouse" && over(e) ? "open" : "";
        if ((root.dataset.hand ?? "") !== hand) hand ? (root.dataset.hand = hand) : delete root.dataset.hand;
        return;
      }
      if (e.pointerId !== held.id) return;
      const seconds = Math.max(0.001, (e.timeStamp - held.at) / 1000);
      engine!.drag(e.clientX - held.x, e.clientY - held.y, seconds);
      held.up = held.up * 0.6 + ((held.y - e.clientY) / seconds) * 0.4;
      Object.assign(held, { x: e.clientX, y: e.clientY, at: e.timeStamp });
    };
    const onUp = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      const force = engine!.release(e.timeStamp - held.at > 90 ? 0 : held.up);
      if (force > 0.2) ring(force);
      held = null;
      delete root.dataset.hand;
    };

    const onChapter = (e: Event) => {
      const { id } = (e as CustomEvent<ChapterChange>).detail;
      document.documentElement.dataset.chapter = id;
      el.dataset.over = String(OVER_CONTENT.has(id));
    };

    (async () => {
      let made: typeof engine = null;
      try {
        // Checked on a spare canvas, because a failed attempt would spoil the real one.
        const probe = document.createElement("canvas").getContext("webgl2");
        if (!probe) throw new Error("WebGL 2 is unavailable");
        probe.getExtension("WEBGL_lose_context")?.loseContext();
        const [{ createEngine }] = await Promise.all([
          import("./engine"),
          // The coin and card are lettered in these fonts.
          document.fonts.load('900 64px "Anybody Variable"', "AJ100"),
          document.fonts.load('600 64px "Mona Sans Variable"', "Mesha"),
        ]);
        if (gone) return;
        made = await createEngine(el);
        await made.prepare();
        if (gone) return made.dispose();
        engine = made;
        // Catches a rotation or resize that happened during loading.
        engine.resize();
      } catch {
        made?.dispose();
        if (gone) return;
        document.documentElement.dataset.gl = "off";
        dispatchEvent(new Event(FALLBACK_EVENT));
        return;
      }
      observer = new ResizeObserver(() => engine?.measure());
      observer.observe(document.body);
      gsap.ticker.add(tick);
      document.documentElement.dataset.gl = "on";
      dispatchEvent(new Event(READY_EVENT));
      void engine.prepareRest();
    })();

    addEventListener("resize", onResize);
    addEventListener("pointermove", onPointer, { passive: true });
    addEventListener(CHAPTER_EVENT, onChapter);
    addEventListener("pointerdown", onDown);
    addEventListener("pointermove", onDrag, { passive: true });
    addEventListener("pointerup", onUp);
    addEventListener("pointercancel", onUp);
    return () => {
      gone = true;
      gsap.ticker.remove(tick);
      observer?.disconnect();
      removeEventListener("resize", onResize);
      removeEventListener("pointermove", onPointer);
      removeEventListener(CHAPTER_EVENT, onChapter);
      removeEventListener("pointerdown", onDown);
      removeEventListener("pointermove", onDrag);
      removeEventListener("pointerup", onUp);
      removeEventListener("pointercancel", onUp);
      delete root.dataset.hand;
      engine?.dispose();
      el.remove();
      delete document.documentElement.dataset.gl;
      delete document.documentElement.dataset.chapter;
    };
  }, []);

  return (
    <>
      <div ref={host} aria-hidden="true" />
      <div className="vendors" aria-hidden="true">
        {VENDORS.map((v, i) => (
          <span key={v.name} ref={(node) => { stage.vendorLabels[i] = node; }}>
            {v.name} <b>{metresTo(v)} m</b>
          </span>
        ))}
      </div>
    </>
  );
}
