import { PageShell } from "@/components/page-shell";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

/** Signed-in app chrome. Access is enforced in src/proxy.ts. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader />
      <div className="flex-1">
        <PageShell>{children}</PageShell>
      </div>
      <SiteFooter />
    </>
  );
}
