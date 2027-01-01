"use client";

import { create } from "zustand";
import type { Kind } from "@/content/types";

export const itemKey = (kind: Kind, slug: string) => `${kind}/${slug}`;

type Counts = Record<string, [likes: number, saves: number]>;

interface EngagementState {
  liked: Set<string>;
  saved: Set<string>;
  /** Real totals from the database, keyed by "kind/slug". */
  counts: Counts;
  status: "idle" | "loading" | "ready" | "signed-out" | "error";
  load: () => Promise<void>;
  toggleLike: (kind: Kind, slug: string) => Promise<void>;
  toggleSave: (kind: Kind, slug: string, desired?: boolean) => Promise<boolean>;
}

function bump(counts: Counts, key: string, index: 0 | 1, delta: number): Counts {
  const cur = counts[key] ?? [0, 0];
  const next: [number, number] = [cur[0], cur[1]];
  next[index] = Math.max(0, next[index] + delta);
  return { ...counts, [key]: next };
}

const RETRY_DELAY_MS = 30_000;
const MAX_RETRY_DELAY_MS = 5 * 60_000;

/** Likes and saves for the signed-in user plus site-wide counts; loaded once per visit (retried after errors), updated optimistically. */
export const useEngagement = create<EngagementState>((set, get) => {
  let retryAt = 0;
  let failures = 0;

  function onOnline() {
    if (get().status !== "error") return;
    retryAt = 0;
    void get().load();
  }

  function resetRetry() {
    failures = 0;
    retryAt = 0;
    if (typeof window !== "undefined") window.removeEventListener("online", onOnline);
  }

  function recordError() {
    const delay = Math.min(RETRY_DELAY_MS * 2 ** failures, MAX_RETRY_DELAY_MS);
    failures += 1;
    retryAt = Date.now() + delay;
    if (typeof window !== "undefined") window.addEventListener("online", onOnline);
    set({ status: "error" });
  }

  async function toggle(kind: Kind, slug: string, which: "liked" | "saved", desired?: boolean) {
    const k = itemKey(kind, slug);
    const index = which === "liked" ? 0 : 1;
    const had = get()[which].has(k);
    const apply = (on: boolean) => {
      const nextSet = new Set(get()[which]);
      if (on) nextSet.add(k);
      else nextSet.delete(k);
      set({ [which]: nextSet, counts: bump(get().counts, k, index, on ? 1 : -1) } as Partial<EngagementState>);
    };
    const next = desired ?? !had;
    if (next !== had) apply(next);
    const res = await fetch(which === "liked" ? "/api/likes" : "/api/saves", {
      method: next ? "POST" : "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, slug }),
    }).catch(() => null);
    if (!res?.ok && next !== had) apply(had); // roll back
    return Boolean(res?.ok);
  }

  return {
    liked: new Set(),
    saved: new Set(),
    counts: {},
    status: "idle",
    load: async () => {
      const { status } = get();
      if (status === "loading" || status === "ready" || status === "signed-out") return;
      if (status === "error" && Date.now() < retryAt) return;
      set({ status: "loading" });
      const [me, stats] = await Promise.all([
        fetch("/api/me", { cache: "no-store" }).catch(() => null),
        fetch("/api/engagement").catch(() => null),
      ]);
      if (me?.status === 401) {
        resetRetry();
        return set({ status: "signed-out" });
      }
      if (!me?.ok) return recordError();
      const mine = (await me.json().catch(() => null)) as { liked?: string[]; saved?: string[] } | null;
      if (!mine) return recordError();
      const totals = stats?.ok ? ((await stats.json().catch(() => null)) as { counts?: Counts } | null) : null;
      resetRetry();
      set({
        liked: new Set(mine.liked ?? []),
        saved: new Set(mine.saved ?? []),
        counts: totals?.counts ?? {},
        status: "ready",
      });
    },
    toggleLike: async (kind, slug) => { await toggle(kind, slug, "liked"); },
    toggleSave: (kind, slug, desired) => toggle(kind, slug, "saved", desired),
  };
});

/** Compact number: 1.2k, 3.4m. */
export function formatCount(n: number) {
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0).replace(/\.0$/, "")}k`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}m`;
}
