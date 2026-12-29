"use client";

import { useEffect, useState } from "react";
import { FALLBACK_EVENT, READY_EVENT } from "@/lib/stage";

/** The unfinished coin: its rim turns gold as things load, and the core shows how far it is. */
export function LoadingCoin() {
  return (
    <div className="coin-wait" aria-hidden="true">
      <div className="coin-wait-disc">
        <div className="coin-wait-half"><i /></div>
        <div className="coin-wait-half"><i /></div>
        <div className="coin-wait-core" />
        <b />
        <span>Loading</span>
      </div>
    </div>
  );
}

/**
 * Holds the real coin's place in the intro when the page is open before the 3D scene is ready:
 * after coming back from another page, or once the loading screen has given up waiting.
 */
export default function CoinWait() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    let timer = 0;
    const leave = () => (timer = window.setTimeout(() => setOn(false), 900));
    addEventListener(READY_EVENT, leave);
    addEventListener(FALLBACK_EVENT, leave);
    return () => {
      clearTimeout(timer);
      removeEventListener(READY_EVENT, leave);
      removeEventListener(FALLBACK_EVENT, leave);
    };
  }, []);
  return on ? <LoadingCoin /> : null;
}
