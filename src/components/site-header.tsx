import Link from "next/link";
import { catalogCountLabel } from "@/content";
import { Plug } from "lucide-react";
import { CommandPalette } from "./command-palette";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { MobileNav } from "./mobile-nav";
import { UserMenu } from "./user-menu";

/** Logo left, search in the middle, actions right. */
export async function SiteHeader() {
  const catalogCount = await catalogCountLabel();
  return (
    <header className="sticky top-0 z-40 h-16 border-b border-line bg-surface/85 backdrop-blur">
      <div className="mx-auto grid h-full max-w-[1320px] grid-cols-[auto_1fr_auto] items-center gap-3 px-3 sm:px-4 md:grid-cols-[1fr_minmax(0,560px)_1fr]">
        <div className="flex items-center gap-2">
          <MobileNav />
          <Logo />
        </div>
        <div className="flex justify-end md:justify-center">
          <CommandPalette catalogCount={catalogCount} />
        </div>
        <nav className="flex items-center justify-end gap-1.5">
          <ThemeToggle />
          <Link
            href="/connect"
            className="hidden h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-sm font-semibold text-fg transition hover:border-brand hover:text-brand lg:inline-flex"
          >
            <Plug className="size-4" /> Connect MCP
          </Link>
          <UserMenu />
        </nav>
      </div>
    </header>
  );
}
