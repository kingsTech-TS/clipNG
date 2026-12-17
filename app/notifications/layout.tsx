import { Suspense } from "react";
import { AppShell, ShellSkeleton } from "@/components/app/app-shell";

export default function NotificationsLayout({ children }: LayoutProps<"/notifications">) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <AppShell allow={["creator", "advertiser", "admin", "super_admin"]}>{children}</AppShell>
    </Suspense>
  );
}
