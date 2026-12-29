import type { CSSProperties, ReactNode } from "react";
import { chapter, type ChapterId } from "@/lib/chapters";

/** The colour letters fall into: 46% ink, the rest background. Both are six-digit hex colours. */
const shade = (ink: string, bg: string) => {
  const part = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return `rgb(${[0, 1, 2].map((i) => Math.round(part(ink, i) * 0.46 + part(bg, i) * 0.54)).join(" ")})`;
};

interface Props {
  id: ChapterId;
  /** Scroll length in viewport heights. Leave out for a chapter that simply flows. */
  length?: number;
  /** The share of that length after which the scene has played out. A scroll that stops earlier runs on to here. */
  ready?: number;
  /** Lettering painted on the studio wall, behind the 3D scene. */
  wall?: ReactNode;
  children: ReactNode;
}

/**
 * Layers, back to front: studio lighting (fixed), light sheets, wall lettering, 3D canvas (fixed), content.
 * The section must not create a stacking context, or the canvas could not sit between them.
 */
export default function Chapter({ id, length, ready, wall, children }: Props) {
  const c = chapter(id);
  const style = { "--bg": c.bg, "--ink": c.ink, "--shade": shade(c.ink, c.bg), ...(length ? { height: `calc(var(--screen, 1svh) * ${length * 100})` } : {}) } as CSSProperties;
  return (
    <section id={c.anchor} data-chapter={id} className={`ch ch-${id} ${length ? "ch-pinned" : "ch-flow"} ${c.sheet ? "ch-sheet" : ""}`} data-length={length} data-ready={ready} style={style}>
      {wall && <div className="wall">{wall}</div>}
      {length ? (
        <div className="pin" data-pin>{children}</div>
      ) : (
        <div className="flow">{children}</div>
      )}
    </section>
  );
}
