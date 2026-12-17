"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/app/app-shell";
import { Facts } from "@/components/app/rows";
import { TrendChart } from "@/components/charts/charts";
import { PlatformIcon, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, SectionHeader } from "@/components/ui/card";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Field, Textarea } from "@/components/ui/form";
import { ArrowUpRightIcon, FlagIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/errors";
import { keys, useSubmission } from "@/lib/api/hooks";
import { formatCount, formatDateTime, formatInt } from "@/lib/format";
import { formatNaira } from "@/lib/money";
import { humanize } from "@/lib/status";

const EDITABLE = new Set(["pending_review", "under_verification"]);

export default function SubmissionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: s, error, isPending, refetch } = useSubmission(id);
  const queryClient = useQueryClient();
  const toast = useToast();
  const [caption, setCaption] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (isPending) return <Skeleton className="h-[480px] rounded-[28px]" />;
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;

  const series = [...s.snapshots]
    .filter((p) => p.captured_at || p.created_at)
    .reverse()
    .map((p) => ({ date: (p.captured_at ?? p.created_at)!, value: p.views }));

  const history = [...s.review_history].reverse();

  return (
    <>
      <PageHeader
        title="Submission"
        subtitle={<span className="flex min-w-0 items-center gap-2"><PlatformIcon platform={s.platform} size={16} className="shrink-0" /> <span className="min-w-0 break-all">{s.post_url.replace(/^https?:\/\/(www\.)?/, "")}</span></span>}
        back={{ href: "/creator/submissions", label: "Submissions" }}
        action={
          <a href={s.post_url} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full bg-cream-100 px-5 text-sm font-bold text-navy-900">
            Open post <ArrowUpRightIcon size={16} />
          </a>
        }
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <Card tone="coral">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-semibold opacity-70">Verified views</p>
              <StatusBadge kind="submission" value={s.status} className="bg-navy-900 text-cream-100" />
            </div>
            <p className="mt-2 text-5xl font-extrabold sm:text-6xl tracking-tight tabular">{formatInt(s.verified_views)}</p>
            <p className="mt-1 text-sm font-semibold opacity-70">
              {formatInt(s.eligible_views)} eligible · {formatNaira(s.settled_amount_gross)} settled so far
            </p>
          </Card>
          <Card>
            <SectionHeader title="Views over time" />
            {series.length > 1 ? (
              <TrendChart data={series} label="Verified views" format={formatCount} />
            ) : (
              <EmptyState title="Waiting for the first readings" body="We check your post's views regularly. The chart fills in as readings arrive." />
            )}
          </Card>
          {s.flags.length > 0 && (
            <Card tone="sand">
              <SectionHeader title="Flags" />
              <ul className="flex flex-col gap-2">
                {s.flags.map((f, i) => (
                  <li key={i} className="flex gap-2 text-sm">
                    <FlagIcon size={16} className="mt-0.5 shrink-0" />
                    <span>{f.message ?? f.reason ?? humanize(f.code ?? f.type ?? "flag")}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
        <div className="flex flex-col gap-4">
          <Card>
            <Facts
              items={[
                ["Submitted", formatDateTime(s.submitted_at)],
                ["Approved", formatDateTime(s.approved_at)],
                ["Last checked", formatDateTime(s.last_verified_at)],
                ["Verification", s.verification_mode ? humanize(s.verification_mode) : "—"],
              ]}
            />
            {s.rejection_reason && <p className="mt-4 rounded-[16px] bg-navy-900/[0.06] p-3 text-sm"><strong>Reason:</strong> {s.rejection_reason}</p>}
            {s.review_notes && <p className="mt-3 rounded-[16px] bg-navy-900/[0.06] p-3 text-sm"><strong>Reviewer note:</strong> {s.review_notes}</p>}
          </Card>
          {EDITABLE.has(s.status) && (
            <Card>
              <form
                className="flex flex-col gap-3"
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSaving(true);
                  try {
                    await api(`/submissions/${s.id}`, { method: "PATCH", body: { caption: (caption ?? s.caption ?? "").trim() || null } });
                    toast.success("Caption saved");
                    void queryClient.invalidateQueries({ queryKey: keys.submission(s.id) });
                  } catch (err) {
                    toast.error(errorMessage(err));
                  } finally {
                    setSaving(false);
                  }
                }}
              >
                <Field label="Caption">
                  {(p) => <Textarea {...p} rows={3} maxLength={2200} value={caption ?? s.caption ?? ""} onChange={(e) => setCaption(e.target.value)} />}
                </Field>
                <Button type="submit" variant="dark" loading={saving} disabled={caption === null}>
                  Save caption
                </Button>
              </form>
            </Card>
          )}
          {history.length > 0 && (
            <Card>
              <SectionHeader title="Timeline" />
              <ol className="relative ml-2 border-l-2 border-navy-900/10">
                {history.map((h, i) => (
                  <li key={i} className="relative pb-4 pl-5 last:pb-0">
                    <span aria-hidden="true" className={`absolute -left-[7px] top-1 size-3 rounded-full ${i === 0 ?"bg-coral-500" : "bg-navy-900/30"}`} />
                    <p className="text-sm font-bold">{humanize(h.action ?? h.status ?? "update")}</p>
                    <p className="text-xs opacity-60">{formatDateTime(h.at ?? h.created_at)}</p>
                    {(h.notes || h.reason) && <p className="mt-1 text-sm opacity-80">{h.notes ?? h.reason}</p>}
                  </li>
                ))}
              </ol>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
