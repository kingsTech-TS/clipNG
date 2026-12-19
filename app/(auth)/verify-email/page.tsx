import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthScreen } from "@/components/auth/auth-screen";
import { DotLoader } from "@/components/ui/feedback";
import { VerifyEmail } from "./verify-email";

export const metadata: Metadata = { title: "Verify your email" };

export default function VerifyEmailPage() {
  return (
    <AuthScreen>
      <Suspense fallback={<DotLoader />}>
        <VerifyEmail />
      </Suspense>
    </AuthScreen>
  );
}
