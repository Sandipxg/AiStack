"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useState } from "react";

const PreviousPathContext = createContext<string | undefined>(undefined);

/**
 * Tracks the previous in-app pathname for the current tab only.
 * Starts empty on direct loads and new tabs, without leaking state into URLs.
 */
export function NavigationHistoryProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [history, setHistory] = useState<{
    previous?: string;
    current: string;
  }>({ current: pathname });

  if (history.current !== pathname) {
    setHistory({ previous: history.current, current: pathname });
  }

  return (
    <PreviousPathContext.Provider value={history.previous}>
      {children}
    </PreviousPathContext.Provider>
  );
}

/** Returns the previous in-app pathname visited in this tab, if any. */
export function usePreviousPath(): string | undefined {
  return useContext(PreviousPathContext);
}
