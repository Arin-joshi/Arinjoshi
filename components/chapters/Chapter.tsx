import type { CSSProperties, ReactNode } from "react";
import { chapter, type ChapterId } from "@/lib/chapters";

interface Props {
  id: ChapterId;
  /** Scroll length in viewport heights. Leave out for a chapter that simply flows. */
  length?: number;
  /** Lettering painted on the studio wall, behind the 3D scene. */
  wall?: ReactNode;
  children: ReactNode;
}

/**
 * Layers, back to front: studio lighting (fixed), light sheets, wall lettering, 3D canvas (fixed), content.
 * The section must not create a stacking context, or the canvas could not sit between them.
 */
export default function Chapter({ id, length, wall, children }: Props) {
  const c = chapter(id);
  const style = { "--bg": c.bg, "--ink": c.ink, ...(length ? { height: `${length * 100}svh` } : {}) } as CSSProperties;
  return (
    <section id={c.anchor} data-chapter={id} className={`ch ch-${id} ${length ? "ch-pinned" : "ch-flow"} ${c.sheet ? "ch-sheet" : ""}`} data-length={length} style={style}>
      {wall && <div className="wall">{wall}</div>}
      {length ? (
        <div className="pin" data-pin>{children}</div>
      ) : (
        <div className="flow">{children}</div>
      )}
    </section>
  );
}
