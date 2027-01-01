import type { Kind } from "@/content/types";
import {
  buildIndexedEntries,
  isSearchIndex,
  rankPaletteEntries,
  type IndexedSearchEntry,
  type PaletteGroup,
} from "./search-palette-rank";

export type SearchWorkerRequest =
  | { type: "load" }
  | { type: "abort-load" }
  | { type: "search"; requestId: number; query: string; kind: Kind | "all" };

export type SearchWorkerResponse =
  | { type: "ready" }
  | { type: "error"; needsSignIn: boolean }
  | { type: "results"; requestId: number; groups: PaletteGroup[]; totals: Record<string, number> };

let indexed: IndexedSearchEntry[] | null = null;
let inFlight: AbortController | null = null;

function post(message: SearchWorkerResponse) {
  self.postMessage(message);
}

async function loadIndex() {
  if (indexed) {
    post({ type: "ready" });
    return;
  }
  if (inFlight) return;

  const controller = new AbortController();
  inFlight = controller;

  try {
    const response = await fetch("/search-index.json", {
      credentials: "same-origin",
      signal: controller.signal,
    });
    if (controller.signal.aborted) return;
    if (!response.ok) {
      post({ type: "error", needsSignIn: response.status === 401 });
      return;
    }
    const data: unknown = await response.json();
    if (controller.signal.aborted) return;
    if (!isSearchIndex(data)) throw new Error("Invalid search index");
    indexed = buildIndexedEntries(data);
    post({ type: "ready" });
  } catch {
    if (!controller.signal.aborted) {
      post({ type: "error", needsSignIn: false });
    }
  } finally {
    if (inFlight === controller) inFlight = null;
  }
}

self.addEventListener("message", (event: MessageEvent<SearchWorkerRequest>) => {
  const message = event.data;
  if (message.type === "load") {
    void loadIndex();
  } else if (message.type === "abort-load") {
    inFlight?.abort();
    inFlight = null;
  } else if (message.type === "search") {
    if (!indexed) {
      post({ type: "results", requestId: message.requestId, groups: [], totals: {} });
      return;
    }
    const { groups, totals } = rankPaletteEntries(indexed, message.query, message.kind);
    post({ type: "results", requestId: message.requestId, groups, totals });
  }
});
