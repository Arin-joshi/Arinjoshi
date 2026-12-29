"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import type { Project } from "@/types";
import { useDialog } from "./useDialog";

/** Side sheet with the full story of one project. */
export default function CaseStudy({ project, onClose }: { project: Project | null; onClose: () => void }) {
  const panel = useDialog(project !== null, onClose);
  // Swiping the sheet away is for fingers. With a mouse it would get in the way of selecting text.
  const touch = typeof window !== "undefined" && matchMedia("(pointer: coarse)").matches;
  return (
    <AnimatePresence>
      {project && (
        <motion.div key="shade" className="sheet-shade" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      )}
      {project && (
        <motion.div
          key="sheet"
          ref={panel}
          role="dialog"
          aria-modal="true"
          aria-labelledby="sheet-title"
          tabIndex={-1}
          className="sheet"
          data-lenis-prevent
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          // Settles without a bounce, and a swipe hands its speed over to the closing movement.
          transition={{ type: "spring", stiffness: 300, damping: 36, mass: 0.95 }}
          drag="x"
          dragListener={touch}
          dragDirectionLock
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={{ left: 0, right: 0.9 }}
          onDragEnd={(_, { offset, velocity }) => (offset.x > 130 || velocity.x > 550) && onClose()}
        >
          <div className="sheet-bar">
            <button type="button" data-sounds onClick={onClose}>Close</button>
            {project.liveUrl && (
              <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">Open the live site</a>
            )}
          </div>
          <h2 id="sheet-title">{project.title}</h2>
          <p className="sheet-lead">{project.tagline}</p>
          {project.imageUrl.startsWith("/work/") || project.id === "proj-education-walkthrough" || project.id === "proj-legiit" ? (
            <Image src={project.imageUrl} alt={`${project.title} home screen`} width={1600} height={1000} />
          ) : null}
          {project.metrics && (
            <dl className="sheet-facts">
              {project.metrics.map((m) => (
                <div key={m.label}>
                  <dt>{m.label}</dt>
                  <dd>{m.value}</dd>
                </div>
              ))}
            </dl>
          )}
          <h3>The problem</h3>
          <p>{project.problem}</p>
          <h3>What I built</h3>
          <p>{project.solution}</p>
          <ul>
            {project.description.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
          <h3>Built with</h3>
          <p>{project.architecture?.join(", ")}</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
