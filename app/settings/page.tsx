"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { PageHeader } from "@/components/app/app-shell";
import { UploadField } from "@/components/app/upload-field";
import { HoldButton } from "@/components/motion/hold-button";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/brand";
import { Button } from "@/components/ui/button";
import { Card, SectionHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/feedback";
import { Field, Input, PasswordChecklist, PasswordInput, Select, Textarea } from "@/components/ui/form";
import { ArrowRightIcon, LogoutIcon } from "@/components/ui/icons";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api/client";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { keys, useAdvertiserProfile, useCreatorProfile } from "@/lib/api/hooks";
import type { AdvertiserProfile, CreatorProfile, User } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/auth-provider";
import { changePassword } from "@/lib/auth/session-client";
import { formatDateTime } from "@/lib/format";
import { humanize } from "@/lib/status";

type Tab = "profile" | "business" | "security";

export default function SettingsPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>("profile");
  if (!user) return null;
  const items = [
    { value: "profile" as const, label: "Profile" },
    ...(user.role === "advertiser" ? [{ value: "business" as const, label: "Business" }] : []),
    { value: "security" as const, label: "Security" },
  ];
  return (
    <>
      <PageHeader title="Settings" />
      <Tabs value={tab} onChange={setTab} items={items} className="mb-5" />
      <div className="grid grid-cols-1 max-w-3xl gap-4">
        {tab === "profile" && (
          <>
            <Profile user={user} />
            {user.role === "creator" && <CreatorDetails />}
          </>
        )}
        {tab === "business" && <Business />}
        {tab === "security" && <Security />}
      </div>
    </>
  );
}

function useFormState() {
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const toast = useToast();
  const run = (fn: () => Promise<void>, ok: string) => async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      await fn();
      toast.success(ok);
    } catch (err) {
      if (err instanceof ApiError) setErrors(err.fieldErrors);
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return { busy, errors, run };
}

function Profile({ user }: { user: User }) {
  const { setUser } = useAuth();
  const [name, setName] = useState(user.full_name);
  const [phone, setPhone] = useState(user.phone_number ?? "");
  const { busy, errors, run } = useFormState();

  return (
    <Card>
      <SectionHeader title="Your profile" />
      <div className="mb-5 flex items-center gap-4">
        <Avatar name={user.full_name} src={user.avatar} size={72} />
        <UploadField
          className="flex-1"
          purpose="avatar"
          accept="image/jpeg,image/png,image/webp"
          label="Change photo"
          onUploaded={async (u) => setUser(await api<User>("/users/me/avatar", { method: "POST", body: { upload_id: u.upload_id } }))}
        />
      </div>
      <form
        className="flex flex-col gap-4"
        onSubmit={run(async () => {
          setUser(await api<User>("/users/me", { method: "PATCH", body: { full_name: name.trim(), phone_number: phone.trim() || null } }));
        }, "Profile saved")}
      >
        <Field label="Full name" error={errors.full_name} hint={user.role === "creator" ? "Must match your bank account name for payouts." : undefined}>
          {(p) => <Input {...p} required minLength={2} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />}
        </Field>
        <Field label="Phone number" error={errors.phone_number}>
          {(p) => <Input {...p} type="tel" autoComplete="tel" maxLength={20} placeholder="+234…" value={phone} onChange={(e) => setPhone(e.target.value)} />}
        </Field>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <ReadOnly label="Email" value={user.email} badge={user.email_verified ? <Badge tone="success">Verified</Badge> : <Link href={`/verify-email?email=${encodeURIComponent(user.email)}`}><Badge tone="warning">Verify</Badge></Link>} />
          <ReadOnly label="Username" value={`@${user.username}`} />
        </div>
        <Button type="submit" variant="dark" loading={busy} className="self-start">
          Save profile
        </Button>
      </form>
    </Card>
  );
}

function ReadOnly({ label, value, badge }: { label: string; value: string; badge?: React.ReactNode }) {
  return (
    <div className="rounded-[18px] bg-navy-900/[0.06] p-3">
      <p className="text-xs font-semibold opacity-60">{label}</p>
      <p className="flex items-center justify-between gap-2 truncate font-bold">
        {value} {badge}
      </p>
    </div>
  );
}

