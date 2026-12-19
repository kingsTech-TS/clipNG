"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AUTH_FIELD, AUTH_LABEL } from "@/components/auth/auth-screen";
import { MailIcon } from "@/components/ui/icons";
import { Field, Input } from "@/components/ui/form";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/errors";

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (sent) {
    return (
      <Card>
        <p className="text-lg font-extrabold">Check your inbox</p>
        <p className="mt-2 text-sm opacity-75">
          If an account exists for <strong>{email}</strong>, a reset link is on its way. It expires soon, so use it today.
        </p>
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
        try {
          await api("/auth/forgot-password", { method: "POST", anonymous: true, body: { email: email.trim() } });
          setSent(true);
        } catch (err) {
          setError(errorMessage(err));
        } finally {
          setBusy(false);
        }
      }}
    >
      {error && (
        <p role="alert" className="rounded-[18px] bg-coral-500 px-4 py-3 text-sm font-semibold text-navy-900">
          {error}
        </p>
      )}
      <Field label="Email" labelClassName={AUTH_LABEL}>
        {(p) => <Input {...p} icon={<MailIcon size={18} />} placeholder="Email address" className={AUTH_FIELD} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />}
      </Field>
      <Button type="submit" size="lg" loading={busy}>
        Send reset link
      </Button>
    </form>
  );
}
