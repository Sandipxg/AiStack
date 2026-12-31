import { cn } from "@/lib/utils";

export type PageSkeletonVariant = "list" | "detail" | "search" | "home" | "connect" | "saved";

function Bone({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("rounded-md bg-line/65 motion-safe:animate-pulse", className)} />;
}

function CardSkeleton() {
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="aspect-[16/10] border-b border-line bg-line/45 motion-safe:animate-pulse" />
      <div className="flex items-start gap-2 p-4">
        <div className="min-w-0 flex-1 space-y-2">
          <Bone className="h-5 w-3/4 bg-line/75" />
          <div className="space-y-1.5">
            <Bone className="h-3.5 w-full rounded bg-line/55" />
            <Bone className="h-3.5 w-5/6 rounded bg-line/55" />
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Bone className="size-7 bg-line/50" />
          <Bone className="size-7 bg-line/50" />
        </div>
      </div>
    </div>
  );
}

function BrowserSkeletonBody({ count = 6 }: { count?: number }) {
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2 py-2">
        <Bone className="h-9 min-w-[200px] flex-1 rounded-lg border border-line bg-surface" />
        <Bone className="h-9 w-28 rounded-lg border border-line bg-surface" />
        <Bone className="hidden h-9 w-[68px] rounded-lg border border-line bg-surface sm:block" />
      </div>
      <Bone className="mb-3 h-4 w-20 rounded bg-line/55" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: count }, (_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    </>
  );
}

/** Skeleton matching ResourceBrowser's sticky toolbar, result count, and card grid. */
export function ResourceBrowserSkeleton({ count = 6, label = "Loading items" }: { count?: number; label?: string }) {
  return (
    <div role="status" aria-busy="true" aria-label={label}>
      <span className="sr-only">{label}…</span>
      <div aria-hidden="true">
        <BrowserSkeletonBody count={count} />
      </div>
    </div>
  );
}

function PillRow({ widths }: { widths: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {widths.map((w, i) => (
        <Bone key={i} className={cn("h-8 rounded-full border border-line bg-surface", w)} />
      ))}
    </div>
  );
}

function ListSkeleton() {
  return (
    <>
      <div className="mb-6">
        <div className="mb-3 flex items-center gap-1.5">
          <Bone className="h-3.5 w-10 rounded" />
          <Bone className="h-3.5 w-2 rounded bg-line/40" />
          <Bone className="h-3.5 w-24 rounded" />
        </div>
        <div className="flex items-baseline gap-3">
          <Bone className="h-9 w-52 rounded-lg bg-line/75" />
          <Bone className="h-5 w-12 rounded" />
        </div>
        <Bone className="mt-2.5 h-4 w-full max-w-2xl rounded bg-line/55" />
        <div className="mt-5">
          <PillRow widths={["w-16", "w-24", "w-28", "w-20", "w-32", "w-24", "w-20"]} />
        </div>
      </div>
      <BrowserSkeletonBody />
    </>
  );
}

