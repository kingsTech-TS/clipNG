import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Choose a new password" };

export default function ResetPasswordPage() {
  return (
    <>
      <h1 className="text-4xl font-extrabold tracking-tight">Choose a new password</h1>
      <p className="mb-8 mt-2 text-cream-100/70">You&apos;ll be logged out of every device once it&apos;s changed.</p>
      <Suspense>
        <ResetForm />
      </Suspense>
    </>
  );
}
