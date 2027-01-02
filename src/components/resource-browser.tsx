"use client";

import { LayoutGrid, List, Search, X } from "lucide-react";
import { Suspense, startTransition, useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { toast, Toaster } from "sonner";
import { itemKey, useEngagement } from "@/stores/engagement";
import { useSearchParams } from "next/navigation";
import { readBrowserFilters, writeBrowserFilters, type BrowserFilters, type BrowserSort } from "@/lib/resource-browser-params";
import type { CardData } from "@/content/card";
import type { SourceId } from "@/content/types";
import { cn } from "@/lib/utils";
import { ResourceCard } from "./resource-card";

const PAGE = 48;
const VIEW_STORAGE_KEY = "resource-browser-view";

type BrowserProps = { items: CardData[]; sources: { id: SourceId; name: string }[]; keepOrder?: boolean; savedMode?: boolean };

const URL_CHANGED = "resource-browser-url-changed";
function subscribeToUrl(callback: () => void) {
  window.addEventListener("popstate", callback);
  window.addEventListener(URL_CHANGED, callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener(URL_CHANGED, callback);
  };
}
function getUrlQuery() {
  return window.location.search.slice(1);
}

/** Keep the default list in the prerendered HTML while query parameters load. */
export function ResourceBrowser(props: BrowserProps) {
  return (
    <Suspense fallback={<BrowserContent {...props} query="" />}>
      <BrowserWithParams {...props} />
    </Suspense>
  );
}

function BrowserWithParams(props: BrowserProps) {
  const routeParams = useSearchParams();
  // Next.js also notifies us when a Link or router navigation changes the URL.
  const query = useSyncExternalStore(subscribeToUrl, getUrlQuery, () => routeParams.toString());
  return <BrowserContent {...props} query={query} />;
}

function BrowserContent({ items, sources, keepOrder = false, savedMode, query }: BrowserProps & { query: string }) {
  const sourceIds = sources.length > 1 ? sources.map((s) => s.id) : [];
  const { filter: q, source, sort } = readBrowserFilters(new URLSearchParams(query), sourceIds, keepOrder);
  const deferredQ = useDeferredValue(q);

  function updateFilters(changes: Partial<BrowserFilters>, mode: "push" | "replace") {
    const url = new URL(window.location.href);
    const current = readBrowserFilters(url.searchParams, sourceIds, keepOrder);
    const href = writeBrowserFilters(url, { ...current, ...changes }, keepOrder);
    if (href === window.location.pathname + window.location.search + window.location.hash) return;
    if (mode === "push") window.history.pushState(null, "", href);
    else window.history.replaceState(null, "", href);
    window.dispatchEvent(new Event(URL_CHANGED));
  }
  const [view, setView] = useState<"grid" | "list">("grid");
  useEffect(() => {
    try {
      const savedView = localStorage.getItem(VIEW_STORAGE_KEY);
      if (savedView === "grid" || savedView === "list") startTransition(() => setView(savedView));
    } catch {}
  }, []);

  function selectView(nextView: "grid" | "list") {
    setView(nextView);
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, nextView);
    } catch {}
  }

  const [limit, setLimit] = useState(PAGE);
  const [removed, setRemoved] = useState<Set<string>>(() => new Set());
  const filterRef = useRef<HTMLInputElement>(null);
  const toggleSave = useEngagement((s) => s.toggleSave);
  const available = useMemo(() => savedMode ? items.filter((item) => !removed.has(itemKey(item.kind, item.slug))) : items, [items, removed, savedMode]);

  function markRemoved(key: string, on: boolean) {
    setRemoved((previous) => {
      const next = new Set(previous);
      if (on) next.add(key);
      else next.delete(key);
      return next;
    });
  }

  async function removeSaved(item: CardData) {
    const key = itemKey(item.kind, item.slug);
    markRemoved(key, true);
    filterRef.current?.focus();
    const ok = await toggleSave(item.kind, item.slug, false);
    if (!ok) {
      markRemoved(key, false);
      toast.error("Could not remove the bookmark.");
      return;
    }
    toast("Removed from saved", {
      duration: 8000,
      action: {
        label: "Undo",
        onClick: () => {
          markRemoved(key, false);
          void toggleSave(item.kind, item.slug, true).then((restored) => {
            if (!restored) {
              markRemoved(key, true);
              toast.error("Could not restore the bookmark.");
            }
          });
        },
      },
    });
  }

  const shown = useMemo(() => {
    const terms = deferredQ.toLowerCase().split(/\s+/).filter(Boolean);
    const out = available.filter(
      (i) =>
        (source === "all" || i.source === source) &&
        terms.every((t) => `${i.title} ${i.summary} ${i.tags.join(" ")} ${i.categoryName}`.toLowerCase().includes(t)),
    );
    if (sort === "newest") out.sort((a, b) => b.added.localeCompare(a.added));
    else if (sort === "az") out.sort((a, b) => a.title.localeCompare(b.title));
    else if (sort === "featured") out.sort((a, b) => Number(b.featured) - Number(a.featured));
    return out;
  }, [available, deferredQ, source, sort]);

  const cards = useMemo(() => shown.slice(0, limit).map((item) => (
    <ResourceCard key={`${item.kind}/${item.slug}`} item={item} />
  )), [shown, limit]);

  return (
    <div>
      {savedMode && <Toaster position="bottom-right" />}
      <div className="sticky top-16 z-20 -mx-1 mb-4 flex flex-wrap items-center gap-2 bg-bg/90 px-1 py-2 backdrop-blur">
        <label className="relative min-w-[200px] flex-1">
          <span className="sr-only">Filter</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
          <input
            ref={filterRef}
            value={q}
            onChange={(e) => {
              updateFilters({ filter: e.target.value }, "replace");
              setLimit(PAGE);
            }}
            placeholder={`Filter ${items.length} items…`}
            className="h-9 w-full rounded-lg border border-line bg-surface pl-9 pr-8 text-sm outline-none placeholder:text-subtle focus:border-brand"
          />
          {q && (
            <button onClick={() => { updateFilters({ filter: "" }, "replace"); setLimit(PAGE); }} aria-label="Clear filter" className="absolute right-2 top-1/2 -translate-y-1/2 text-subtle hover:text-fg">
              <X className="size-4" />
            </button>
          )}
        </label>
        {sources.length > 1 && (
          <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Source">
            {[{ id: "all" as const, name: "All" }, ...sources].map((s) => (
              <button
                key={s.id}
                role="radio"
                aria-checked={source === s.id}
                onClick={() => {
                  updateFilters({ source: s.id }, "push");
                  setLimit(PAGE);
                }}
                className={cn(
                  "h-9 rounded-lg px-3 text-sm font-medium transition",
                  source === s.id ? "bg-fg text-bg" : "text-dim hover:bg-surface hover:text-fg",
                )}
              >
                {s.name}
              </button>
            ))}
          </div>
        )}
        <select
          value={sort}
          onChange={(e) => {
            updateFilters({ sort: e.target.value as BrowserSort }, "push");
            setLimit(PAGE);
          }}
          aria-label="Sort"
          className="h-9 rounded-lg border border-line bg-surface px-2 text-sm text-fg outline-none"
        >
          {keepOrder && <option value="relevance">Best match</option>}
          <option value="featured">Featured</option>
          <option value="newest">Newest</option>
          <option value="az">A–Z</option>
        </select>
        <div className="hidden rounded-lg border border-line bg-surface p-0.5 sm:flex">
          {(["grid", "list"] as const).map((v) => (
            <button
              key={v}
              onClick={() => selectView(v)}
              aria-label={`${v} view`}
              aria-pressed={view === v}
              className={cn("rounded-md p-1.5", view === v ? "bg-surface-2 text-fg" : "text-subtle hover:text-fg")}
            >
              {v === "grid" ? <LayoutGrid className="size-4" /> : <List className="size-4" />}
            </button>
          ))}
        </div>
      </div>

      <p className="mb-3 text-sm text-dim" role="status">
        {shown.length} {shown.length === 1 ? "result" : "results"}
      </p>

      {savedMode && available.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line p-10 text-center">
          <p className="font-semibold">Nothing saved yet</p>
          <p className="mt-1 text-sm text-dim">Tap the bookmark on any card to keep it here.</p>
          <Link href="/components" className="mt-4 inline-flex h-9 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white">
            Browse components
          </Link>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line p-10 text-center text-sm text-dim">
          Nothing here yet. New items for this category are on the way.
        </div>
      ) : shown.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line p-10 text-center text-sm text-dim">
          Nothing matches “{q}”. Try a shorter word, or clear the source filter.
        </div>
      ) : (
        <div className={cn("grid gap-3", view === "grid" && "sm:grid-cols-2 xl:grid-cols-3")}>
          {savedMode ? shown.slice(0, limit).map((item) => (
            <ResourceCard key={`${item.kind}/${item.slug}`} item={item} onRemove={() => void removeSaved(item)} />
          )) : cards}
        </div>
      )}
      {shown.length > limit && (
        <div className="mt-6 flex flex-col items-center gap-2">
          <button
            onClick={() => setLimit((l) => l + PAGE)}
            className="h-10 rounded-lg border border-line bg-surface px-5 text-sm font-semibold hover:border-subtle"
          >
            Show more
          </button>
          <span className="text-xs text-subtle">
            Showing {limit} of {shown.length}
          </span>
        </div>
      )}
    </div>
  );
}
