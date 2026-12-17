"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { ActionModal } from "@/components/app/action-modal";
import { PageHeader } from "@/components/app/app-shell";
import { Facts } from "@/components/app/rows";
import { Badge, PlatformStack, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, SectionHeader } from "@/components/ui/card";
import { ErrorState, Skeleton } from "@/components/ui/feedback";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api/client";
import type { Campaign } from "@/lib/api/types";
import { PLATFORM_LABEL, type Platform } from "@/lib/constants";
import { formatDate, formatDateTime, formatInt } from "@/lib/format";
import { formatNaira, formatNairaWhole } from "@/lib/money";
import { awaitingLaunch, humanize, needsReview } from "@/lib/status";

type Detail = Campaign & { escrow_balance?: number };
type Asset = Campaign["campaign_assets"][number];
type Action = "approve" | "reject" | "cancel";

const PUBLIC_STATUSES = new Set(["active", "paused", "completed"]);

const assetUrl = (a: Asset) => a.secure_url ?? a.url ?? null;
const isImage = (a: Asset) => a.resource_type === "image" || /^(jpe?g|png|gif|webp|avif|svg)$/i.test(a.format ?? "");
const isVideo = (a: Asset) => a.resource_type === "video" || /^(mp4|mov|webm|m4v)$/i.test(a.format ?? "");

