import { Suspense } from "react";
import { AppShell, ShellSkeleton } from "@/components/app/app-shell";

export default function CreatorLayout({ children }: LayoutProps<"/creator">) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <AppShell allow={["creator"]}>{children}</AppShell>
    </Suspense>
  );
}
