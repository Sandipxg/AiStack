"use client";

import { Menu, X } from "lucide-react";
import { NavLink } from "./nav-link";
import { useRef, useState } from "react";
import { restoreFocusToOpener } from "@/lib/restore-focus.mjs";
import { Sheet, SheetClose, SheetContent, SheetTitle } from "./ui/sheet";

const LINKS = [
  ["/home", "Home"],
  ["/components", "Components"],
  ["/prompts", "Prompts"],
  ["/agents", "Subagents"],
  ["/rules", "Agent Rules"],
  ["/saved", "Saved"],
  ["/connect", "Connect your agent"],
] as const;

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <div className="lg:hidden">
        <button
          ref={opener}
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          className="flex size-9 items-center justify-center rounded-lg hover:bg-surface-2"
        >
          <Menu className="size-5" />
        </button>
      </div>
      {open && (
        <SheetContent
          side="left"
          aria-modal="true"
          showCloseButton={false}
          overlayClassName="bg-black/40"
          onCloseAutoFocus={(event) => restoreFocusToOpener(event, opener.current)}
          className="h-full w-72 gap-0 overflow-y-auto border-r-0 bg-surface p-4 shadow-xl"
        >
          <div className="mb-4 flex items-center justify-between">
            <SheetTitle className="font-bold">AiStack</SheetTitle>
            <SheetClose asChild>
              <button aria-label="Close menu" className="rounded-lg p-1.5 hover:bg-surface-2">
                <X className="size-5" />
              </button>
            </SheetClose>
          </div>
          <nav aria-label="Mobile">
            <ul className="space-y-1">
              {LINKS.map(([href, label]) => (
                <li key={href}>
                  <NavLink href={href} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-fg hover:bg-brand-soft hover:text-brand">
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </SheetContent>
      )}
    </Sheet>
  );
}
