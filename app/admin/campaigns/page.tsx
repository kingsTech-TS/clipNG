"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { ActionModal } from "@/components/app/action-modal";
import { PageHeader } from "@/components/app/app-shell";
import { PlatformStack, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Modal } from "@/components/ui/modal";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api/client";
import { useAdminList } from "@/lib/api/hooks";
import type { Campaign } from "@/lib/api/types";
import { formatDate, formatInt } from "@/lib/format";
import { formatNaira, formatNairaWhole } from "@/lib/money";

const TABS = [
  { value: "pending_review", label: "To review" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "draft", label: "Drafts" },
  { value: "rejected", label: "Rejected" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
] as const;
type Tab = (typeof TABS)[number]["value"];
type Action = { kind: "approve" | "reject" | "cancel"; c: Campaign };

export default function AdminCampaigns() {
  const [tab, setTab] = useState<Tab>("pending_review");
  const { data, error, isPending, refetch } = useAdminList("campaigns", { status: tab });
  const [open, setOpen] = useState<Campaign | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const qc = useQueryClient();
  const toast = useToast();
  const items = (data?.items ?? []) as unknown as Campaign[];

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["admin"] });
    setOpen(null);
  };

  const feature = async (c: Campaign) => {
    try {
      await api(`/admin/campaigns/${c.id}/${c.featured ? "unfeature" : "feature"}`, { method: "POST" });
      toast.success(c.featured ? "Removed from featured" : "Featured on the homepage");
      refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
  };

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
              <div className="min-w-0 flex-1">
                <button type="button" onClick={() => setOpen(c)} className="text-left font-extrabold hover:underline">
                  {c.title}
                </button>
                <p className="text-xs opacity-60">
                  {c.category} · {formatNairaWhole(c.payout_per_1000_views)}/1k · budget {formatNaira(c.budget)} · funded {formatNaira(c.funded_amount ?? 0)} · {formatDate(c.start_date)} – {formatDate(c.end_date)}
                </p>
              </div>
              <PlatformStack platforms={c.target_platforms ?? []} />
              {c.featured && <span className="rounded-full bg-coral-500 px-2.5 py-1 text-xs font-bold">Featured</span>}
              <StatusBadge kind="campaign" value={c.status} />
              <div className="flex gap-2">
                {c.status === "pending_review" ? (
                  <>
                    <Button size="sm" variant="ghost" onClick={() => setAction({ kind: "reject", c })}>Reject</Button>
                    <Button size="sm" variant="dark" onClick={() => setAction({ kind: "approve", c })}>Approve</Button>
                  </>
                ) : (
                  <Button size="sm" variant="ghost" onClick={() => setOpen(c)}>Details</Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal open={open !== null} onClose={() => setOpen(null)} title={open?.title ?? ""}>
        {open && (
          <div className="flex flex-col gap-4 text-sm">
            <div className="flex flex-wrap gap-2">
              <StatusBadge kind="campaign" value={open.status} />
              <span className="rounded-full bg-navy-900/[0.07] px-2.5 py-1 text-xs font-bold">{open.category}</span>
            </div>
            <p className="max-h-60 overflow-auto whitespace-pre-line">{open.description}</p>
            {open.campaign_rules?.length > 0 && (
              <ul className="list-disc pl-5">
                {open.campaign_rules.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            )}
            <p className="opacity-70">
              Min views {formatInt(open.minimum_views)} · cap {open.maximum_views_per_creator ? formatInt(open.maximum_views_per_creator) : "none"} · {open.applications_require_approval ? "creator approval on" : "open to all"}
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <Link href={`/campaigns/${open.id}`} className="mr-auto self-center font-bold underline">Public page</Link>
              {(open.status === "active" || open.status === "paused") && (
                <Button size="sm" variant="secondary" className="ring-1 ring-navy-900/15" onClick={() => feature(open)}>
                  {open.featured ? "Unfeature" : "Feature"}
                </Button>
              )}
              {!["completed", "cancelled"].includes(open.status) && (
                <Button size="sm" variant="ghost" onClick={() => setAction({ kind: "cancel", c: open })}>Cancel campaign</Button>
              )}
              {open.status === "pending_review" && (
                <>
                  <Button size="sm" variant="ghost" onClick={() => setAction({ kind: "reject", c: open })}>Reject</Button>
                  <Button size="sm" variant="dark" onClick={() => setAction({ kind: "approve", c: open })}>Approve</Button>
                </>
              )}
            </div>
          </div>
        )}
      </Modal>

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
