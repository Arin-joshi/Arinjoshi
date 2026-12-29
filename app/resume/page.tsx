"use client";

import { useEffect, useState } from "react";
import PageLink from "@/components/site/PageLink";
import { PERSONAL_INFO } from "@/constants";

const { resume } = PERSONAL_INFO.socials;
/** The pages of the PDF as pictures, for phones. Export them again whenever the PDF changes. */
const PAGES = ["/work/resume-1.webp", "/work/resume-2.webp"];

export default function ResumePreviewPage() {
  // Phones cannot show a PDF inside a page, so they get its pages as pictures. Those also fill
  // the first moment everywhere else, while the PDF loads.
  const [viewer, setViewer] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => setViewer(matchMedia("(min-width: 768px) and (hover: hover)").matches && navigator.pdfViewerEnabled !== false), []);

  // The browser opens the PDF at the wrong size for a moment, so it fades in once it has settled.
  useEffect(() => {
    if (!viewer) return;
    const frame = document.querySelector<HTMLIFrameElement>(".resume-frame iframe")!;
    let timer = 0;
    const show = () => {
      timer = window.setTimeout(() => setReady(true), 700);
    };
    frame.addEventListener("load", show);
    // In case the load event came before this listener.
    const late = window.setTimeout(() => setReady(true), 4000);
    return () => {
      frame.removeEventListener("load", show);
      clearTimeout(timer);
      clearTimeout(late);
    };
  }, [viewer]);

  return (
    <div className="page">
      <header className="page-bar">
        <nav className="page-nav" aria-label="Resume">
          <PageLink href="/">Back</PageLink>
          <a href={resume} download="Arin_Joshi_Resume.pdf">Download</a>
        </nav>
      </header>
      <main className="resume-body">
        <h1 className="sr-only">Arin Joshi&apos;s resume</h1>
        {viewer ? (
          <div className="resume-frame" data-ready={ready}>
            {PAGES.map((src) => <img key={src} src={src} alt="" width={1639} height={2122} />)}
            <iframe src={`${resume}#toolbar=0&navpanes=0&view=FitH`} title="Arin Joshi's resume (PDF)" />
          </div>
        ) : (
          <a className="resume-pages" href={resume} aria-label="Open the resume PDF">
            {PAGES.map((src, i) => (
              <img key={src} src={src} alt={`Resume, page ${i + 1} of ${PAGES.length}`} width={1639} height={2122} loading={i ? "lazy" : "eager"} />
            ))}
          </a>
        )}
      </main>
    </div>
  );
}
