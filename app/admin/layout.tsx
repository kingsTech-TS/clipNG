import { Suspense } from "react";
import { AppShell, ShellSkeleton } from "@/components/app/app-shell";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <AppShell allow={["admin", "super_admin"]}>{children}</AppShell>
    </Suspense>
  );
}
