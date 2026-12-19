import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLink, AuthScreen } from "@/components/auth/auth-screen";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <AuthScreen
      variant="hero"
      title="Welcome back"
      subtitle="Log in to see your campaigns and earnings."
      footer={
        <>
          New to clipNG? <AuthLink href="/signup">Create an account</AuthLink>
        </>
      }
    >
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthScreen>
  );
}
