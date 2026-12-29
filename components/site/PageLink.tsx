"use client";

import { useEffect, type ComponentProps, type MouseEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { play } from "@/lib/sound";

let arrived: (() => void) | null = null;

/** Tells a running transition that the new page is on screen. Lives in the layout. */
export function PageArrival() {
  const path = usePathname();
  useEffect(() => {
    arrived?.();
    arrived = null;
  }, [path]);
  return null;
}

/**
 * A link to another page of the site. The old page steps back and the new one rises in its place.
 * Browsers without view transitions, new tabs and reduced motion get an ordinary link.
 */
export default function PageLink({ onClick, ...props }: ComponentProps<typeof Link>) {
  const router = useRouter();
  const go = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    play("open", { gain: 0.5 });
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
    const href = String(props.href);
    const change = document.startViewTransition(
      () =>
        new Promise<void>((done) => {
          arrived = done;
          // Never hold the screen for a slow connection.
          setTimeout(done, 1200);
          router.push(href);
        })
    );
    // Browsers ignore the page while it moves. A click in that moment ends the movement and
    // goes to whatever is under it, so nobody has to click twice.
    const through = (click: globalThis.MouseEvent) => {
      if (click.target !== document.documentElement) return;
      change.skipTransition();
      change.finished.then(() => document.elementFromPoint(click.clientX, click.clientY)?.closest<HTMLElement>("a, button")?.click());
    };
    addEventListener("click", through);
    change.finished.finally(() => removeEventListener("click", through));
  };
  return <Link {...props} onClick={go} data-sounds />;
}
