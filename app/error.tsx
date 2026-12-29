"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Route error:", error);
  }, [error]);

  return (
    <main className="stop">
      <h1 className="page-title">The coin got stuck</h1>
      <p className="lead">This page failed to load. Try again, or go back to the start.</p>
      <div className="actions">
        <button type="button" className="btn" onClick={reset}>Try again</button>
        <Link className="link" href="/">Go to the portfolio</Link>
      </div>
      {error.digest && <p>Reference: {error.digest}</p>}
    </main>
  );
}
