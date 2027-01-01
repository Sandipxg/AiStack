import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { KINDS, search, type Kind } from "@/content";
import { toCard } from "@/content/card";
import { PageSkeleton } from "@/components/page-skeleton";
import { ResourceBrowser } from "@/components/resource-browser";
import { SearchShortcut } from "@/components/search-shortcut";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Search" };

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <Suspense fallback={<PageSkeleton variant="search" label="Loading search results" />}>
      <Results searchParams={searchParams} />
    </Suspense>
  );
}

async function Results({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const kindParam = typeof sp.kind === "string" ? sp.kind : "";
  const kind = KINDS.some((k) => k.id === kindParam) ? (kindParam as Kind) : undefined;
  const limit = 600;
  const all = q ? await search(q, undefined, Infinity) : [];
  const matches = kind ? all.filter((r) => r.kind === kind) : all;
  const shown = matches.slice(0, limit);
  const counts = Object.fromEntries(KINDS.map((k) => [k.id, all.filter((r) => r.kind === k.id).length]));

  return (
    <>
      <header className="mb-4 rounded-xl border border-line bg-surface p-5 sm:p-6">
        <p className="text-sm text-dim">Search results</p>
        <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">{q ? <>“{q}”</> : "Search the catalog"}</h1>
        <div className="mt-4 flex flex-wrap gap-2">
          <Chip href={`/search?q=${encodeURIComponent(q)}`} active={!kind} label="All" count={all.length} />
          {KINDS.map((k) => (
            <Chip key={k.id} href={`/search?q=${encodeURIComponent(q)}&kind=${k.id}`} active={kind === k.id} label={k.name} count={counts[k.id]} />
          ))}
        </div>
      </header>
      {matches.length > limit && (
        <p className="mb-3 text-sm text-dim">
          Showing the top {shown.length} of {matches.length} matching results.
        </p>
      )}
      {q ? (
        <ResourceBrowser key={`${q}/${kind ?? "all"}`} items={shown.map((r) => toCard(r))} sources={[]} keepOrder />
      ) : (
        <p className="rounded-xl border border-dashed border-line p-10 text-center text-sm text-dim">
          Press <SearchShortcut /> or / and type what you are building.
        </p>
      )}
    </>
  );
}

function Chip({ href, active, label, count }: { href: string; active: boolean; label: string; count: number }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition",
        active ? "bg-fg text-bg" : "border border-line bg-surface text-dim hover:border-subtle hover:text-fg",
      )}
    >
      {label}
      <span className={cn("text-[11px] tabular-nums", active ? "opacity-60" : "text-subtle")}>{count}</span>
    </Link>
  );
}