function CreatorDetails() {
  const { data, isPending } = useCreatorProfile();
  if (isPending || !data) return <Skeleton className="h-60 rounded-[28px]" />;
  return <CreatorDetailsForm profile={data} />;
}

function CreatorDetailsForm({ profile }: { profile: CreatorProfile }) {
  const qc = useQueryClient();
  const [bio, setBio] = useState(profile.bio ?? "");
  const [country, setCountry] = useState(profile.country ?? "Nigeria");
  const [state, setState] = useState(profile.state ?? "");
  const { busy, errors, run } = useFormState();
  const verified = profile.social_accounts.filter((a) => a.verified).length;

  return (
    <Card>
      <SectionHeader title="Creator profile" />
      <Link href="/creator/social" className="mb-5 flex items-center justify-between rounded-[20px] bg-navy-900 p-4 text-cream-100">
        <span>
          <span className="block font-bold">Social accounts</span>
          <span className="text-sm opacity-70">
            {profile.social_accounts.length} linked · {verified} verified
          </span>
        </span>
        <ArrowRightIcon size={18} />
      </Link>
      <form
        className="flex flex-col gap-4"
        onSubmit={run(async () => {
          qc.setQueryData(keys.creatorProfile, await api<CreatorProfile>("/creators/profile", { method: "PATCH", body: { bio: bio.trim() || null, country: country.trim() || null, state: state.trim() || null } }));
        }, "Saved")}
      >
        <Field label="Bio" error={errors.bio}>
          {(p) => <Textarea {...p} rows={3} maxLength={1000} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="What you make and who watches it" />}
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Country" error={errors.country}>
            {(p) => <Input {...p} maxLength={60} value={country} onChange={(e) => setCountry(e.target.value)} />}
          </Field>
          <Field label="State" error={errors.state}>
            {(p) => <Input {...p} maxLength={60} value={state} onChange={(e) => setState(e.target.value)} placeholder="e.g. Lagos" />}
          </Field>
        </div>
        <Button type="submit" variant="dark" loading={busy} className="self-start">
          Save
        </Button>
      </form>
    </Card>
  );
}

function Business() {
  const { data, isPending } = useAdvertiserProfile();
  if (isPending || !data) return <Skeleton className="h-96 rounded-[28px]" />;
  return <BusinessForm profile={data} />;
}

const DOC_TYPES = ["cac_certificate", "utility_bill", "government_id", "tax_certificate", "other"] as const;

function BusinessForm({ profile }: { profile: AdvertiserProfile }) {
  const qc = useQueryClient();
  const toast = useToast();
  const set = (p: AdvertiserProfile) => qc.setQueryData(keys.advertiserProfile, p);
  const [f, setF] = useState({
    company_name: profile.company_name ?? "",
    business_email: profile.business_email ?? "",
    website: profile.website ?? "",
    industry: profile.industry ?? "",
    description: profile.description ?? "",
  });
  const [docType, setDocType] = useState<(typeof DOC_TYPES)[number]>("cac_certificate");
  const { busy, errors, run } = useFormState();
  const bind = (k: keyof typeof f) => ({ value: f[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((s) => ({ ...s, [k]: e.target.value })) });

  return (
    <>
      <Card>
        <SectionHeader title="Business details" action={<Badge tone={profile.verification_status === "verified" ? "success" : profile.verification_status === "rejected" ? "danger" : "warning"}>{humanize(profile.verification_status)}</Badge>} />
        {profile.verification_note && <p className="mb-4 rounded-[16px] bg-navy-900/[0.06] p-3 text-sm">{profile.verification_note}</p>}
        <div className="mb-5 flex items-center gap-4">
          <Avatar name={f.company_name || "Brand"} src={profile.logo_url} size={64} />
          <UploadField
            className="flex-1"
            purpose="advertiser_logo"
            accept="image/jpeg,image/png,image/webp,image/svg+xml"
            label="Upload logo"
            onUploaded={async (u) => set(await api<AdvertiserProfile>("/advertisers/profile/logo", { method: "POST", body: { upload_id: u.upload_id } }))}
          />
        </div>
        <form
          className="flex flex-col gap-4"
          onSubmit={run(async () => {
            const body = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim() || null]));
            set(await api<AdvertiserProfile>("/advertisers/profile", { method: "PATCH", body }));
          }, "Business details saved")}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Company name" error={errors.company_name}>{(p) => <Input {...p} maxLength={150} {...bind("company_name")} />}</Field>
            <Field label="Industry" error={errors.industry}>{(p) => <Input {...p} maxLength={80} {...bind("industry")} />}</Field>
            <Field label="Business email" error={errors.business_email}>{(p) => <Input {...p} type="email" {...bind("business_email")} />}</Field>
            <Field label="Website" error={errors.website}>{(p) => <Input {...p} type="url" placeholder="https://" {...bind("website")} />}</Field>
          </div>
          <Field label="About the business" error={errors.description}>{(p) => <Textarea {...p} rows={3} maxLength={2000} {...bind("description")} />}</Field>
          <Button type="submit" variant="dark" loading={busy} className="self-start">Save</Button>
        </form>
      </Card>
      {profile.verification_status !== "verified" && (
        <Card>
          <SectionHeader title="Verify your business" />
          <p className="mb-4 text-sm opacity-75">Upload a document so we can confirm who you are. Verified brands get faster campaign reviews.</p>
          <Field label="Document type">
            {(p) => (
              <Select {...p} value={docType} onChange={(e) => setDocType(e.target.value as typeof docType)}>
                {DOC_TYPES.map((d) => <option key={d} value={d}>{humanize(d)}</option>)}
              </Select>
            )}
          </Field>
          <UploadField
            className="mt-4"
            purpose="verification_document"
            accept="image/jpeg,image/png,application/pdf"
            label="Upload document"
            hint="PDF, JPG or PNG"
            onUploaded={async (u) => {
              set(await api<AdvertiserProfile>("/advertisers/profile/verification-documents", { method: "POST", body: { upload_id: u.upload_id, document_type: docType } }));
              toast.success("Document received. We'll review it shortly.");
            }}
          />
        </Card>
      )}
    </>
  );
}

