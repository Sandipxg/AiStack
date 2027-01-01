import { NavigationHistoryProvider } from "@/components/navigation-history";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

/** Signed-in app chrome. Access is enforced in src/proxy.ts. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <NavigationHistoryProvider>
      <SiteHeader />
      <div className="flex-1">{children}</div>
      <SiteFooter />
    </NavigationHistoryProvider>
  );
}
