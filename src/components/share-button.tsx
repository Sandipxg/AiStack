"use client";

import { AlertCircle, Check, Link2, Mail, Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { shareText, shareUrl } from "@/lib/share";
import { cn } from "@/lib/utils";

type Channel = { id: string; label: string; href: (url: string, text: string, title: string) => string; icon: React.ReactNode };

const X_ICON = (
  <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
    <path d="M18.9 2H22l-7.6 8.7L23 22h-6.8l-5.3-6.9L4.8 22H1.7l8.1-9.3L1 2h7l4.8 6.3L18.9 2Zm-1.2 18h1.9L6.4 3.9H4.4L17.7 20Z" />
  </svg>
);
const LINKEDIN_ICON = (
  <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
    <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.5h4V21H3V9.5Zm7 0h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.2c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4V9.5Z" />
  </svg>
);
const WHATSAPP_ICON = (
  <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3 1 2.5c.1.2 1.6 2.5 4 3.5 1.5.6 2 .7 2.8.6.4-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.3Z" />
  </svg>
);
const REDDIT_ICON = (
  <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
    <path d="M22 12.1a2.2 2.2 0 0 0-3.7-1.6 10.7 10.7 0 0 0-5.8-1.8l1-4.6 3.2.7a1.6 1.6 0 1 0 .2-1l-3.6-.8a.5.5 0 0 0-.6.4l-1.1 5.3a10.8 10.8 0 0 0-5.9 1.8A2.2 2.2 0 1 0 3.3 14a4 4 0 0 0 0 .7c0 3.4 4 6.2 8.8 6.2s8.8-2.8 8.8-6.2v-.7a2.2 2.2 0 0 0 1.1-1.9ZM7 13.7a1.6 1.6 0 1 1 3.1 0 1.6 1.6 0 0 1-3.1 0Zm8.8 4.2c-1 .8-2.3 1.2-3.8 1.2s-2.8-.4-3.8-1.2a.4.4 0 0 1 .6-.6c.8.6 1.9 1 3.2 1s2.4-.4 3.2-1a.4.4 0 0 1 .6.6Zm-.3-2.6a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2Z" />
  </svg>
);

const CHANNELS: Channel[] = [
  { id: "x", label: "Post on X", icon: X_ICON, href: (u, t) => `https://x.com/intent/post?text=${encodeURIComponent(t)}&url=${encodeURIComponent(u)}` },
  { id: "linkedin", label: "Share on LinkedIn", icon: LINKEDIN_ICON, href: (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(u)}` },
  { id: "whatsapp", label: "Send on WhatsApp", icon: WHATSAPP_ICON, href: (u, t) => `https://wa.me/?text=${encodeURIComponent(`${t}\n${u}`)}` },
  { id: "reddit", label: "Share on Reddit", icon: REDDIT_ICON, href: (u, _t, title) => `https://www.reddit.com/submit?url=${encodeURIComponent(u)}&title=${encodeURIComponent(`${title} · AiStack`)}` },
  { id: "email", label: "Send by email", icon: <Mail className="size-4" />, href: (u, t, title) => `mailto:?subject=${encodeURIComponent(`${title} · AiStack`)}&body=${encodeURIComponent(`${t}\n\n${u}`)}` },
];

/**
 * Share menu: native share sheet on phones, a menu of networks elsewhere.
 * Every option includes the AiStack name, and links carry UTM tags.
 */
export function ShareButton({
  path,
  title,
  summary,
  className,
  withLabel,
  placement = "up",
  mode = "menu",
}: {
  path: string;
  title: string;
  summary: string;
  className?: string;
  withLabel?: boolean;
  placement?: "up" | "down";
  /** "quick": native share sheet on phones, copy link + caption elsewhere. "menu": pick a network. */
  mode?: "menu" | "quick";
}) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const text = shareText(title, summary);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function flash(next: "copied" | "error", ms: number, after?: () => void) {
    if (timer.current) clearTimeout(timer.current);
    setState(next);
    timer.current = setTimeout(() => {
      setState("idle");
      after?.();
    }, ms);
  }

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  async function onClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    if (coarse && navigator.share) {
      await navigator.share({ title: `${title} · AiStack`, text, url: shareUrl(path, "native") }).catch(() => {});
      return;
    }
    if (mode === "quick") {
      try {
        await navigator.clipboard.writeText(`${text}\n${shareUrl(path, "copy")}`);
        flash("copied", 1600);
      } catch {
        flash("error", 2400);
      }
      return;
    }
    setOpen((o) => !o);
  }

  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        onClick={onClick}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Share ${title}`}
        title="Share"
        className="inline-flex items-center gap-1.5 rounded-md p-1.5 text-xs font-medium text-dim transition hover:bg-surface-2 hover:text-fg"
      >
        {mode === "quick" && state === "copied" ? (
          <Check className="size-4 text-emerald-500" />
        ) : mode === "quick" && state === "error" ? (
          <AlertCircle className="size-4 text-rose-600 dark:text-rose-400" />
        ) : (
          <Share2 className="size-4" />
        )}
        {withLabel && <span>Share</span>}
      </button>
      <span className="sr-only" role="status">
        {state === "copied" ? "Link copied to clipboard" : state === "error" ? "Could not copy link to clipboard" : ""}
      </span>
      {mode === "quick" && state !== "idle" && (
        <span
          aria-hidden
          className="pointer-events-none absolute bottom-full right-0 z-30 mb-2 whitespace-nowrap rounded-lg bg-fg px-2.5 py-1.5 text-xs font-medium text-bg shadow-lg"
        >
          {state === "copied" ? "Link copied" : "Copy failed"}
        </span>
      )}
      {open && (
        <div
          role="menu"
          className={cn("absolute right-0 z-30 w-56 overflow-hidden rounded-xl border border-line bg-surface p-1 shadow-xl", placement === "up" ? "bottom-full mb-2" : "top-full mt-2")}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            role="menuitem"
            type="button"
            onClick={async (e) => {
              e.preventDefault();
              try {
                await navigator.clipboard.writeText(`${text}\n${shareUrl(path, "copy")}`);
                flash("copied", 900, () => setOpen(false));
              } catch {
                flash("error", 2400);
              }
            }}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-surface-2",
              state === "error" && "text-rose-600 dark:text-rose-400",
            )}
          >
            {state === "copied" ? (
              <Check className="size-4 text-emerald-500" />
            ) : state === "error" ? (
              <AlertCircle className="size-4" />
            ) : (
              <Link2 className="size-4" />
            )}
            {state === "copied" ? "Copied with caption" : state === "error" ? "Copy failed" : "Copy link"}
          </button>
          {CHANNELS.map((c) => (
            <a
              key={c.id}
              role="menuitem"
              href={c.href(shareUrl(path, c.id), text, title)}
              target="_blank"
              rel="noreferrer"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm hover:bg-surface-2"
            >
              {c.icon}
              {c.label}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
