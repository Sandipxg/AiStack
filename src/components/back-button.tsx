"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { getSafeReturnPath } from "@/lib/safe-return-path.mjs";
import { usePreviousPath } from "./navigation-history";

type BackButtonProps = {
  fallbackHref: string;
  label?: string;
};

/**
 * Returns to the previous in-app page visited in this tab when safe.
 * Falls back to the item's category when opened directly or in a new tab.
 */
export function BackButton({
  fallbackHref,
  label = "Back",
}: BackButtonProps) {
  const router = useRouter();
  const previousPath = usePreviousPath();

  return (
    <button
      type="button"
      onClick={() => {
        router.push(getSafeReturnPath(previousPath, fallbackHref));
      }}
      className="mb-3 inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-medium text-dim transition hover:border-subtle hover:text-fg"
    >
      <ArrowLeft className="size-4" /> {label}
    </button>
  );
}