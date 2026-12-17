"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ActionModal } from "@/components/app/action-modal";
import { PageHeader } from "@/components/app/app-shell";
import { PlatformIcon, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/form";
import { ArrowUpRightIcon, FlagIcon } from "@/components/ui/icons";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api/client";
import { useAdminList } from "@/lib/api/hooks";
import type { Submission } from "@/lib/api/types";
import { formatCount, formatDateTime } from "@/lib/format";
import { humanize } from "@/lib/status";

const TABS = [
  { value: "pending_review", label: "To review" },
  { value: "under_verification", label: "Verifying" },
  { value: "flagged", label: "Flagged" },
  { value: "approved", label: "Approved" },
  { value: "paid", label: "Paid" },
  { value: "rejected", label: "Rejected" },
] as const;
type Tab = (typeof TABS)[number]["value"];
type Kind = "approve" | "reject" | "flag" | "metrics";

const CONFIG: Record<Kind, { title: string; confirm: string; reason: "required" | "optional"; label: string; min: number }> = {
  approve: { title: "Approve submission", confirm: "Approve", reason: "optional", label: "Notes", min: 0 },
  reject: { title: "Reject submission", confirm: "Reject", reason: "required", label: "Reason (shown to the creator)", min: 3 },
  flag: { title: "Flag for fraud review", confirm: "Flag", reason: "required", label: "What looks wrong?", min: 3 },
  metrics: { title: "Record verified metrics", confirm: "Record", reason: "required", label: "How did you verify these numbers?", min: 5 },
};

export default function AdminSubmissions() {
  const [tab, setTab] = useState<Tab>("pending_review");
  const { data, error, isPending, refetch } = useAdminList("submissions", { status: tab });
  const [action, setAction] = useState<{ kind: Kind; s: Submission } | null>(null);
  const [metrics, setMetrics] = useState({ views: "", likes: "", comments: "", shares: "" });
  const qc = useQueryClient();
  const toast = useToast();
  const items = (data?.items ?? []) as unknown as Submission[];
  const cfg = action ? CONFIG[action.kind] : CONFIG.approve;

  return (
    <>
      <PageHeader title="Submissions" subtitle="Check that posts follow the campaign rules. Record metrics by hand for platforms without API access." />
      <Tabs value={tab} onChange={setTab} items={TABS} className="mb-5" />
      {isPending ? (
        <Skeleton className="h-80 rounded-[28px]" />
      ) : error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : items.length === 0 ? (
        <EmptyState className="bg-navy-800" title="Nothing in this queue" />
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-3 rounded-[24px] bg-cream-100 p-4 text-navy-900">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-navy-900 text-cream-100">
                <PlatformIcon platform={s.platform} size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <a href={s.post_url} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center gap-1 font-bold hover:underline">
                  <span className="truncate">{s.post_url.replace(/^https?:\/\/(www\.)?/, "")}</span> <ArrowUpRightIcon size={14} />
                </a>
                <p className="text-xs opacity-60">
                  {formatDateTime(s.submitted_at)} · campaign …{s.campaign_id.slice(-6)} · creator …{s.creator_id.slice(-6)} · {formatCount(s.verified_views)} views
                  {s.verification_mode ? ` · ${humanize(s.verification_mode)}` : ""}
                </p>
                {s.flags?.length > 0 && (
                  <p className="mt-1 flex items-center gap-1 text-xs font-semibold">
                    <FlagIcon size={12} /> {s.flags.map((f) => f.message ?? f.reason ?? f.code ?? f.type).join(" · ")}
                  </p>
                )}
              </div>
              <StatusBadge kind="submission" value={s.status} />
              <div className="flex flex-wrap gap-1.5">
                <Button size="sm" variant="ghost" onClick={() => setAction({ kind: "metrics", s })}>Metrics</Button>
                {s.status !== "flagged" && <Button size="sm" variant="ghost" onClick={() => setAction({ kind: "flag", s })}>Flag</Button>}
                {["pending_review", "under_verification", "flagged"].includes(s.status) && (
                  <>
                    <Button size="sm" variant="ghost" onClick={() => setAction({ kind: "reject", s })}>Reject</Button>
                    <Button size="sm" variant="dark" onClick={() => setAction({ kind: "approve", s })}>Approve</Button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <ActionModal
        open={action !== null}
        onClose={() => {
          setAction(null);
          setMetrics({ views: "", likes: "", comments: "", shares: "" });
        }}
        title={cfg.title}
        confirmLabel={cfg.confirm}
        reason={cfg.reason}
        reasonLabel={cfg.label}
        reasonMin={cfg.min}
        danger={action?.kind === "reject" || action?.kind === "flag"}
        onSubmit={async ({ reason }) => {
          if (!action) return;
          const { kind, s } = action;
          let body: Record<string, unknown>;
          if (kind === "approve") body = { notes: reason || null };
          else if (kind === "metrics") {
            const n = (v: string) => Number(v || 0);
            body = { views: n(metrics.views), likes: n(metrics.likes), comments: n(metrics.comments), shares: n(metrics.shares), notes: reason };
          } else body = { reason };
          await api(`/admin/submissions/${s.id}/${kind}`, { method: "POST", body });
          toast.success(kind === "metrics" ? "Metrics recorded" : `Submission ${kind === "flag" ? "flagged" : kind + "d"}`);
          setMetrics({ views: "", likes: "", comments: "", shares: "" });
          void qc.invalidateQueries({ queryKey: ["admin"] });
        }}
      >
        {action?.kind === "metrics" && (
          <div className="grid grid-cols-2 gap-3">
            {(["views", "likes", "comments", "shares"] as const).map((k) => (
              <Field key={k} label={humanize(k)}>
                {(p) => <Input {...p} inputMode="numeric" required={k === "views"} value={metrics[k]} onChange={(e) => setMetrics((m) => ({ ...m, [k]: e.target.value.replace(/\D/g, "") }))} />}
              </Field>
            ))}
          </div>
        )}
      </ActionModal>
    </>
  );
}
