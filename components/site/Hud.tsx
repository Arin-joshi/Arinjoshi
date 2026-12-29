"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import PageLink from "./PageLink";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CHAPTERS } from "@/lib/chapters";
import { PERSONAL_INFO } from "@/constants";
import { scrollToAnchor } from "@/lib/scroller";
import { listenForTaps, restoreSound, setSound } from "@/lib/sound";
import { SocialCoins, SocialGlyphs } from "./Socials";
import { useDialog } from "./useDialog";

const FLOWING = new Set(["work", "skills", "contact"]);

/** The header with name, links and sound, and the menu. */
export default function Hud() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [sound, setPlaying] = useState(false);
  const topRef = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const closed = still ? { opacity: 0 } : { clipPath: "circle(0% at calc(100% - 60px) 32px)" };
  const panel = useDialog(open, () => setOpen(false));

  useEffect(() => {
    let tops: number[] = [];
    const measure = () => {
      const sections = CHAPTERS.map((c) => document.getElementById(c.anchor));
      // A late resize can arrive just after the page has been left.
      if (sections.every((s) => s !== null)) tops = sections.map((s) => s.getBoundingClientRect().top + scrollY);
    };
    const at = (y: number) => {
      let i = 0;
      while (i < tops.length - 1 && tops[i + 1] <= y) i++;
      return i;
    };
    const paint = (el: HTMLElement | null, i: number) => {
      if (!el || el.dataset.at === String(i)) return;
      el.dataset.at = String(i);
      el.dataset.flow = String(FLOWING.has(CHAPTERS[i].id));
      el.style.setProperty("--ink", CHAPTERS[i].ink);
      el.style.setProperty("--bg", CHAPTERS[i].bg);
    };
    const update = () => {
      if (!tops.length) return;
      const y = scrollY;
      const top = at(y + 34);
      // The phone's own status bar takes the colour of the chapter below it.
      if (topRef.current?.dataset.at !== String(top)) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", CHAPTERS[top].bg);
      paint(topRef.current, top);
      setActive(at(y + innerHeight / 2));
    };
    const refresh = () => {
      measure();
      update();
    };
    refresh();
    const observer = new ResizeObserver(refresh);
    observer.observe(document.body);
    addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      removeEventListener("scroll", update);
    };
  }, []);

  useEffect(() => {
    setPlaying(restoreSound());
    return listenForTaps();
  }, []);

  const go = (anchor: string) => {
    setOpen(false);
    // Wait for the dialog to release the scroll lock.
    requestAnimationFrame(() => requestAnimationFrame(() => scrollToAnchor(anchor)));
  };

  return (
    <>
      <header ref={topRef} className="hud hud-top">
        <a href="#about" className="hud-name" onClick={(e) => { e.preventDefault(); go("about"); }}>
          Arin Joshi
        </a>
        <SocialGlyphs ids={["linkedin", "instagram", "youtube", "github"]} />
        <nav aria-label="Main">
          <button type="button" className="hud-sound" data-sounds aria-pressed={sound} onClick={() => { setSound(!sound); setPlaying(!sound); }}>
            <span className="wave" aria-hidden="true"><i /><i /><i /><i /></span>
            <span className="hud-sound-text">Sound {sound ? "on" : "off"}</span>
          </button>
          <PageLink href="/resume">Resume</PageLink>
          <button type="button" className="hud-menu" data-sounds onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open}>
            Menu
          </button>
        </nav>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            tabIndex={-1}
            className="menu"
            data-lenis-prevent
            initial={closed}
            animate={still ? { opacity: 1 } : { clipPath: "circle(150% at calc(100% - 60px) 32px)" }}
            exit={closed}
            transition={{ duration: still ? 0.15 : 0.65, ease: [0.7, 0, 0.2, 1] }}
          >
            <button type="button" className="menu-close" data-sounds onClick={() => setOpen(false)}>
              Close
            </button>
            <ol>
              {CHAPTERS.map((c, i) => (
                <li key={c.id} style={{ "--i": i } as CSSProperties}>
                  <a href={`#${c.anchor}`} data-active={i === active} onClick={(e) => { e.preventDefault(); go(c.anchor); }}>
                    <span className="menu-ms">{c.ms}</span>
                    <span className="menu-label">{c.label}</span>
                  </a>
                </li>
              ))}
            </ol>
            <SocialCoins />
            <div className="menu-foot">
              <PageLink href="/resume">Resume</PageLink>
              <PageLink href="/about-arin-joshi">Full profile</PageLink>
              <a href={PERSONAL_INFO.socials.email}>Email</a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
