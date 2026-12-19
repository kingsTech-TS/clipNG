"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AUTH_FIELD, AUTH_LABEL } from "@/components/auth/auth-screen";
import { LockIcon } from "@/components/ui/icons";
import { Field, PasswordChecklist, PasswordInput } from "@/components/ui/form";
import { api } from "@/lib/api/client";
import { ApiError, errorMessage } from "@/lib/api/errors";

export function ResetForm() {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  if (token.length < 20) {
    return (
      <Card>
        <p className="text-lg font-extrabold">This link is incomplete</p>
        <p className="mt-2 text-sm opacity-75">Open the link from the email again, or request a new one.</p>
        <ButtonLink href="/forgot-password" variant="dark" className="mt-5">
          Request a new link
        </ButtonLink>
      </Card>
    );
  }

  if (done) {
    return (
      <Card>
        <p className="text-lg font-extrabold">Password changed</p>
        <p className="mt-2 text-sm opacity-75">Log in with your new password.</p>
        <ButtonLink href="/login" variant="dark" className="mt-5">
          Log in
        </ButtonLink>
      </Card>
    );
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        setFieldErrors({});
        try {
          await api("/auth/reset-password", { method: "POST", anonymous: true, body: { token, new_password: password, confirm_password: confirm } });
          setDone(true);
        } catch (err) {
          if (err instanceof ApiError) setFieldErrors(err.fieldErrors);
          setError(errorMessage(err));
        } finally {
          setBusy(false);
        }
      }}
    >
      {error && (
        <p role="alert" className="rounded-[18px] bg-coral-500 px-4 py-3 text-sm font-semibold text-navy-900">
          {error}{" "}
          {/token|expired|invalid/i.test(error) && (
            <Link href="/forgot-password" className="underline">
              Request a new link
            </Link>
          )}
        </p>
      )}
      <Field label="New password" labelClassName={AUTH_LABEL} error={fieldErrors.new_password}>
        {(p) => <PasswordInput {...p} icon={<LockIcon size={18} />} placeholder="New password" className={AUTH_FIELD} autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} />}
      </Field>
      <PasswordChecklist password={password} />
      <Field label="Confirm new password" labelClassName={AUTH_LABEL} error={fieldErrors.confirm_password ?? (confirm && confirm !== password ? "Passwords don't match" : undefined)}>
        {(p) => <PasswordInput {...p} icon={<LockIcon size={18} />} placeholder="Confirm new password" className={AUTH_FIELD} autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />}
      </Field>
      <Button type="submit" size="lg" loading={busy} disabled={password !== confirm}>
        Save new password
      </Button>
    </form>
  );
}
