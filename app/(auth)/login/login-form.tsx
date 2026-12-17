"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, PasswordInput } from "@/components/ui/form";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { homeFor, useAuth } from "@/lib/auth/auth-provider";

/** Only same-site relative paths are allowed as a post-login destination (no open redirects). */
export function safeNext(next: string | null): string | null {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : null;
}

export function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        setFieldErrors({});
        try {
          const user = await login(email.trim(), password);
          router.replace(safeNext(params.get("next")) ?? homeFor(user.role));
        } catch (err) {
          if (err instanceof ApiError) setFieldErrors(err.fieldErrors);
          setError(errorMessage(err));
          setBusy(false);
        }
      }}
    >
      {error && (
        <p role="alert" className="rounded-[18px] bg-coral-500 px-4 py-3 text-sm font-semibold text-navy-900">
          {error}
        </p>
      )}
      <Field label="Email" error={fieldErrors.email}>
        {(p) => <Input {...p} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />}
      </Field>
      <Field label="Password" error={fieldErrors.password}>
        {(p) => <PasswordInput {...p} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />}
      </Field>
      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-sm font-semibold text-cream-100/70 hover:text-cream-100">
          Forgot password?
        </Link>
      </div>
      <Button type="submit" size="lg" loading={busy}>
        Log in
      </Button>
    </form>
  );
}
