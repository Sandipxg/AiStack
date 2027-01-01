import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Bookmark } from "lucide-react";
import { getResource, type Kind } from "@/content";
import { toCard } from "@/content/card";
import { ResourceBrowserSkeleton } from "@/components/page-skeleton";
import { ResourceBrowser } from "@/components/resource-browser";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Saved" };

export default function SavedPage() {
  return (
    <>
      <header className="mb-4 rounded-xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <Bookmark className="size-5" />
          </span>
          <div>
            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">Saved</h1>
            <p className="mt-1 text-dim">Everything you bookmarked, ready to install or copy again.</p>
          </div>
        </div>
      </header>
      <Suspense fallback={<ResourceBrowserSkeleton label="Loading saved items" />}>
        <SavedList />
      </Suspense>
    </>
  );
}

async function SavedList() {
  const user = await getSessionUser();
  if (!user) return null;
  const rows = await getDb().savedItem.where({ userId: user.id }).select("kind", "slug").order({ createdAt: "DESC" });
  const items = (await Promise.all(rows.map((r) => getResource(r.kind as Kind, r.slug)))).filter((r) => r != null);
  if (!items.length) {
    return (
      <div className="rounded-xl border border-dashed border-line p-10 text-center">
        <p className="font-semibold">Nothing saved yet</p>
        <p className="mt-1 text-sm text-dim">Tap the bookmark on any card to keep it here.</p>
        <Link href="/components" className="mt-4 inline-flex h-9 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white">
          Browse components
        </Link>
      </div>
    );
  }
  return <ResourceBrowser items={items.map((r) => toCard(r))} sources={[]} keepOrder savedMode />;
}
