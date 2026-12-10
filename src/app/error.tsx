"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main id="main" className="mx-auto max-w-lg px-6 py-24">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="mt-4 text-muted">
        We could not load this page. Please try again.
      </p>
      <button
        onClick={reset}
        className="mt-6 rounded-lg bg-primary px-5 py-3 text-background"
      >
        Try again
      </button>
    </main>
  );
}