export default function AdminCampaignDetail() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const toast = useToast();
  const { data: c, error, isPending, refetch } = useQuery({
    queryKey: ["admin", "campaign", id],
    queryFn: () => api<Detail>(`/admin/campaigns/${id}`),
  });
  const [action, setAction] = useState<Action | null>(null);
  const [preview, setPreview] = useState<{ url: string; label: string } | null>(null);

  if (isPending) return <Skeleton className="h-96 rounded-[28px]" />;
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;

  const refresh = () => void qc.invalidateQueries({ queryKey: ["admin"] });

  const feature = async () => {
    try {
      await api(`/admin/campaigns/${c.id}/${c.featured ? "unfeature" : "feature"}`, { method: "POST" });
      toast.success(c.featured ? "Removed from featured" : "Featured on the homepage");
      refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
  };

  const assets = c.campaign_assets ?? [];
  const rules = c.campaign_rules ?? [];
  const reviews = c.reviews ?? [];

  return (
    <>
      <PageHeader
        title={c.title}
        subtitle={`${c.category} · created ${formatDateTime(c.created_at)}`}
        back={{ href: "/admin/campaigns", label: "Campaigns" }}
        action={
          <div className="flex flex-wrap gap-2">
            {(c.status === "active" || c.status === "paused") && (
              <Button size="sm" variant="secondary" onClick={() => void feature()}>
                {c.featured ? "Unfeature" : "Feature"}
              </Button>
            )}
            {!["completed", "cancelled"].includes(c.status) && (
              <Button size="sm" variant="ghost" onClick={() => setAction("cancel")}>Cancel campaign</Button>
            )}
            {needsReview(c) && (
              <>
                <Button size="sm" variant="ghost" onClick={() => setAction("reject")}>Reject</Button>
                <Button size="sm" onClick={() => setAction("approve")}>Approve</Button>
              </>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          {/* Cover image */}
          <div className="relative aspect-[16/9] overflow-hidden rounded-[28px] bg-navy-800">
            {c.cover_image ? (
              <button
                type="button"
                onClick={() => setPreview({ url: c.cover_image!, label: "Cover image" })}
                className="absolute inset-0 cursor-zoom-in"
                aria-label="View cover image full size"
              >
                <Image src={c.cover_image} alt="Campaign cover" fill priority sizes="(min-width: 1024px) 60vw, 100vw" className="object-cover" />
              </button>
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-sm text-cream-100/60">No cover image</div>
            )}
            <div className="pointer-events-none absolute left-4 top-4 flex gap-2">
              <StatusBadge kind="campaign" value={c.status} />
              {c.featured && <span className="rounded-full bg-coral-500 px-2.5 py-1 text-xs font-bold text-navy-900">Featured</span>}
            </div>
          </div>

          {awaitingLaunch(c) && (
            <Card tone="sand">
              <p className="text-sm">
                <strong>Approved.</strong> It goes live automatically once the brand has funded the full budget ({formatNaira(c.funded_amount ?? 0)} of {formatNaira(c.budget)} so far) and the start date ({formatDate(c.start_date)}) has passed.
              </p>
            </Card>
          )}

          <Card>
            <SectionHeader title="Description" />
            <p className="whitespace-pre-line text-sm">{c.description || <span className="opacity-60">No description.</span>}</p>
          </Card>

          <Card>
            <SectionHeader title={`Campaign rules (${rules.length})`} />
            {rules.length > 0 ? (
              <ol className="flex flex-col gap-3">
                {rules.map((rule, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xs font-extrabold text-cream-100">{i + 1}</span>
                    <span className="pt-0.5 text-sm">{rule}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm opacity-60">No rules set.</p>
            )}
          </Card>

          <Card>
            <SectionHeader title={`Brand assets (${assets.length})`} />
            {assets.length > 0 ? (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {assets.map((a, i) => {
                  const url = assetUrl(a);
                  const label = `Asset ${i + 1}${a.format ? ` (${a.format})` : ""}`;
                  if (!url) return null;
                  return (
                    <li key={i} className="flex flex-col gap-1.5">
                      {isImage(a) ? (
                        <button
                          type="button"
                          onClick={() => setPreview({ url, label })}
                          className="relative aspect-square cursor-zoom-in overflow-hidden rounded-[18px] bg-navy-900/[0.06]"
                          aria-label={`View ${label} full size`}
                        >
                          <Image src={url} alt={label} fill sizes="(min-width: 640px) 20vw, 50vw" className="object-cover" />
                        </button>
                      ) : isVideo(a) ? (
                        <video src={url} controls preload="metadata" className="aspect-square w-full rounded-[18px] bg-navy-900 object-contain" />
                      ) : (
                        <div className="flex aspect-square items-center justify-center rounded-[18px] bg-navy-900/[0.06] text-sm font-bold uppercase opacity-70">
                          {a.format ?? "file"}
                        </div>
                      )}
                      <a href={url} target="_blank" rel="noopener noreferrer" className="truncate text-xs font-semibold underline">
                        {label} ↗
                      </a>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm opacity-60">No assets uploaded.</p>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card tone="sand">
            <SectionHeader title="Money" />
            <Facts
              items={[
                ["Budget", formatNaira(c.budget)],
                ["Funded", formatNaira(c.funded_amount ?? 0)],
                ["Spent", formatNaira(c.spent_amount ?? 0)],
                ["In escrow", formatNaira(c.escrow_balance ?? c.remaining_budget ?? 0)],
                ["Payout / 1k views", formatNairaWhole(c.payout_per_1000_views)],
                ["Currency", c.currency],
              ]}
            />
          </Card>

          <Card>
            <SectionHeader title="Terms" />
            <Facts
              items={[
                ["Platforms", <PlatformStack key="p" platforms={c.target_platforms ?? []} />],
                ["Starts", formatDate(c.start_date)],
                ["Ends", formatDate(c.end_date)],
                ["Min. views", formatInt(c.minimum_views)],
                ["Cap per creator", c.maximum_views_per_creator ? formatInt(c.maximum_views_per_creator) : "None"],
                ["Joining", c.applications_require_approval ? "Brand approves" : "Open to all"],
              ]}
            />
            <p className="mt-3 text-xs opacity-60">
              {(c.target_platforms ?? []).map((p) => PLATFORM_LABEL[p as Platform] ?? p).join(", ")}
              {c.terms_locked ? " · terms locked" : ""}
            </p>
          </Card>

          <Card>
            <SectionHeader title="Brand" />
            <Link href={`/admin/users/${c.advertiser_id}`} className="text-sm font-bold underline">
              View advertiser profile
            </Link>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge tone="neutral" dot={false}>Approval: {humanize(c.approval_status ?? "pending")}</Badge>
              {/* The public endpoint 404s for anything not active/paused/completed (backend DISCOVERABLE_DETAIL_STATUSES). */}
              {PUBLIC_STATUSES.has(c.status) && (
                <Link href={`/campaigns/${c.id}`} className="text-sm font-semibold underline">Public page</Link>
              )}
            </div>
            {c.rejection_reason && <p className="mt-3 text-sm"><strong>Rejection reason:</strong> {c.rejection_reason}</p>}
          </Card>

          {c.stats && (
            <Card>
              <SectionHeader title="Activity" />
              <Facts
                items={[
                  ["Creators", formatInt(c.stats.creators_count)],
                  ["Applications", formatInt(c.stats.applications_count)],
                  ["Submissions", formatInt(c.stats.submissions_count)],
                  ["Approved", formatInt(c.stats.approved_submissions)],
                  ["Verified views", formatInt(c.stats.total_verified_views)],
                  ["Paid out", formatNaira(c.stats.total_paid)],
                ]}
              />
            </Card>
          )}

          <Card>
            <SectionHeader title="Review history" />
            {reviews.length > 0 ? (
              <ul className="flex flex-col gap-2 text-sm">
                {reviews.map((r, i) => (
                  <li key={i} className="rounded-[18px] bg-navy-900/[0.06] p-3">
                    <p className="font-bold">{humanize(r.decision)} · <span className="font-normal opacity-60">{formatDateTime(r.created_at)}</span></p>
                    {(r.reason || r.notes) && <p className="mt-1 whitespace-pre-line">{r.reason || r.notes}</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm opacity-60">Not reviewed yet.</p>
            )}
          </Card>
        </div>
      </div>

      <Modal open={preview !== null} onClose={() => setPreview(null)} title={preview?.label ?? ""} className="sm:max-w-4xl!">
        {preview && (
          <div className="flex flex-col gap-3">
            {/* Plain img so the full original resolution and aspect ratio show without cropping. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview.url} alt={preview.label} className="max-h-[75vh] w-full rounded-[18px] object-contain" />
            <a href={preview.url} target="_blank" rel="noopener noreferrer" className="self-end text-sm font-bold underline">
              Open original ↗
            </a>
          </div>
        )}
      </Modal>

      <ActionModal
        open={action !== null}
        onClose={() => setAction(null)}
        title={action === "approve" ? "Approve campaign" : action === "reject" ? "Reject campaign" : "Cancel campaign"}
        description={action === "cancel" ? "Unspent budget goes back to the brand's wallet. Creators can't submit new posts." : c.title}
        reason={action === "approve" ? "optional" : "required"}
        reasonLabel={action === "approve" ? "Notes" : "Reason (shown to the brand)"}
        confirmLabel={action === "approve" ? "Approve" : action === "reject" ? "Reject" : "Cancel campaign"}
        danger={action !== "approve"}
        onSubmit={async ({ reason }) => {
          if (!action) return;
          const body = action === "approve" ? { notes: reason || null } : { reason };
          await api(`/admin/campaigns/${c.id}/${action}`, { method: "POST", body });
          toast.success(action === "approve" ? "Approved" : action === "reject" ? "Rejected" : "Cancelled");
          refresh();
        }}
      />
    </>
  );
}
