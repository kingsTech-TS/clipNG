"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AUTH_FIELD, AUTH_LABEL } from "@/components/auth/auth-screen";
import { Field, Input, PasswordChecklist, PasswordInput } from "@/components/ui/form";
import { CheckIcon, LayersIcon, LockIcon, MailIcon, UserIcon } from "@/components/ui/icons";
import { api } from "@/lib/api/client";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { cn } from "@/lib/format";

type Role = "creator" | "advertiser";

const ROLES: { value: Role; title: string; body: string }[] = [
  { value: "creator", title: "I'm a creator", body: "Post about brands and earn per verified view." },
  { value: "advertiser", title: "I'm a brand", body: "Fund campaigns and pay only for real reach." },
];

export function SignupForm() {
  const router = useRouter();
  const params = useSearchParams();
  const initialRole: Role = params.get("role") === "advertiser" ? "advertiser" : "creator";
  const [role, setRole] = useState<Role>(initialRole);
  const [form, setForm] = useState({ full_name: "", email: "", username: "", password: "", confirm_password: "", company_name: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        setFieldErrors({});
        try {
          await api("/auth/register", {
            method: "POST",
            anonymous: true,
            body: {
              full_name: form.full_name.trim(),
              email: form.email.trim(),
              username: form.username.trim(),
              password: form.password,
              confirm_password: form.confirm_password,
              role,
              ...(role === "advertiser" && form.company_name.trim() ? { company_name: form.company_name.trim() } : {}),
            },
          });
          router.push(`/verify-email?email=${encodeURIComponent(form.email.trim())}&new=1`);
        } catch (err) {
          if (err instanceof ApiError) setFieldErrors(err.fieldErrors);
          setError(errorMessage(err));
          setBusy(false);
        }
      }}
    >
      <fieldset className="grid grid-cols-2 gap-3">
        <legend className="sr-only">Account type</legend>
        {ROLES.map((r) => {
          const active = role === r.value;
          return (
            <label
              key={r.value}
              className={cn(
                "relative cursor-pointer rounded-[22px] p-4 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-coral-500",
                active ? "bg-coral-100 text-navy-900 ring-2 ring-coral-500 lg:bg-cream-100 lg:ring-0" : "bg-cream-100 hover:bg-cream-200 lg:bg-white/[0.06] lg:hover:bg-white/10",
              )}
            >
              <input type="radio" name="role" value={r.value} checked={active} onChange={() => setRole(r.value)} className="sr-only" />
              {active && (
                <motion.span layoutId="role-check" className="absolute right-3 top-3 flex size-6 items-center justify-center rounded-full bg-coral-500 text-navy-900">
                  <CheckIcon size={14} />
                </motion.span>
              )}
              <span className="block pr-6 font-extrabold">{r.title}</span>
              <span className="mt-1 block text-xs opacity-70">{r.body}</span>
            </label>
          );
        })}
      </fieldset>

      {error && (
        <p role="alert" className="rounded-[18px] bg-coral-500 px-4 py-3 text-sm font-semibold text-navy-900">
          {error}
        </p>
      )}

      <Field label="Full name" labelClassName={AUTH_LABEL} error={fieldErrors.full_name} hint="Use the name on your bank account; payouts must match it.">
        {(p) => <Input {...p} icon={<UserIcon size={18} />} placeholder="Full name" className={AUTH_FIELD} autoComplete="name" required minLength={2} maxLength={100} value={form.full_name} onChange={set("full_name")} />}
      </Field>
      {role === "advertiser" && (
        <Field label="Company name" labelClassName={AUTH_LABEL} error={fieldErrors.company_name}>
          {(p) => <Input {...p} icon={<LayersIcon size={18} />} placeholder="Company name" className={AUTH_FIELD} autoComplete="organization" maxLength={150} value={form.company_name} onChange={set("company_name")} />}
        </Field>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Email" labelClassName={AUTH_LABEL} error={fieldErrors.email}>
          {(p) => <Input {...p} icon={<MailIcon size={18} />} placeholder="Email address" className={AUTH_FIELD} type="email" autoComplete="email" required value={form.email} onChange={set("email")} />}
        </Field>
        <Field label="Username" labelClassName={AUTH_LABEL} error={fieldErrors.username} hint="3–30 letters, numbers, _ or .">
          {(p) => <Input {...p} icon={<span className="text-base font-bold leading-none">@</span>} placeholder="Username" className={AUTH_FIELD} autoComplete="username" required minLength={3} maxLength={30} pattern="[A-Za-z0-9_.]+" value={form.username} onChange={set("username")} />}
        </Field>
      </div>
      <Field label="Password" labelClassName={AUTH_LABEL} error={fieldErrors.password}>
        {(p) => <PasswordInput {...p} icon={<LockIcon size={18} />} placeholder="Password" className={AUTH_FIELD} autoComplete="new-password" required value={form.password} onChange={set("password")} />}
      </Field>
      <PasswordChecklist password={form.password} />
      <Field label="Confirm password" labelClassName={AUTH_LABEL} error={fieldErrors.confirm_password ?? (form.confirm_password && form.confirm_password !== form.password ? "Passwords don't match" : undefined)}>
        {(p) => <PasswordInput {...p} icon={<LockIcon size={18} />} placeholder="Confirm password" className={AUTH_FIELD} autoComplete="new-password" required value={form.confirm_password} onChange={set("confirm_password")} />}
      </Field>
      <Button type="submit" size="lg" loading={busy} disabled={form.password !== form.confirm_password}>
        Create account
      </Button>
      <p className="text-center text-xs opacity-70">
        By creating an account you agree to our{" "}
        <Link href="/terms" target="_blank" className="font-semibold underline">Terms of Service</Link> and{" "}
        <Link href="/privacy" target="_blank" className="font-semibold underline">Privacy Policy</Link>, and confirm you are 18 or older.
      </p>
    </form>
  );
}
