"use client";

import { useEffect, useState } from "react";
import { grahas, toJulian, type Graha } from "@/lib/ephemeris";
import { stage } from "@/lib/stage";
import type { OpenProject } from "../site/Site";
import Chapter from "./Chapter";

const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export default function GyaniAstro({ onOpen }: { onOpen: OpenProject }) {
  const [date, setDate] = useState("");
  const [rows, setRows] = useState<Graha[]>([]);

  const show = (value: string) => {
    setDate(value);
    const [y, m, d] = value.split("-").map(Number);
    if (!y || y < 1850 || y > 2050) return;
    // Noon in India on the chosen day.
    const jd = toJulian(new Date(Date.UTC(y, m - 1, d, 6, 30)));
    stage.jd = jd;
    setRows(grahas(jd));
  };
  useEffect(() => show(iso(new Date())), []);

  return (
    <Chapter id="gyaniastro" length={1.9} wall={<h2 className="word" data-letters>Gyani Astro</h2>}>
      <div className="copy copy-low">
        <p className="lead">
          Gyani Astro works out where the planets really were, in code, then draws your Vedic chart. AI only explains the
          result.
        </p>
        <div className="date">
          <label htmlFor="sky-date">Try your birthday</label>
          <input id="sky-date" type="date" min="1850-01-01" max="2050-12-31" value={date} onChange={(e) => show(e.target.value)} />
        </div>
        <ul className="grahas" aria-label="Planet positions, Lahiri sidereal, seen from Earth">
          {rows.map((g) => (
            <li key={g.key}><b>{g.name}</b> <span>{g.degree}° {g.rashi}</span></li>
          ))}
        </ul>
        <div className="actions">
          <a className="btn" href="https://gyaniastro.arinstechnology.in" target="_blank" rel="noopener noreferrer">Open Gyani Astro</a>
          <button type="button" className="btn btn-quiet" onClick={() => onOpen("proj-gyaniastro")}>How it&apos;s built</button>
        </div>
      </div>
    </Chapter>
  );
}
