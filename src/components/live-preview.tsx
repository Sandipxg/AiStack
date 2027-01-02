"use client";

import { Suspense, lazy, useSyncExternalStore, type ComponentType } from "react";
import { DEMO_LOADERS } from "@/registry/demo-loaders.generated";

/** One lazy component per demo, created once at module load; each is its own chunk. */
const DEMOS: Record<string, ComponentType> = Object.fromEntries(Object.entries(DEMO_LOADERS).map(([id, load]) => [id, lazy(load)]));

/** Previews written before packs existed live in one module. */
const Legacy = lazy(() => import("@/registry/previews").then((m) => ({ default: m.Preview }))) as ComponentType<{ id: string }>;

const Loading = () => <div className="h-24 w-full max-w-md animate-pulse rounded-xl bg-surface-2" role="status" aria-label="Loading preview" />;

const subscribe = () => () => {};

/**
 * Live demos run in the browser only (timers, dates and layout measurement
 * make no sense when prerendering), and a page only downloads the demo it shows.
 */
export function LivePreview({ id }: { id: string }) {
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  if (!mounted) return <Loading />;
  const Demo = DEMOS[id];
  return <Suspense fallback={<Loading />}>{Demo ? <Demo /> : <Legacy id={id} />}</Suspense>;
}
