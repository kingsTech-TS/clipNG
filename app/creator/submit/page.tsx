import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/feedback";
import { SubmitForm } from "./submit-form";

export const metadata: Metadata = { title: "Submit a post" };

export default function SubmitPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-[28px]" />}>
      <SubmitForm />
    </Suspense>
  );
}
