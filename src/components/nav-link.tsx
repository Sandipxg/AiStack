"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** Whether a navigation link matches the current route path. */
function isNavActive(pathname: string, href: string, excludePrefix?: string) {
  if (excludePrefix && pathname.startsWith(excludePrefix)) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Client-side nav link that marks the active page with aria-current="page". */
export function NavLink({
  href,
  excludePrefix,
  className,
  onClick,
  children,
}: {
  href: string;
  excludePrefix?: string;
  className?: string;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const active = isNavActive(pathname, href, excludePrefix);
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(className, active && "bg-brand-soft font-semibold text-brand-text")}
    >
      {children}
    </Link>
  );
}
