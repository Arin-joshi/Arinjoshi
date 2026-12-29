"use client";

import { useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { now, STAMP_GOAL, stage } from "@/lib/stage";
import { play } from "@/lib/sound";
import type { OpenProject } from "../site/Site";
import Chapter from "./Chapter";

export default function Laavo({ onOpen }: { onOpen: OpenProject }) {
  const [count, setCount] = useState(stage.stamps);
  const touched = useRef(false);
  const set = (n: number) => {
    if (n === stage.stamps) return;
    if (n > stage.stamps) {
      stage.stampedAt = now();
      // Heard at the moment of contact, coming from the slot. A full card gets a warm finish.
      const pan = ((n - 1) % 5) * 0.12;
      play("stamp", { gain: 0.9, rate: 0.97 + Math.random() * 0.06, pan, delay: 0.09 });
      if (n === STAMP_GOAL) play("done", { gain: 0.6, delay: 0.75 });
    } else if (n === 0 && touched.current) play("close", { gain: 0.6, delay: 0.2 });
    stage.stamps = n;
    setCount(n);
  };

  // Scrolling presses the first three; the visitor does the rest.
  useGSAP(() => {
    ScrollTrigger.create({
      trigger: "#laavo",
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        if (touched.current) return;
        const target = Math.min(3, Math.floor(self.progress * 6));
        if (target > stage.stamps) set(stage.stamps + 1);
      },
    });
  });

  const full = count >= STAMP_GOAL;
  const press = () => {
    touched.current = true;
    set(full ? 0 : count + 1);
    // A tap you can feel, on phones that allow it.
    if (!stage.reduced) navigator.vibrate?.(full ? 6 : 14);
  };

  return (
    <Chapter id="laavo" length={2.3} ready={0.52} wall={<h2 className="word word-low" data-letters>Laavo</h2>}>
      <div className="copy copy-high">
        <p className="lead">
          Paper loyalty cards get lost. Laavo puts the card behind a QR code at the counter: scan it, collect points in the
          browser, skip the app.
        </p>
        <div className="actions">
          <button type="button" className="btn" data-sounds onClick={press}>{full ? "Start a new card" : "Stamp the card"}</button>
          <button type="button" className="btn btn-quiet" onClick={() => onOpen("proj-laavo")}>How it&apos;s built</button>
        </div>
        <div className="tally">
          <span className="tally-dots" aria-hidden="true">
            {Array.from({ length: STAMP_GOAL }, (_, i) => <i key={i} data-on={i < count} />)}
          </span>
          <p className="note" aria-live="polite">{full ? "That's a free chai." : `${count} of ${STAMP_GOAL} stamps`}</p>
        </div>
      </div>
    </Chapter>
  );
}
