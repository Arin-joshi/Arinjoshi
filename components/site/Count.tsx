"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useReducedMotion } from "framer-motion";

/** A number that rolls to its new value instead of jumping. */
export default function Count({ value }: { value: number }) {
  const text = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);
  // React keeps the first value; from then on the effect below owns the text.
  const [first] = useState(value);
  const still = useReducedMotion();
  useEffect(() => {
    const el = text.current!;
    if (still || shown.current === value) {
      shown.current = value;
      el.textContent = String(value);
      return;
    }
    const run = animate(shown.current, value, {
      duration: 0.55,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        shown.current = v;
        el.textContent = String(Math.round(v));
      },
    });
    return () => run.stop();
  }, [value, still]);
  return <span ref={text}>{first}</span>;
}
