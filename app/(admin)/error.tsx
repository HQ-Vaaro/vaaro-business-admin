"use client";

// Shown inside the shell when a page fails to load. The technical message and stack are never shown to the admin (digest only goes to server logs).
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="card banner-bad" role="alert">
      <h1>Something went wrong</h1>
      <p className="sub">This page could not be loaded. Nothing was changed. Please try again; if it keeps happening, tell the team and mention the time.</p>
      <button type="button" onClick={reset}>Try again</button>
    </section>
  );
}
