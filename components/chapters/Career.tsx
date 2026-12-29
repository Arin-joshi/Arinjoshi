"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { EXPERIENCE } from "@/constants";
import { careerTrack, clamp01, smooth, span } from "@/lib/motion";
import { land, ring } from "@/lib/sound";
import { stage } from "@/lib/stage";
import Chapter from "./Chapter";

const JOBS = [...EXPERIENCE].reverse();
const YEARS = ["2023", "23–26", "2026"];
/** One line per job. The full list lives on the profile page and the resume. */
const SUMMARY: Record<string, string> = {
  "exp-celebal": "My first production React: 10+ reusable components and responsive layouts, reviewed by senior engineers.",
  "exp-nkb": "8+ live multiplayer games over WebSockets, with 1,000+ players in a room and round updates under 150 ms at p95.",
  "exp-aipxperts": "Features for Education Walkthrough, used in 3,500+ schools, and for Legiit, a U.S. freelance marketplace. Moved 10+ legacy PHP pages to React.",
};

export default function Career() {
  const wall = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const flash = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    let job = 0;
    let last = 0;
    let flying = false;
    const years = [...wall.current!.children].map((panel) => [...panel.querySelectorAll<HTMLElement>("i")]);
    const lines = [...track.current!.children].map((panel) => [...panel.children] as HTMLElement[]);
    const move = (p: number, velocity: number) => {
      const at = careerTrack(p, JOBS.length);
      const x = `translate3d(${-at * 100}vw,0,0)`;
      wall.current!.style.transform = track.current!.style.transform = x;
      if (!stage.reduced) {
        // Each line has its own depth: the big ones lead and the small ones follow, and the year
        // spreads apart in flight and closes up as the coin lands.
        lines.forEach((parts, j) => {
          const off = at - j;
          const away = Math.abs(off);
          if (away > 1) return;
          parts.forEach((line, k) => {
            line.style.transform = `translate3d(${(off * (k - 1) * 4.5).toFixed(3)}vw,0,0)`;
            line.style.opacity = (1 - smooth(span(away, 0.06 + k * 0.03, 0.42 + k * 0.03))).toFixed(3);
          });
          years[j].forEach((digit, k) => {
            digit.style.transform = `translate3d(${(Math.sin(Math.PI * clamp01(away)) * (k - (years[j].length - 1) / 2) * 4).toFixed(3)}vw,0,0)`;
          });
        });
      }
      const calm = !stage.reduced && Math.abs(velocity) < 5000;
      const inAir = Math.abs(at - Math.round(at)) > 0.004;
      if (inAir !== flying) {
        flying = inAir;
        if (calm && p > 0 && p < 1) flying ? ring(0.4) : land(0.55);
      }
      const now = Math.round(at);
      if (now === job) return;
      job = now;
      // Strobe flash. Barely there, at most twice a second, and never while skimming past.
      if (!calm || performance.now() - last < 500) return;
      last = performance.now();
      flash.current?.animate([{ opacity: 0.045 }, { opacity: 0 }], { duration: 700, easing: "cubic-bezier(.1,.8,.3,1)" });
    };
    ScrollTrigger.create({
      trigger: "#experience",
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => move(self.progress, self.getVelocity()),
      onRefresh: (self) => move(self.progress, 0),
    });
  });

  return (
    <Chapter
      id="career"
      length={4.6}
      wall={
        <div className="fill" data-leave>
          <div ref={wall} className="track" aria-hidden="true">
            {YEARS.map((y) => (
              <div key={y} className="panel"><span className="year">{[...y].map((c, i) => <i key={i}>{c}</i>)}</span></div>
            ))}
          </div>
        </div>
      }
    >
      <h2 className="sr-only">Career</h2>
      <div ref={flash} className="flash" aria-hidden="true" />
      <div className="fill" data-leave>
        <div ref={track} className="track">
          {JOBS.map((job) => (
            <article key={job.id} className="panel job">
              <p className="job-when">{job.period.replace(" - ", " to ")}</p>
              <h3>{job.company.replace(" Pvt. Ltd", "")}</h3>
              <p className="job-role">{job.role}, {job.location?.split(",")[0]}</p>
              <p className="job-text">{SUMMARY[job.id]}</p>
            </article>
          ))}
        </div>
      </div>
    </Chapter>
  );
}
