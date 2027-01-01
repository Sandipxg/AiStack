"use client";

import { Bookmark } from "lucide-react";
import { useEffect } from "react";
import type { Kind } from "@/content/types";
import { cn } from "@/lib/utils";
import { formatCount, itemKey, useEngagement } from "@/stores/engagement";

/** Bookmark toggle with the real number of saves; saved items show up on /saved. */
export function SaveButton({ kind, slug, title, className, withLabel, onRemove }: { kind: Kind; slug: string; title: string; className?: string; withLabel?: boolean; onRemove?: () => void }) {
  const key = itemKey(kind, slug);
  const load = useEngagement((s) => s.load);
  const saved = useEngagement((s) => s.saved.has(key));
  const count = useEngagement((s) => s.counts[key]?.[1] ?? 0);
  const toggle = useEngagement((s) => s.toggleSave);
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (onRemove) onRemove();
        else void toggle(kind, slug);
      }}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${title} from saved` : `Save ${title}`}
      title={saved ? "Saved" : "Save"}
      className={cn(
        "inline-flex items-center gap-1 rounded-md p-1.5 text-xs font-medium tabular-nums transition hover:bg-surface-2",
        saved ? "text-brand" : "text-dim hover:text-fg",
        className,
      )}
    >
      <Bookmark className={cn("size-4", saved && "fill-current")} />
      {withLabel ? <span>{saved ? "Saved" : "Save"}</span> : null}
      {count > 0 && <span>{formatCount(count)}</span>}
    </button>
  );
}
