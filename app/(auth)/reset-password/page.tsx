import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthScreen } from "@/components/auth/auth-screen";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Choose a new password" };

export default function ResetPasswordPage() {
  return (
    <AuthScreen title="Choose a new password" subtitle="You'll be logged out of every device once it's changed.">
      <Suspense>
        <ResetForm />
      </Suspense>
    </AuthScreen>
  );
}
