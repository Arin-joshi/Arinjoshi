"use client";

/** Shown when the root layout itself fails, so it cannot rely on the site's stylesheet. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", alignContent: "end", gap: 20, padding: 32, boxSizing: "border-box", background: "#1c0408", color: "#f6eee8", fontFamily: "system-ui, sans-serif" }}>
        <h1 style={{ margin: 0, fontSize: "clamp(2.5rem, 9vw, 7rem)", lineHeight: 0.95 }}>The site failed to load</h1>
        <p style={{ margin: 0, fontSize: 20 }}>Try again. If it keeps happening, email thakararinjoshi@gmail.com.</p>
        <button type="button" onClick={reset} style={{ justifySelf: "start", padding: "16px 24px", border: 0, borderRadius: 12, background: "#eceff2", color: "#14171b", font: "inherit", fontWeight: 700, cursor: "pointer" }}>
          Try again
        </button>
      </body>
    </html>
  );
}
