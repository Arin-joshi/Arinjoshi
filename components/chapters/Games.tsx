"use client";

import { useEffect, useRef, useState } from "react";
import type { Sparks } from "../site/sparks";
import { now, READY_EVENT, stage, TOSS, type Side } from "@/lib/stage";
import { land, play, ring } from "@/lib/sound";
import Count from "../site/Count";
import type { OpenProject } from "../site/Site";
import Chapter from "./Chapter";

const STAKE = 10;

export default function Games({ onOpen }: { onOpen: OpenProject }) {
  const host = useRef<HTMLDivElement>(null);
  const facing = useRef<Side>(stage.toss.to);
  const [busy, setBusy] = useState(false);
  const [pot, setPot] = useState(0);
  const [banked, setBanked] = useState(0);
  const [message, setMessage] = useState("Call it before it lands.");
  const [latency, setLatency] = useState<number | null>(null);

  useEffect(() => {
    let gone = false;
    let sparks: Sparks | null = null;
    let close = false;
    // Set up while the visitor reads the intro, not when they arrive: starting it mid-scroll drops frames.
    const start = async () => {
      try {
        const { createSparks } = await import("../site/sparks");
        if (gone) return;
        const made = await createSparks(host.current!);
        if (gone) return made.destroy();
        sparks = made;
        made.setRunning(close);
      } catch {
        // The game plays the same without them.
      }
    };
    const soon = () => (window.requestIdleCallback ?? setTimeout)(start);
    if (document.documentElement.dataset.gl === "on") soon();
    else addEventListener(READY_EVENT, soon, { once: true });
    const observer = new IntersectionObserver(([entry]) => {
      close = entry.isIntersecting;
      sparks?.setRunning(close);
    });
    observer.observe(host.current!);
    return () => {
      gone = true;
      observer.disconnect();
      removeEventListener(READY_EVENT, soon);
      sparks?.destroy();
    };
  }, []);

  const call = async (side: Side, tappedAt: number) => {
    if (busy) return;
    setBusy(true);
    setMessage(`You called ${side}.`);
    const result: Side = crypto.getRandomValues(new Uint8Array(1))[0] & 1 ? "tails" : "heads";
    stage.toss = { at: now(), from: facing.current, to: result };
    facing.current = result;
    ring(0.8);
    // Time from the tap to the first painted frame of the flip.
    requestAnimationFrame(() => {
      const channel = new MessageChannel();
      channel.port1.onmessage = () => setLatency(Math.max(1, Math.round(performance.now() - tappedAt)));
      channel.port2.postMessage(0);
    });
    await new Promise((done) => setTimeout(done, TOSS * 1000));
    land(0.9);
    if (!stage.reduced) navigator.vibrate?.(10);
    if (result === side) {
      const next = pot ? pot * 2 : STAKE;
      setPot(next);
      setMessage(`${result === "heads" ? "Heads" : "Tails"}. ${next} points in the pot. Double it or take it.`);
    } else {
      setMessage(pot ? `${result === "heads" ? "Heads" : "Tails"}. The pot is gone.` : `${result === "heads" ? "Heads" : "Tails"}. Try again.`);
      setPot(0);
    }
    setBusy(false);
  };
  const take = () => {
    play("done", { gain: 0.45 });
    setBanked(banked + pot);
    setPot(0);
    setMessage(`${pot} points banked.`);
  };

  return (
    <Chapter id="games" length={1.9} wall={<h2 className="word" data-letters>Call it</h2>}>
      <div ref={host} className="game" aria-hidden="true" />
      <div className="copy copy-game">
        <p className="lead">
          At NKB PlayTech I worked on 8+ live games where a slow screen costs a player the round. Here&apos;s a small one to
          play.
        </p>
        <div className="console">
          <p className="console-line" aria-live="polite"><span key={message}>{message}</span></p>
          <div className="actions calls" data-sounds>
            <button type="button" className="btn" disabled={busy} onClick={(e) => call("heads", e.timeStamp)}>Heads</button>
            <button type="button" className="btn" disabled={busy} onClick={(e) => call("tails", e.timeStamp)}>Tails</button>
            {pot > 0 && !busy && <button type="button" className="btn btn-quiet take" onClick={take}>Take {pot}{pot < 10000 && " points"}</button>}
          </div>
          <dl className="readout">
            <div><dt>In the pot</dt><dd><Count value={pot} /></dd></div>
            <div><dt>Banked</dt><dd><Count value={banked} /></dd></div>
            <div><dt>Tap to screen</dt><dd>{latency === null ? "–" : `${latency} ms`}</dd></div>
          </dl>
        </div>
        <button type="button" className="btn btn-quiet" onClick={() => onOpen("proj-realtime-games")}>How the real ones work</button>
      </div>
    </Chapter>
  );
}
