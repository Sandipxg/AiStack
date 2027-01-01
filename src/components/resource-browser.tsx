"use client";

import { LayoutGrid, List, Search, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { toast, Toaster } from "sonner";
import type { CardData } from "@/content/card";
import type { SourceId } from "@/content/types";
import { filterAndSortCards, PAGE_SIZE, type CatalogQuery, type Sort } from "@/lib/catalog-query";
import { readBrowserFilters, writeBrowserFilters, type BrowserFilters, type BrowserSort } from "@/lib/resource-browser-params";
import { cn } from "@/lib/utils";
import { itemKey, useEngagement } from "@/stores/engagement";
import { ResourceCard } from "./resource-card";

const FILTER_DEBOUNCE_MS = 180;

type BrowserProps = {
  items: CardData[];
  total?: number;
  sources: { id: SourceId; name: string }[];
  keepOrder?: boolean;
  savedMode?: boolean;
  query?: CatalogQuery;
};

type RemoteState = {
  key: string;
  items: CardData[];
  total: number;
  error: { message: string; offset: number; append: boolean } | null;
};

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

function makeQueryKey(q: string, source: SourceId | "all", sort: Sort) {
  return `${source}\0${sort}\0${q.trim()}`;
}

/** Keep the default list in the prerendered HTML while query parameters load. */
export function ResourceBrowser(props: BrowserProps) {
  return (
    <Suspense fallback={<BrowserContent {...props} urlQuery="" />}>
      <BrowserWithParams {...props} />
    </Suspense>
  );
}

function BrowserWithParams(props: BrowserProps) {
  const routeParams = useSearchParams();
  // Next.js also notifies us when a Link or router navigation changes the URL.
  const urlQuery = useSyncExternalStore(subscribeToUrl, getUrlQuery, () => routeParams.toString());
  return <BrowserContent {...props} urlQuery={urlQuery} />;
}

/**
 * Search, source filter, sort and pagination over a list of cards.
 * When `query` is provided (kind/category pages), only the first page is passed
 * from the server and subsequent pages/filters load from `/api/catalog`.
 */
function BrowserContent({ items, total, sources, keepOrder = false, savedMode, query, urlQuery }: BrowserProps & { urlQuery: string }) {
  const sourceIds = sources.length > 1 ? sources.map((s) => s.id) : [];
  const { filter: q, source, sort } = readBrowserFilters(new URLSearchParams(urlQuery), sourceIds, keepOrder);
  const deferredQ = useDeferredValue(q);
  const normalizedSort: Sort = sort === "relevance" ? "featured" : sort;
  const activeKey = makeQueryKey(q, source, normalizedSort);
  const defaultKey = makeQueryKey("", "all", "featured");
  const isDefaultQuery = activeKey === defaultKey;
  const allCount = total ?? items.length;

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
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [removed, setRemoved] = useState<Set<string>>(() => new Set());
  const filterRef = useRef<HTMLInputElement>(null);
  const toggleSave = useEngagement((s) => s.toggleSave);
  const available = useMemo(
    () => (savedMode ? items.filter((item) => !removed.has(itemKey(item.kind, item.slug))) : items),
    [items, removed, savedMode],
  );

  // Remote pagination/filter state (used only when `query` is passed).
  const [remoteState, setRemoteState] = useState<RemoteState | null>(null);
  const [extraDefault, setExtraDefault] = useState<CardData[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [defaultError, setDefaultError] = useState<{ message: string; offset: number; append: boolean } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const activeKeyRef = useRef(activeKey);

  useEffect(() => {
    activeKeyRef.current = activeKey;
  }, [activeKey]);

  useEffect(() => () => abortRef.current?.abort(), []);

  async function requestPage(
    params: { kind: CatalogQuery["kind"]; category?: string; q: string; source: SourceId | "all"; sort: Sort; offset: number },
    signal: AbortSignal,
  ) {
    const sp = new URLSearchParams({
      kind: params.kind,
      source: params.source,
      sort: params.sort,
      offset: String(params.offset),
      limit: String(PAGE_SIZE),
    });
    if (params.category) sp.set("category", params.category);
    if (params.q.trim()) sp.set("q", params.q.trim());
    const res = await fetch(`/api/catalog?${sp.toString()}`, { signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as { items: CardData[]; total: number };
  }

  // Fetch from `/api/catalog` whenever the URL selects a non-default query (covers typing, sort/source, direct URLs, Back/Forward).
  useEffect(() => {
    if (!query || isDefaultQuery) return;
    if (remoteState?.key === activeKey && !remoteState.error) return;

    const controller = new AbortController();
    const timer = setTimeout(() => {
      abortRef.current?.abort();
      abortRef.current = controller;
      requestPage(
        { kind: query.kind, category: query.category, q, source, sort: normalizedSort, offset: 0 },
        controller.signal,
      )
        .then((data) => {
          if (controller.signal.aborted || activeKeyRef.current !== activeKey) return;
          setRemoteState({ key: activeKey, items: data.items, total: data.total, error: null });
        })
        .catch((err) => {
          if (err instanceof DOMException && err.name === "AbortError") return;
          if (controller.signal.aborted || activeKeyRef.current !== activeKey) return;
          setRemoteState({
            key: activeKey,
            items: [],
            total: 0,
            error: { message: "Could not load items. Please try again.", offset: 0, append: false },
          });
        });
    }, q.trim() ? FILTER_DEBOUNCE_MS : 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
    // remoteState is intentionally read only to skip re-fetching an already loaded key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query?.kind, query?.category, activeKey, isDefaultQuery]);

  async function fetchManual(
    params: { q: string; source: SourceId | "all"; sort: Sort; offset: number },
    append: boolean,
  ) {
    if (!query) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const reqKey = makeQueryKey(params.q, params.source, params.sort);
    const reqIsDefault = reqKey === defaultKey;
    if (append) setLoadingMore(true);
    try {
      const data = await requestPage(
        { kind: query.kind, category: query.category, ...params },
        controller.signal,
      );
      if (controller.signal.aborted || activeKeyRef.current !== reqKey) return;
      if (reqIsDefault) {
        setDefaultError(null);
        setExtraDefault((prev) => (append ? [...prev, ...data.items] : data.items));
      } else {
        setRemoteState((prev) => ({
          key: reqKey,
          items: append && prev?.key === reqKey ? [...prev.items, ...data.items] : data.items,
          total: data.total,
          error: null,
        }));
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      if (controller.signal.aborted || activeKeyRef.current !== reqKey) return;
      const errInfo = { message: "Could not load items. Please try again.", offset: params.offset, append };
      if (reqIsDefault) setDefaultError(errInfo);
      else {
        setRemoteState((prev) => ({
          key: reqKey,
          items: prev?.key === reqKey ? prev.items : [],
          total: prev?.key === reqKey ? prev.total : 0,
          error: errInfo,
        }));
      }
    } finally {
      if (abortRef.current === controller) setLoadingMore(false);
    }
  }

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

  const clientShown = useMemo(
    () => (query ? [] : filterAndSortCards(available, { q: deferredQ, source, sort })),
    [query, available, deferredQ, source, sort],
  );

  const clientCards = useMemo(
    () =>
      clientShown.slice(0, limit).map((item) => (
        <ResourceCard
          key={`${item.kind}/${item.slug}`}
          item={item}
          onRemove={savedMode ? () => void removeSaved(item) : undefined}
        />
      )),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [clientShown, limit, savedMode],
  );

  const matchedRemote = !isDefaultQuery && remoteState?.key === activeKey ? remoteState : null;
  const loading = Boolean(query && !isDefaultQuery && !matchedRemote);
  const error = query ? (isDefaultQuery ? defaultError : matchedRemote?.error ?? null) : null;
  const defaultCards = useMemo(() => [...items, ...extraDefault], [items, extraDefault]);
  const visibleCards = query ? (isDefaultQuery ? defaultCards : matchedRemote?.items ?? []) : [];
  const shownCount = query ? (isDefaultQuery ? allCount : matchedRemote?.total ?? 0) : clientShown.length;
  const hasMore = query ? visibleCards.length < shownCount : clientShown.length > limit;

  function handleShowMore() {
    if (!query) {
      setLimit((l) => l + PAGE_SIZE);
      return;
    }
    if (loadingMore || loading) return;
    void fetchManual({ q, source, sort: normalizedSort, offset: visibleCards.length }, true);
  }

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
              setLimit(PAGE_SIZE);
            }}
            placeholder={`Filter ${query ? allCount : available.length} items…`}
            className="h-9 w-full rounded-lg border border-line bg-surface pl-9 pr-8 text-sm outline-none placeholder:text-subtle focus:border-brand"
          />
          {q && (
            <button
              type="button"
              onClick={() => {
                updateFilters({ filter: "" }, "replace");
                setLimit(PAGE_SIZE);
              }}
              aria-label="Clear filter"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-subtle hover:text-fg"
            >
              <X className="size-4" />
            </button>
          )}
        </label>
        {sources.length > 1 && (
          <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Source">
            {[{ id: "all" as const, name: "All" }, ...sources].map((s) => (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={source === s.id}
                onClick={() => {
                  updateFilters({ source: s.id }, "push");
                  setLimit(PAGE_SIZE);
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
            setLimit(PAGE_SIZE);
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
              type="button"
              onClick={() => setView(v)}
              aria-label={`${v} view`}
              aria-pressed={view === v}
              className={cn("rounded-md p-1.5", view === v ? "bg-surface-2 text-fg" : "text-subtle hover:text-fg")}
            >
              {v === "grid" ? <LayoutGrid className="size-4" /> : <List className="size-4" />}
            </button>
          ))}
        </div>
      </div>

      {(!error || visibleCards.length > 0) && (
        <p className="mb-3 text-sm text-dim" role="status">
          {loading ? "Loading…" : `${shownCount} ${shownCount === 1 ? "result" : "results"}`}
        </p>
      )}

      {error && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4 text-sm text-destructive" role="alert">
          <span>{error.message}</span>
          <button
            type="button"
            onClick={() => void fetchManual({ q, source, sort: normalizedSort, offset: error.offset }, error.append)}
            className="shrink-0 rounded-lg border border-line px-3 py-1 text-xs font-semibold text-fg hover:border-subtle"
          >
            Try again
          </button>
        </div>
      )}

      {savedMode && available.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line p-10 text-center">
          <p className="font-semibold">Nothing saved yet</p>
          <p className="mt-1 text-sm text-dim">Tap the bookmark on any card to keep it here.</p>
          <Link href="/components" className="mt-4 inline-flex h-9 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white">
            Browse components
          </Link>
        </div>
      ) : allCount === 0 ? (
        <div className="rounded-xl border border-dashed border-line p-10 text-center text-sm text-dim">
          Nothing here yet. New items for this category are on the way.
        </div>
      ) : !loading && !error && shownCount === 0 ? (
        <div className="rounded-xl border border-dashed border-line p-10 text-center text-sm text-dim">
          Nothing matches “{q}”. Try a shorter word, or clear the source filter.
        </div>
      ) : (
        <div
          aria-busy={loading || loadingMore}
          className={cn("grid gap-3 transition-opacity", view === "grid" && "sm:grid-cols-2 xl:grid-cols-3", loading && "opacity-60")}
        >
          {query
            ? visibleCards.map((item) => <ResourceCard key={`${item.kind}/${item.slug}`} item={item} />)
            : clientCards}
        </div>
      )}
      {hasMore && (
        <div className="mt-6 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={handleShowMore}
            aria-disabled={loadingMore || loading}
            className="h-10 rounded-lg border border-line bg-surface px-5 text-sm font-semibold hover:border-subtle aria-disabled:opacity-60"
          >
            {loadingMore ? "Loading…" : "Show more"}
          </button>
          <span className="text-xs text-subtle">
            Showing {query ? visibleCards.length : Math.min(limit, clientShown.length)} of {shownCount}
          </span>
        </div>
      )}
    </div>
  );
}
