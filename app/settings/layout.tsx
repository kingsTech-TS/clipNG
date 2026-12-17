import { Suspense } from "react";
import { AppShell, ShellSkeleton } from "@/components/app/app-shell";

export default function SettingsLayout({ children }: LayoutProps<"/settings">) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <AppShell allow={["creator", "advertiser", "admin", "super_admin"]}>{children}</AppShell>
    </Suspense>
  );
}
