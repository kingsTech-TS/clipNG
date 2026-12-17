import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Create your account" };

export default function SignupPage() {
  return (
    <>
      <h1 className="text-4xl font-extrabold tracking-tight">Join clipNG</h1>
      <p className="mb-8 mt-2 text-cream-100/70">Free for creators. Brands only pay for verified views.</p>
      <Suspense>
        <SignupForm />
      </Suspense>
      <p className="mt-8 text-center text-sm text-cream-100/70">
        Already have an account?{" "}
        <Link href="/login" className="font-bold text-coral-500 hover:underline">
          Log in
        </Link>
      </p>
    </>
  );
}
