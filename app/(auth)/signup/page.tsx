import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLink, AuthScreen } from "@/components/auth/auth-screen";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Create your account" };

export default function SignupPage() {
  return (
    <AuthScreen
      title="Join clipNG"
      subtitle="Free for creators. Brands only pay for verified views."
      footer={
        <>
          Already have an account? <AuthLink href="/login">Log in</AuthLink>
        </>
      }
    >
      <Suspense>
        <SignupForm />
      </Suspense>
    </AuthScreen>
  );
}