interface SessionRow {
  family_id: string;
  created_at: string | null;
  expires_at: string | null;
  user_agent: string | null;
}

function describeAgent(ua: string | null): string {
  if (!ua) return "Unknown device";
  const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "";
  return os ? `${browser} on ${os}` : browser;
}

function Security() {
  const { logout } = useAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const { busy, errors, run } = useFormState();
  const sessions = useQuery({ queryKey: ["sessions"], queryFn: () => api<SessionRow[]>("/auth/sessions") });

  return (
    <>
      <Card>
        <SectionHeader title="Change password" />
        <form
          className="flex flex-col gap-4"
          onSubmit={run(async () => {
            await changePassword({ current_password: current, new_password: next, confirm_password: confirm });
            setCurrent("");
            setNext("");
            setConfirm("");
          }, "Password changed. Other devices have been signed out.")}
        >
          <Field label="Current password" error={errors.current_password}>
            {(p) => <PasswordInput {...p} autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />}
          </Field>
          <Field label="New password" error={errors.new_password}>
            {(p) => <PasswordInput {...p} autoComplete="new-password" required value={next} onChange={(e) => setNext(e.target.value)} />}
          </Field>
          <PasswordChecklist password={next} />
          <Field label="Confirm new password" error={errors.confirm_password ?? (confirm && confirm !== next ? "Passwords don't match" : undefined)}>
            {(p) => <PasswordInput {...p} autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />}
          </Field>
          <Button type="submit" variant="dark" loading={busy} disabled={!current || !next || next !== confirm} className="self-start">
            Change password
          </Button>
        </form>
      </Card>
      <Card>
        <SectionHeader title="Where you're signed in" />
        {sessions.isPending ? (
          <Skeleton className="h-24" />
        ) : (
          <ul className="mb-5 divide-y divide-navy-900/[0.08]">
            {(sessions.data ?? []).map((s) => (
              <li key={s.family_id} className="py-3">
                <p className="font-bold">{describeAgent(s.user_agent)}</p>
                <p className="text-xs opacity-60">Signed in {formatDateTime(s.created_at)} · expires {formatDateTime(s.expires_at)}</p>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" className="ring-1 ring-navy-900/15" icon={<LogoutIcon size={16} />} onClick={() => logout()}>
            Log out
          </Button>
          <HoldButton onConfirm={() => logout(true)}>Hold to log out everywhere</HoldButton>
        </div>
      </Card>
    </>
  );
}