function DetailSkeleton() {
  return (
    <>
      <div className="grid gap-4 xl:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-4">
          <Bone className="h-8 w-20 rounded-lg" />
          <div className="rounded-xl border border-line bg-surface p-5 sm:p-6">
            <div className="mb-3 flex items-center gap-1.5">
              <Bone className="h-4 w-24 rounded" />
              <Bone className="h-4 w-2 rounded bg-line/40" />
              <Bone className="h-4 w-28 rounded" />
            </div>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <Bone className="h-9 w-2/3 min-w-[180px] rounded-lg bg-line/75 sm:h-10" />
              <Bone className="h-9 w-40 shrink-0 rounded-lg border border-line bg-surface-2" />
            </div>
            <div className="mt-3 max-w-2xl space-y-2">
              <Bone className="h-4 w-full rounded bg-line/55" />
              <Bone className="h-4 w-4/5 rounded bg-line/55" />
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              <Bone className="h-5 w-14 rounded-full bg-line/50" />
              <Bone className="h-5 w-20 rounded-full bg-line/50" />
              <Bone className="h-5 w-16 rounded-full bg-line/50" />
            </div>
          </div>

          <div className="rounded-xl border border-line bg-surface p-5">
            <Bone className="mb-3 h-5 w-24 rounded bg-line/75" />
            <div className="min-h-[260px] rounded-lg border border-line bg-line/40 motion-safe:animate-pulse" />
          </div>

          <div className="rounded-xl border border-line bg-surface p-5">
            <Bone className="mb-3 h-5 w-20 rounded bg-line/75" />
            <Bone className="h-24 w-full rounded-lg border border-line bg-surface-2" />
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-line bg-brand-soft p-4">
            <Bone className="h-4 w-28 rounded bg-line/75" />
            <Bone className="mt-2 h-3.5 w-4/5 rounded bg-line/55" />
            <div className="mt-3 rounded-lg border border-line bg-surface p-3">
              <div className="space-y-2">
                <Bone className="h-3.5 w-full rounded bg-line/55" />
                <Bone className="h-3.5 w-5/6 rounded bg-line/55" />
                <Bone className="h-3.5 w-2/3 rounded bg-line/55" />
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <Bone className="h-3.5 w-32 rounded bg-line/55" />
              <Bone className="h-7 w-16 rounded-md bg-line/65" />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8">
        <Bone className="mb-3 h-6 w-44 rounded bg-line/75" />
        <div className="grid gap-3 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </div>
    </>
  );
}

function SearchSkeleton() {
  return (
    <>
      <div className="mb-4 rounded-xl border border-line bg-surface p-5 sm:p-6">
        <Bone className="h-4 w-24 rounded bg-line/55" />
        <Bone className="mt-2 h-8 w-60 rounded-lg bg-line/75 sm:h-9" />
        <div className="mt-4">
          <PillRow widths={["w-16", "w-28", "w-24", "w-24", "w-28"]} />
        </div>
      </div>
      <BrowserSkeletonBody />
    </>
  );
}

