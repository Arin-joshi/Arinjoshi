import Image from "next/image";
import { PROJECTS } from "@/constants";
import type { OpenProject } from "../site/Site";
import Chapter from "./Chapter";

const find = (id: string) => PROJECTS.find((p) => p.id === id)!;
const CLIENTS = [
  {
    project: find("proj-education-walkthrough"),
    text: "School leaders watch a lesson, fill in a rubric and send feedback the same day. I built features across its Node.js APIs and server-rendered views.",
  },
  {
    project: find("proj-legiit"),
    text: "A U.S. marketplace for freelance services with live, paying customers. I shipped features in Laravel and React, and moved legacy pages to React.",
  },
];
const TOOLS = ["proj-jsx-to-tsx", "proj-spine-viewer", "proj-qr-matrix", "proj-resume-maker", "proj-company-website"].map(find);
const LINE: Record<string, string> = {
  "proj-jsx-to-tsx": "Paste HTML, get a clean React component.",
  "proj-spine-viewer": "Preview Spine 2D animations without opening a game engine.",
  "proj-qr-matrix": "QR codes with no sign-up and no ads.",
  "proj-resume-maker": "Write a resume with a live PDF preview.",
  "proj-company-website": "A MERN company site for Kotibox.",
};

export default function Work({ onOpen }: { onOpen: OpenProject }) {
  return (
    <Chapter id="work">
      <h2 className="big" data-rise>Client work</h2>
      <div className="clients">
        {CLIENTS.map(({ project, text }) => (
          <article key={project.id} className="client">
            <button type="button" className="window" onClick={() => onOpen(project.id)} aria-label={`Read about ${project.title}`} data-window>
              <span className="window-bar" aria-hidden="true">{new URL(project.liveUrl!).host.replace("www.", "")}</span>
              <Image src={project.imageUrl} alt={`${project.title} home page`} width={1891} height={907} sizes="(max-width: 800px) 100vw, 60vw" />
            </button>
            <div>
              <h3>{project.title.replace(" Freelance Marketplace", "")}</h3>
              <p>{text}</p>
              <button type="button" className="btn btn-quiet" onClick={() => onOpen(project.id)}>Read more</button>
            </div>
          </article>
        ))}
      </div>
      <h2 className="big" data-rise>Small tools</h2>
      <ul className="tools">
        {TOOLS.map((t) => (
          <li key={t.id}>
            <button type="button" onClick={() => onOpen(t.id)} data-tool={t.imageUrl.startsWith("/work/") ? t.imageUrl : undefined}>
              <span className="tool-name">{t.title.replace(" Global Tech Corporate Portal", "").replace(" Architect Pro", " Maker").replace("ATS ", "")}</span>
              <span className="tool-line">{LINE[t.id]}</span>
            </button>
          </li>
        ))}
      </ul>
    </Chapter>
  );
}
