import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <>
      <h1 className="text-4xl font-extrabold tracking-tight">Welcome back</h1>
      <p className="mb-8 mt-2 text-cream-100/70">Log in to see your campaigns and earnings.</p>
      <Suspense>
        <LoginForm />
      </Suspense>
      <p className="mt-8 text-center text-sm text-cream-100/70">
        New to clipNG?{" "}
        <Link href="/signup" className="font-bold text-coral-500 hover:underline">
          Create an account
        </Link>
      </p>
    </>
  );
}
