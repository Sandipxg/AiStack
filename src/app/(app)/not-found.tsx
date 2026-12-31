import Link from "next/link";

/** Renders inside AppLayout's PageShell without adding a nested <main> landmark. */
export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="font-mono text-sm text-subtle">404</p>
      <h1 className="mt-2 text-3xl font-black tracking-tight">Nothing here</h1>
      <p className="mt-2 text-dim">That page does not exist, or the item has moved to another category.</p>
      <Link href="/home" className="mt-6 inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white">
        Back home
      </Link>
    </div>
  );
}
