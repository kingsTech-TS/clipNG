import type { Metadata } from "next";
import Link from "next/link";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="text-4xl font-extrabold tracking-tight">Forgot your password?</h1>
      <p className="mb-8 mt-2 text-cream-100/70">Enter your email and we&apos;ll send you a reset link.</p>
      <ForgotForm />
      <p className="mt-8 text-center text-sm text-cream-100/70">
        Remembered it?{" "}
        <Link href="/login" className="font-bold text-coral-500 hover:underline">
          Log in
        </Link>
      </p>
    </>
  );
}
