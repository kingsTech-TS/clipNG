import { Suspense } from "react";
import { Skeleton } from "@/components/ui/feedback";
import { Finance } from "./finance";

export default function FinancePage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-[28px]" />}>
      <Finance />
    </Suspense>
  );
}
