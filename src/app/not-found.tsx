import Link from "next/link";
export default function NotFound() {
  return (
    <main id="main" className="mx-auto max-w-lg px-6 py-24">
      <p className="text-sm text-primary">404</p>
      <h1 className="mt-3 text-3xl font-bold">Page not found</h1>
      <p className="mt-4 text-muted">
        This page is unavailable or the address has changed.
      </p>
      <Link
        href="/"
        className="mt-7 inline-flex rounded-lg bg-primary px-5 py-3 text-sm text-background"
      >
        Back to school homepage
      </Link>
    </main>
  );
}
