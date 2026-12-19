"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DotLoader } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/form";
import { celebrate } from "@/components/motion/confetti";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/errors";
import { homeFor, useAuth } from "@/lib/auth/auth-provider";

const COOLDOWN = 60;

export function VerifyEmail() {
  const params = useSearchParams();
  const token = params.get("token");
  return token ? <ConsumeToken token={token} /> : <Resend initialEmail={params.get("email") ?? ""} isNew={params.has("new")} />;
}

function ConsumeToken({ token }: { token: string }) {
  const { status, user, reload } = useAuth();
  const queryClient = useQueryClient();
  const [state, setState] = useState<"working" | "done" | "error">("working");
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    // Tokens are single use: guard against the Strict Mode double effect.
    if (started.current) return;
    started.current = true;
    api("/auth/verify-email", { method: "POST", anonymous: true, body: { token } })
      .then(() => {
        setState("done");
        celebrate();
        void queryClient.invalidateQueries();
      })
      .catch((err) => {
        setError(errorMessage(err));
        setState("error");
      });
  }, [token, queryClient]);

  useEffect(() => {
    if (state === "done" && status === "authenticated") void reload();
  }, [state, status, reload]);

  if (state === "working") return <DotLoader label="Verifying your email" />;
  if (state === "error") {
    return (
      <>
        <h1 className="text-center text-3xl font-extrabold tracking-tight lg:text-left lg:text-4xl">That link didn&apos;t work</h1>
        <p className="mb-8 mt-2 text-center text-navy-500 lg:text-left lg:text-cream-100/70">{error}</p>
        <Resend initialEmail={user?.email ?? ""} embedded />
      </>
    );
  }
  return (
    <>
      <h1 className="text-center text-3xl font-extrabold tracking-tight lg:text-left lg:text-4xl">Email verified</h1>
      <p className="mb-8 mt-2 text-center text-navy-500 lg:text-left lg:text-cream-100/70">You&apos;re all set. Time to find your first campaign.</p>
      <ButtonLink href={status === "authenticated" ? homeFor(user?.role) : "/login"} size="lg">
        {status === "authenticated" ? "Go to dashboard" : "Log in"}
      </ButtonLink>
    </>
  );
}

function Resend({ initialEmail, isNew, embedded }: { initialEmail: string; isNew?: boolean; embedded?: boolean }) {
  const [email, setEmail] = useState(initialEmail);
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  return (
    <>
      {!embedded && (
        <>
          <h1 className="text-center text-3xl font-extrabold tracking-tight lg:text-left lg:text-4xl">{isNew ? "Check your inbox" : "Verify your email"}</h1>
          <p className="mb-8 mt-2 text-center text-navy-500 lg:text-left lg:text-cream-100/70">
            {isNew
              ? "We sent a verification link to your email. Open it to activate payouts and campaign applications. You can log in now."
              : "Didn't get the link? Send a fresh one."}
          </p>
        </>
      )}
      <Card tone="glass" className="max-lg:bg-cream-100 max-lg:text-navy-900 max-lg:ring-0">
        <form
          className="flex flex-col gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError(null);
            setMessage(null);
            try {
              await api("/auth/resend-verification", { method: "POST", anonymous: true, body: { email: email.trim() } });
              setMessage("If that account still needs verifying, a new link is on its way.");
              setLeft(COOLDOWN);
            } catch (err) {
              setError(errorMessage(err));
            } finally {
              setBusy(false);
            }
          }}
        >
          <Field label="Email" error={error ?? undefined}>
            {(p) => <Input {...p} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />}
          </Field>
          {message && (
            <p role="status" className="text-sm font-semibold text-navy-900 lg:text-cream-100">
              {message}
            </p>
          )}
          <Button type="submit" loading={busy} disabled={left > 0}>
            {left > 0 ? `Resend in ${left}s` : "Resend verification email"}
          </Button>
        </form>
      </Card>
      {isNew && (
        <ButtonLink href="/login" variant="ghost" className="mt-4 w-full">
          Continue to log in
        </ButtonLink>
      )}
    </>
  );
}