function HomeSkeleton() {
  return (
    <>
      <div className="mb-8 rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <Bone className="h-9 w-64 rounded-lg bg-line/75 sm:h-10 sm:w-80" />
        <Bone className="mt-3 h-4 w-full max-w-xl rounded bg-line/55" />
      </div>
      <div className="space-y-10">
        {Array.from({ length: 2 }, (_, section) => (
          <div key={section}>
            <div className="mb-3 flex items-end justify-between gap-4">
              <div className="flex items-start gap-3">
                <Bone className="mt-0.5 size-10 shrink-0 rounded-xl bg-brand-soft" />
                <div className="space-y-2">
                  <Bone className="h-5 w-52 rounded bg-line/75" />
                  <Bone className="h-3.5 w-72 max-w-full rounded bg-line/55" />
                </div>
              </div>
              <Bone className="hidden h-4 w-16 rounded sm:block" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 3 }, (_, i) => (
                <CardSkeleton key={i} />
              ))}
            </div>
          </div>
        ))}
        <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          <div className="space-y-4 rounded-2xl border border-line bg-surface p-6">
            <Bone className="h-4 w-36 rounded bg-line/65" />
            <Bone className="h-6 w-2/3 rounded bg-line/75" />
            <div className="space-y-3 pt-1">
              <Bone className="h-10 w-full rounded-lg bg-line/45" />
              <Bone className="h-10 w-full rounded-lg bg-line/45" />
              <Bone className="h-10 w-full rounded-lg bg-line/45" />
            </div>
            <Bone className="h-10 w-full rounded-lg border border-line bg-surface-2" />
          </div>
          <div className="space-y-4 rounded-2xl border border-line bg-surface p-6">
            <Bone className="h-6 w-40 rounded bg-line/75" />
            <div className="space-y-3 pt-1">
              <Bone className="h-4 w-full rounded bg-line/55" />
              <Bone className="h-4 w-5/6 rounded bg-line/55" />
              <Bone className="h-4 w-11/12 rounded bg-line/55" />
              <Bone className="h-4 w-4/5 rounded bg-line/55" />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function ConnectSkeleton() {
  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <Bone className="size-10 rounded-xl bg-line/75" />
          <Bone className="h-6 w-32 rounded-full bg-line/55" />
        </div>
        <Bone className="mt-5 h-9 w-64 rounded-lg bg-line/75 sm:h-10 sm:w-80" />
        <div className="mt-3 max-w-2xl space-y-2">
          <Bone className="h-4 w-full rounded bg-line/55" />
          <Bone className="h-4 w-4/5 rounded bg-line/55" />
        </div>
        <Bone className="mt-6 h-11 w-full max-w-xl rounded-xl border border-line bg-surface-2" />
        <div className="mt-4 flex flex-wrap gap-6">
          <Bone className="h-4 w-40 rounded bg-line/50" />
          <Bone className="h-4 w-32 rounded bg-line/50" />
          <Bone className="h-4 w-32 rounded bg-line/50" />
        </div>
      </div>

      <div>
        <Bone className="h-7 w-64 rounded bg-line/75" />
        <Bone className="mt-2 mb-4 h-4 w-56 rounded bg-line/55" />
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="flex flex-wrap gap-1 border-b border-line bg-surface-2/60 p-2">
            {["w-28", "w-20", "w-20", "w-24", "w-32", "w-20"].map((w, i) => (
              <Bone key={i} className={cn("h-9 rounded-lg bg-line/55", w)} />
            ))}
          </div>
          <div className="space-y-4 p-5 sm:p-6">
            <Bone className="h-6 w-32 rounded bg-line/75" />
            <Bone className="h-4 w-56 rounded bg-line/55" />
            <Bone className="h-24 w-full rounded-xl border border-line bg-surface-2" />
          </div>
        </div>
      </div>

      <div>
        <Bone className="h-7 w-48 rounded bg-line/75" />
        <Bone className="mt-2 mb-4 h-4 w-72 max-w-full rounded bg-line/55" />
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="rounded-xl border border-line bg-surface p-4">
              <div className="space-y-2">
                <Bone className="h-4 w-full rounded bg-line/55" />
                <Bone className="h-4 w-4/5 rounded bg-line/55" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <Bone className="h-7 w-52 rounded bg-line/75" />
        <Bone className="mt-2 mb-4 h-4 w-80 max-w-full rounded bg-line/55" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="rounded-xl border border-line bg-surface p-4">
              <div className="flex items-center gap-2">
                <Bone className="size-8 rounded-lg bg-brand-soft" />
                <Bone className="h-4 w-28 rounded bg-line/75" />
              </div>
              <div className="mt-3 space-y-1.5">
                <Bone className="h-3.5 w-full rounded bg-line/55" />
                <Bone className="h-3.5 w-3/4 rounded bg-line/55" />
              </div>
              <Bone className="mt-3 h-6 w-full rounded-md bg-surface-2" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SavedSkeleton() {
  return (
    <>
      <div className="mb-4 rounded-xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <Bone className="size-11 shrink-0 rounded-xl bg-brand-soft" />
          <div className="min-w-0 flex-1 space-y-2">
            <Bone className="h-8 w-28 rounded-lg bg-line/75 sm:h-9" />
            <Bone className="h-4 w-full max-w-sm rounded bg-line/55" />
          </div>
        </div>
      </div>
      <BrowserSkeletonBody />
    </>
  );
}

/** Accessible, theme-aware skeleton matching the shape of each app route. */
export function PageSkeleton({ variant = "list", label = "Loading page" }: { variant?: PageSkeletonVariant; label?: string }) {
  return (
    <div role="status" aria-busy="true" aria-label={label}>
      <span className="sr-only">{label}…</span>
      <div aria-hidden="true">
        {variant === "list" && <ListSkeleton />}
        {variant === "detail" && <DetailSkeleton />}
        {variant === "search" && <SearchSkeleton />}
        {variant === "home" && <HomeSkeleton />}
        {variant === "connect" && <ConnectSkeleton />}
        {variant === "saved" && <SavedSkeleton />}
      </div>
    </div>
  );
}
