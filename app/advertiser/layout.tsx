import { Suspense } from "react";
import { AppShell, ShellSkeleton } from "@/components/app/app-shell";

export default function AdvertiserLayout({ children }: LayoutProps<"/advertiser">) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <AppShell allow={["advertiser"]}>{children}</AppShell>
    </Suspense>
  );
}
