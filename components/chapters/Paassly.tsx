"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { stage, type VendorKind } from "@/lib/stage";
import type { OpenProject } from "../site/Site";
import Chapter from "./Chapter";

const FILTERS: [VendorKind, string][] = [
  ["all", "All"],
  ["chai", "Chai"],
  ["snacks", "Snacks"],
  ["tailor", "Tailor"],
  ["mechanic", "Mechanic"],
];

export default function Paassly({ onOpen }: { onOpen: OpenProject }) {
  const [kind, setKind] = useState<VendorKind>(stage.vendor);
  const pick = (k: VendorKind) => {
    setKind(k);
    stage.vendor = k;
  };
  return (
    <Chapter id="paassly" length={2.6} ready={0.64} wall={<h2 className="word" data-letters>Paassly</h2>}>
      <div className="copy copy-low">
        <p className="lead">
          Street vendors are missing from most maps. With Paassly, a chai stall goes live and people nearby can see it&apos;s
          open and walk over.
        </p>
        <div className="chips" role="group" aria-label="Show on the demo map">
          {FILTERS.map(([k, label]) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => pick(k)}>
              {kind === k && <motion.span layoutId="chip" className="chip-thumb" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <span>{label}</span>
            </button>
          ))}
        </div>
        <div className="actions">
          <a className="btn" href="https://paassly.vercel.app" target="_blank" rel="noopener noreferrer">Open Paassly</a>
          <button type="button" className="btn btn-quiet" onClick={() => onOpen("proj-paassly")}>How it&apos;s built</button>
        </div>
      </div>
    </Chapter>
  );
}
