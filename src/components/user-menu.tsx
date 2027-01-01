"use client";

import { Bookmark, ChevronRight, LogOut, Plug } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { listenForMenuDismiss } from "@/lib/menu-dismiss.mjs";

/** Avatar button with the signed-in user's menu. */
export function UserMenu() {
  const { data, isPending } = authClient.useSession();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  // Extra links for this account (if any) come from the server, never from this bundle.
  const [links, setLinks] = useState<{ href: string; label: string }[]>([]);
  const signedIn = Boolean(data);
  useEffect(() => {
    if (!signedIn) return;
    let live = true;
    fetch("/api/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((me: { links?: { href: string; label: string }[] } | null) => live && setLinks(me?.links ?? []))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [signedIn]);

  useEffect(() => {
    if (!open) return;
    return listenForMenuDismiss(document, ref.current, triggerRef.current, () => setOpen(false));
  }, [open]);

  if (isPending) return <div className="size-9 animate-pulse rounded-full bg-surface-2" />;
  if (!data) {
    return (
      <Link href="/login" className="inline-flex h-9 items-center rounded-lg bg-fg px-3 text-sm font-semibold text-bg hover:opacity-90">
        Sign in
      </Link>
    );
  }

  const { user } = data;
  const initials = (user.name || user.email).split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");

  return (
    <div ref={ref} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className="flex size-9 items-center justify-center overflow-hidden rounded-full border border-line bg-brand-soft text-xs font-bold text-brand"
      >
        {user.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.image} alt="" className="size-full object-cover" referrerPolicy="no-referrer" />
        ) : (
          initials
        )}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-xl border border-line bg-surface p-1 shadow-xl">
          <div className="border-b border-line px-3 py-2.5">
            <div className="truncate text-sm font-semibold">{user.name}</div>
            <div className="truncate text-xs text-dim">{user.email}</div>
          </div>
          {links.map((l) => (
            <Link key={l.href} role="menuitem" href={l.href} onClick={() => setOpen(false)} className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold text-brand hover:bg-surface-2">
              <ChevronRight className="size-4" /> {l.label}
            </Link>
          ))}
          <Link role="menuitem" href="/saved" onClick={() => setOpen(false)} className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-surface-2">
            <Bookmark className="size-4" /> Saved
          </Link>
          <Link role="menuitem" href="/connect" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-surface-2">
            <Plug className="size-4" /> Connect your agent
          </Link>
          <button
            role="menuitem"
            type="button"
            onClick={async () => {
              await authClient.signOut();
              router.push("/");
              router.refresh();
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-500/10 dark:text-red-400"
          >
            <LogOut className="size-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
