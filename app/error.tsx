"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="lost">
      <h1>This page didn&apos;t load</h1>
      <p>Something went wrong on our side.</p>
      <button className="button" type="button" onClick={reset}>Try again</button>
    </main>
  );
}
