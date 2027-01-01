"use client";

import { AlertCircle, Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export function CopyButton({ value, src, label, className }: { value?: string; src?: string; label?: string; className?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function flash(next: "copied" | "error", ms: number) {
    if (timer.current) clearTimeout(timer.current);
    setState(next);
    timer.current = setTimeout(() => setState("idle"), ms);
  }

  return (
    <button
      type="button"
      onClick={async (e) => {
        e.preventDefault();
        e.stopPropagation();
        try {
          let text = value ?? "";
          if (value === undefined && src) {
            const res = await fetch(src);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            text = await res.text();
          }
          await navigator.clipboard.writeText(text);
        } catch {
          flash("error", 2400);
          return;
        }
        // Picked up by ItemTracker on item pages (counts copies in the admin panel).
        window.dispatchEvent(new Event("aistack:copy"));
        flash("copied", 1400);
      }}
      aria-label={label ? `Copy ${label}` : "Copy"}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-dim transition hover:bg-surface-2 hover:text-fg",
        state === "error" && "text-rose-600 dark:text-rose-400",
        className,
      )}
    >
      {state === "copied" ? (
        <Check className="size-3.5 text-emerald-500" />
      ) : state === "error" ? (
        <AlertCircle className="size-3.5" />
      ) : (
        <Copy className="size-3.5" />
      )}
      {label ? (
        <span>{state === "copied" ? "Copied" : state === "error" ? "Copy failed" : label}</span>
      ) : (
        state === "error" && <span>Copy failed</span>
      )}
      <span className="sr-only" role="status">
        {state === "copied" ? "Copied to clipboard" : state === "error" ? "Could not copy to clipboard" : ""}
      </span>
    </button>
  );
}
