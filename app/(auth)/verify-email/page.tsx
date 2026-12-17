import type { Metadata } from "next";
import { Suspense } from "react";
import { DotLoader } from "@/components/ui/feedback";
import { VerifyEmail } from "./verify-email";

export const metadata: Metadata = { title: "Verify your email" };

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<DotLoader />}>
      <VerifyEmail />
    </Suspense>
  );
}
