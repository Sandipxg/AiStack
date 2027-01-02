"use client";

import Link from "next/link";

export default function ErrorPage({
  reset,
}: {
  error: unknown;
  reset: () => void;
}) {
  return (
    <main id="main" className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="font-mono text-sm text-subtle">Error</p>
      <h1 className="mt-2 text-3xl font-black tracking-tight">Something went wrong</h1>
      <p className="mt-2 text-dim">
        An unexpected error occurred while loading this page. Please try again, or head back home.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex h-10 cursor-pointer items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white transition hover:opacity-90"
        >
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex h-10 items-center rounded-lg border border-line bg-surface px-4 text-sm font-semibold text-fg transition hover:border-subtle"
        >
          Back home
        </Link>
      </div>
    </main>
  );
}
