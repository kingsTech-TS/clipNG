"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useState } from "react";
import { ActionModal } from "@/components/app/action-modal";
import { PageHeader } from "@/components/app/app-shell";
import { Facts } from "@/components/app/rows";
import { Badge, PlatformIcon, StatusBadge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/brand";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, SectionHeader } from "@/components/ui/card";
import { ErrorState, Skeleton } from "@/components/ui/feedback";
import { Field, MoneyInput, Select } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { api, newIdempotencyKey } from "@/lib/api/client";
import type { SocialAccount, User, Wallet } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/auth-provider";
import { PLATFORM_LABEL, type Platform } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { formatNaira } from "@/lib/money";
import { humanize } from "@/lib/status";

type Detail = User & {
  failed_login_count: number;
  locked_until: string | null;
  profile: (Record<string, unknown> & { social_accounts?: SocialAccount[]; verification_status?: string; kyc_status?: string; company_name?: string; verification_documents?: { url?: string; secure_url?: string; document_type?: string }[] }) | null;
  wallet: Partial<Wallet> | null;
};

type Action =
  | { kind: "suspend" | "reactivate" }
  | { kind: "advertiser"; decision: "verified" | "rejected" }
  | { kind: "social"; platform: Platform }
  | { kind: "kyc" }
  | { kind: "adjust" };

export default function AdminUserDetail() {
  const { id } = useParams<{ id: string }>();
  const { user: me } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const { data: u, error, isPending, refetch } = useQuery({ queryKey: ["admin", "user", id], queryFn: () => api<Detail>(`/admin/users/${id}`) });
  const [action, setAction] = useState<Action | null>(null);
  const [kyc, setKyc] = useState<"verified" | "rejected" | "unverified">("verified");
  const [adjust, setAdjust] = useState<{ amount: number | null; direction: "credit" | "debit"; key: string }>({ amount: null, direction: "credit", key: newIdempotencyKey() });

  if (isPending) return <Skeleton className="h-96 rounded-[28px]" />;
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;

  const superAdmin = me?.role === "super_admin";
  const suspended = u.is_suspended || u.status === "suspended" || u.status === "deactivated";
  const p = u.profile;

  const titles: Record<Action["kind"], string> = {
    suspend: "Suspend user",
    reactivate: "Reactivate user",
    advertiser: "Brand verification",
    social: "Verify social account",
    kyc: "Set KYC status",
    adjust: "Wallet adjustment",
  };

  return (
    <>
      <PageHeader title={u.full_name} subtitle={`${u.email} · @${u.username}`} back={{ href: "/admin/users", label: "Users" }} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <Avatar name={u.full_name} src={u.avatar} size={56} />
              <div className="flex flex-wrap gap-2">
                <Badge tone="neutral" dot={false}>{humanize(u.role)}</Badge>
                <StatusBadge kind="user" value={u.status} />
                {u.email_verified ? <Badge tone="success">Email verified</Badge> : <Badge tone="warning">Email unverified</Badge>}
              </div>
            </div>
            <Facts
              items={[
                ["Joined", formatDateTime(u.created_at)],
                ["Last login", formatDateTime(u.last_login)],
                ["Failed logins", String(u.failed_login_count ?? 0)],
                ["Locked until", formatDateTime(u.locked_until)],
              ]}
            />
            {me?.id !== u.id && (
              <Button variant={suspended ? "primary" : "dark"} onClick={() => setAction({ kind: suspended ? "reactivate" : "suspend" })}>
                {suspended ? "Reactivate" : "Suspend"}
              </Button>
            )}
          </Card>
          {u.wallet && (
            <Card tone="sand">
              <SectionHeader title="Wallet" />
              <Facts
                items={[
                  ["Available", formatNaira(u.wallet.available_balance ?? 0)],
                  ["Pending", formatNaira(u.wallet.pending_balance ?? 0)],
                  ["Locked", formatNaira(u.wallet.locked_balance ?? 0)],
                  ["Earned", formatNaira(u.wallet.total_earned ?? 0)],
                ]}
              />
              <div className="mt-4 flex flex-wrap gap-2">
                <ButtonLink href={`/admin/finance?user=${u.id}`} variant="dark" size="sm">Transactions</ButtonLink>
                {superAdmin && <Button size="sm" variant="ghost" onClick={() => setAction({ kind: "adjust" })}>Adjust balance</Button>}
              </div>
            </Card>
          )}
        </div>
        <div className="flex flex-col gap-4">
          {u.role === "creator" && p && (
            <Card>
              <SectionHeader title="Creator" action={<Button size="sm" variant="ghost" onClick={() => setAction({ kind: "kyc" })}>Set KYC</Button>} />
              <p className="mb-3 text-sm">KYC: <strong>{humanize(p.kyc_status ?? "unverified")}</strong></p>
              <ul className="flex flex-col gap-2">
                {(p.social_accounts ?? []).map((a) => (
                  <li key={a.platform} className="flex items-center gap-3 rounded-[18px] bg-navy-900/[0.06] p-3">
                    <PlatformIcon platform={a.platform} size={18} />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold">@{a.username?.replace(/^@/, "")}</p>
                      {a.profile_url && (
                        <a href={a.profile_url} target="_blank" rel="noopener noreferrer" className="block truncate text-xs underline opacity-70">
                          {a.profile_url}
                        </a>
                      )}
                    </div>
                    {a.verified ? (
                      <Badge tone="success">Verified</Badge>
                    ) : (
                      <Button size="sm" variant="dark" onClick={() => setAction({ kind: "social", platform: a.platform as Platform })}>Verify</Button>
                    )}
                  </li>
                ))}
                {!p.social_accounts?.length && <li className="text-sm opacity-60">No social accounts linked.</li>}
              </ul>
            </Card>
          )}
          {u.role === "advertiser" && p && (
            <Card>
              <SectionHeader title={p.company_name ?? "Brand"} />
              <p className="mb-3 text-sm">Verification: <strong>{humanize(p.verification_status ?? "unverified")}</strong></p>
              {p.verification_documents?.length ? (
                <ul className="mb-4 flex flex-col gap-1 text-sm">
                  {p.verification_documents.map((d, i) => (
                    <li key={i}>
                      <a href={d.secure_url ?? d.url} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                        {humanize(d.document_type ?? "document")}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mb-4 text-sm opacity-60">No documents uploaded.</p>
              )}
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" onClick={() => setAction({ kind: "advertiser", decision: "rejected" })}>Reject</Button>
                <Button size="sm" variant="dark" onClick={() => setAction({ kind: "advertiser", decision: "verified" })}>Verify brand</Button>
              </div>
            </Card>
          )}
        </div>
      </div>

      <ActionModal
        open={action !== null}
        onClose={() => setAction(null)}
        title={action ? titles[action.kind] : ""}
        description={action?.kind === "social" ? `Mark ${PLATFORM_LABEL[action.platform]} as owned by this creator. Only do this after a real ownership check.` : undefined}
        reason={action?.kind === "advertiser" && action.decision === "verified" ? "optional" : "required"}
        reasonMin={action?.kind === "adjust" ? 10 : 3}
        requirePassword={action?.kind === "adjust"}
        danger={action?.kind === "suspend"}
        confirmLabel="Confirm"
        onSubmit={async ({ reason, password }) => {
          if (!action) return;
          const base = `/admin/users/${u.id}`;
          if (action.kind === "suspend" || action.kind === "reactivate") await api(`${base}/${action.kind}`, { method: "POST", body: { reason } });
          else if (action.kind === "advertiser") await api(`${base}/advertiser-verification`, { method: "POST", body: { decision: action.decision, reason: reason || null } });
          else if (action.kind === "social") await api(`${base}/social-accounts/verify`, { method: "POST", body: { platform: action.platform, reason } });
          else if (action.kind === "kyc") await api(`${base}/kyc`, { method: "POST", body: { status: kyc, reason } });
          else {
            if (!adjust.amount) throw new Error("Enter an amount");
            await api("/admin/wallet-adjustments", {
              method: "POST",
              body: { user_id: u.id, amount: adjust.amount, direction: adjust.direction, reason },
              idempotencyKey: adjust.key,
              confirmPassword: password,
            });
            setAdjust({ amount: null, direction: "credit", key: newIdempotencyKey() });
          }
          toast.success("Saved");
          void qc.invalidateQueries({ queryKey: ["admin"] });
        }}
      >
        {action?.kind === "kyc" && (
          <Field label="KYC status">
            {(fp) => (
              <Select {...fp} value={kyc} onChange={(e) => setKyc(e.target.value as typeof kyc)}>
                <option value="verified">Verified</option>
                <option value="rejected">Rejected</option>
                <option value="unverified">Unverified</option>
              </Select>
            )}
          </Field>
        )}
        {action?.kind === "adjust" && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Direction">
              {(fp) => (
                <Select {...fp} value={adjust.direction} onChange={(e) => setAdjust((a) => ({ ...a, direction: e.target.value as "credit" | "debit" }))}>
                  <option value="credit">Credit</option>
                  <option value="debit">Debit</option>
                </Select>
              )}
            </Field>
            <Field label="Amount">{(fp) => <MoneyInput {...fp} valueKobo={adjust.amount} onChangeKobo={(v) => setAdjust((a) => ({ ...a, amount: v }))} />}</Field>
          </div>
        )}
      </ActionModal>
    </>
  );
}
