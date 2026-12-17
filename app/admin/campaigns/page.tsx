"use client";

import { useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ActionModal } from "@/components/app/action-modal";
import { PageHeader } from "@/components/app/app-shell";
import { PlatformStack, StatusBadge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api/client";
import { useAdminList } from "@/lib/api/hooks";
import type { Campaign } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { formatNaira, formatNairaWhole } from "@/lib/money";
import { needsReview } from "@/lib/status";

const TABS = [
  { value: "pending_review", label: "To review" },
  { value: "awaiting_launch", label: "Approved, not live" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "draft", label: "Drafts" },
  { value: "rejected", label: "Rejected" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
] as const;
type Tab = (typeof TABS)[number]["value"];
type Action = { kind: "approve" | "reject" | "cancel"; c: Campaign };

/**
 * An approved campaign keeps status pending_review until it is funded and its start date arrives,
 * so the review queue must also filter on approval_status or approved campaigns show up again
 * and a second approve gets a 409.
 */
const TAB_QUERY: Record<Tab, { status: string; approval_status?: string }> = {
  pending_review: { status: "pending_review", approval_status: "pending" },
  awaiting_launch: { status: "pending_review", approval_status: "approved" },
  active: { status: "active" },
  paused: { status: "paused" },
  draft: { status: "draft" },
  rejected: { status: "rejected" },
  completed: { status: "completed" },
  cancelled: { status: "cancelled" },
};

export default function AdminCampaigns() {
  const [tab, setTab] = useState<Tab>("pending_review");
  const { data, error, isPending, refetch } = useAdminList("campaigns", TAB_QUERY[tab]);
  const [action, setAction] = useState<Action | null>(null);
  const qc = useQueryClient();
  const toast = useToast();
  const items = (data?.items ?? []) as unknown as Campaign[];

  const refresh = () => void qc.invalidateQueries({ queryKey: ["admin"] });

  return (
    <>
      <PageHeader title="Campaigns" subtitle="Approve campaigns before they go live; feature the best ones on the homepage." />
      <Tabs value={tab} onChange={setTab} items={TABS} className="mb-5" />
      {isPending ? (
        <Skeleton className="h-80 rounded-[28px]" />
      ) : error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : items.length === 0 ? (
        <EmptyState className="bg-navy-800" title={tab === "pending_review" ? "Review queue is empty" : "Nothing here"} />
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-3 rounded-[24px] bg-cream-100 p-4 text-navy-900">
              <Link href={`/admin/campaigns/${c.id}`} className="relative size-14 shrink-0 overflow-hidden rounded-[16px] bg-navy-900/10" aria-label={`Review ${c.title}`}>
                {c.cover_image && <Image src={c.cover_image} alt="" fill sizes="56px" className="object-cover" />}
              </Link>
              <div className="min-w-0 flex-1">
                <Link href={`/admin/campaigns/${c.id}`} className="font-extrabold hover:underline">
                  {c.title}
                </Link>
                <p className="text-xs opacity-60">
                  {c.category} · {formatNairaWhole(c.payout_per_1000_views)}/1k · budget {formatNaira(c.budget)} · funded {formatNaira(c.funded_amount ?? 0)} · {formatDate(c.start_date)} – {formatDate(c.end_date)}
                </p>
              </div>
              <PlatformStack platforms={c.target_platforms ?? []} />
              {c.featured && <span className="rounded-full bg-coral-500 px-2.5 py-1 text-xs font-bold">Featured</span>}
              {c.status === "pending_review" && c.approval_status === "approved" ? (
                <span className="rounded-full bg-navy-900/[0.07] px-2.5 py-1 text-xs font-bold">Approved · awaiting funding/start</span>
              ) : (
                <StatusBadge kind="campaign" value={c.status} />
              )}
              <div className="flex gap-2">
                {needsReview(c) ? (
                  <>
                    <ButtonLink href={`/admin/campaigns/${c.id}`} size="sm" variant="secondary" className="ring-1 ring-navy-900/15">Review</ButtonLink>
                    <Button size="sm" variant="ghost" onClick={() => setAction({ kind: "reject", c })}>Reject</Button>
                    <Button size="sm" variant="dark" onClick={() => setAction({ kind: "approve", c })}>Approve</Button>
                  </>
                ) : (
                  <ButtonLink href={`/admin/campaigns/${c.id}`} size="sm" variant="ghost">Details</ButtonLink>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <ActionModal
        open={action !== null}
        onClose={() => setAction(null)}
        title={action?.kind === "approve" ? "Approve campaign" : action?.kind === "reject" ? "Reject campaign" : "Cancel campaign"}
        description={action?.kind === "cancel" ? "Unspent budget goes back to the brand's wallet. Creators can't submit new posts." : action?.c.title}
        reason={action?.kind === "approve" ? "optional" : "required"}
        reasonLabel={action?.kind === "approve" ? "Notes" : "Reason (shown to the brand)"}
        confirmLabel={action?.kind === "approve" ? "Approve" : action?.kind === "reject" ? "Reject" : "Cancel campaign"}
        danger={action?.kind !== "approve"}
        onSubmit={async ({ reason }) => {
          if (!action) return;
          const body = action.kind === "approve" ? { notes: reason || null } : { reason };
          await api(`/admin/campaigns/${action.c.id}/${action.kind}`, { method: "POST", body });
          toast.success(action.kind === "approve" ? "Approved" : action.kind === "reject" ? "Rejected" : "Cancelled");
          refresh();
        }}
      />
    </>
  );
}
