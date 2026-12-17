"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { ActionModal } from "@/components/app/action-modal";
import { PageHeader } from "@/components/app/app-shell";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api/client";
import { useAdminList } from "@/lib/api/hooks";
import type { Withdrawal } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import { formatNaira } from "@/lib/money";

const TABS = [
  { value: "pending", label: "Pending" },
  { value: "processing", label: "Processing" },
  { value: "successful", label: "Paid" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
] as const;
type Tab = (typeof TABS)[number]["value"];
type ReviewAction = "approve" | "reject" | "reconcile";

export default function AdminWithdrawals() {
  const [tab, setTab] = useState<Tab>("pending");
  const { data, error, isPending, refetch } = useAdminList("withdrawals", { status: tab });
  const [action, setAction] = useState<{ kind: ReviewAction; w: Withdrawal } | null>(null);
  const qc = useQueryClient();
  const toast = useToast();
  const items = (data?.items ?? []) as unknown as Withdrawal[];

  return (
    <>
      <PageHeader title="Withdrawals" subtitle="Flagged withdrawals wait here for a decision. Every decision needs your password." />
      <Tabs value={tab} onChange={setTab} items={TABS} className="mb-5" />
      {isPending ? (
        <Skeleton className="h-80 rounded-[28px]" />
      ) : error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : items.length === 0 ? (
        <EmptyState className="bg-navy-800" title="Nothing here" />
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((w) => (
            <li key={w.id} className="flex flex-wrap items-center gap-3 rounded-[24px] bg-cream-100 p-4 text-navy-900">
              <div className="min-w-0 flex-1">
                <p className="tabular text-xl font-extrabold">{formatNaira(w.amount)}</p>
                <p className="text-xs opacity-60">
                  {w.account_name} · {w.bank_name} ••{w.account_last4} · {formatDateTime(w.requested_at)} ·{" "}
                  <Link href={`/admin/users/${w.user_id}`} className="underline">user</Link>
                </p>
                {w.failure_reason && <p className="mt-1 text-xs font-semibold">{w.failure_reason}</p>}
              </div>
              {w.requires_review && <span className="rounded-full bg-coral-500 px-2.5 py-1 text-xs font-bold">Needs review</span>}
              <StatusBadge kind="withdrawal" value={w.status} />
              <div className="flex gap-1.5">
                {w.status === "pending" && (
                  <>
                    <Button size="sm" variant="ghost" onClick={() => setAction({ kind: "reject", w })}>Reject</Button>
                    <Button size="sm" variant="dark" onClick={() => setAction({ kind: "approve", w })}>Approve</Button>
                  </>
                )}
                {w.status === "processing" && <Button size="sm" variant="ghost" onClick={() => setAction({ kind: "reconcile", w })}>Reconcile</Button>}
              </div>
            </li>
          ))}
        </ul>
      )}
      <ActionModal
        open={action !== null}
        onClose={() => setAction(null)}
        title={action ? `${action.kind[0].toUpperCase()}${action.kind.slice(1)} ${formatNaira(action.w.amount)}` : ""}
        description={
          action?.kind === "approve"
            ? "The transfer is sent to the creator's bank through Paystack."
            : action?.kind === "reject"
              ? "The amount is released back to the creator's available balance."
              : "Re-checks the transfer with Paystack and settles it either way."
        }
        confirmLabel={action ? action.kind[0].toUpperCase() + action.kind.slice(1) : "Confirm"}
        requirePassword
        danger={action?.kind === "reject"}
        onSubmit={async ({ reason, password }) => {
          if (!action) return;
          await api(`/admin/withdrawals/${action.w.id}/review`, { method: "POST", body: { action: action.kind, reason }, confirmPassword: password });
          toast.success("Decision recorded");
          void qc.invalidateQueries({ queryKey: ["admin"] });
        }}
      />
    </>
  );
}
