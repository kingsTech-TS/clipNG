"use client";

import Link from "next/link";
import { useState } from "react";
import { PageHeader } from "@/components/app/app-shell";
import { TrendChart } from "@/components/charts/charts";
import { PlatformIcon, StatusBadge } from "@/components/ui/badge";
import { ProgressRing } from "@/components/ui/brand";
import { Card, SectionHeader } from "@/components/ui/card";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Tabs } from "@/components/ui/tabs";
import { useCreatorAnalytics } from "@/lib/api/hooks";
import { RANGE_PRESETS, type RangePreset } from "@/lib/constants";
import { formatCount, formatInt } from "@/lib/format";
import { formatNaira, formatNairaCompact } from "@/lib/money";
import { humanize } from "@/lib/status";

export default function CreatorAnalyticsPage() {
  const [preset, setPreset] = useState<RangePreset>("30d");
  const { data, error, isPending, refetch } = useCreatorAnalytics(preset);

  return (
    <>
      <PageHeader title="Analytics" subtitle="Verified views and earnings for the period you pick." />
      <Tabs value={preset} onChange={setPreset} items={RANGE_PRESETS} className="mb-5" />
      {isPending ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Skeleton className="h-72 rounded-[28px]" />
          <Skeleton className="h-72 rounded-[28px]" />
        </div>
      ) : error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : (
        <>
          {/* Views and earnings use different units, so two charts (never a dual axis). */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <SectionHeader title="Verified views" />
              <TrendChart data={data.views_over_time} label="Verified views" format={formatCount} />
            </Card>
            <Card>
              <SectionHeader title="Earnings" />
              <TrendChart data={data.earnings_over_time} label="Earnings" format={formatNairaCompact} />
            </Card>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <Card className="flex flex-col items-center justify-center gap-3 text-center">
              <p className="text-sm font-semibold opacity-70">Approval rate</p>
              {data.approval_rate == null ? (
                <p className="text-sm font-semibold">No reviewed submissions in this period.</p>
              ) : (
                <div className="relative">
                  <ProgressRing value={data.approval_rate} size={140} stroke={14} label={`${Math.round(data.approval_rate * 100)}% approved`} />
                  <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center text-3xl font-extrabold">
                    {Math.round(data.approval_rate * 100)}%
                  </span>
                </div>
              )}
              <div className="flex flex-wrap justify-center gap-2">
                {Object.entries(data.submission_status_counts).map(([k, v]) => (
                  <span key={k} className="rounded-full bg-navy-900/10 px-3 py-1 text-xs font-bold">
                    {humanize(k)}: {v}
                  </span>
                ))}
              </div>
            </Card>
            <Card>
              <SectionHeader title="By campaign" />
              {data.campaign_performance.length === 0 ? (
                <EmptyState title="No campaign activity in this period" />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-xs opacity-60">
                      <tr>
                        <th className="py-2 pr-3 font-semibold">Campaign</th>
                        <th className="py-2 pr-3 text-right font-semibold">Posts</th>
                        <th className="py-2 pr-3 text-right font-semibold">Views</th>
                        <th className="py-2 text-right font-semibold">Earned (gross)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-navy-900/[0.08]">
                      {data.campaign_performance.map((c) => (
                        <tr key={c.campaign_id}>
                          <td className="py-3 pr-3 font-bold">
                            <Link href={`/campaigns/${c.campaign_id}`} className="hover:underline">
                              {c.title}
                            </Link>
                          </td>
                          <td className="tabular py-3 pr-3 text-right">{formatInt(c.submissions)}</td>
                          <td className="tabular py-3 pr-3 text-right">{formatCount(c.views)}</td>
                          <td className="tabular py-3 text-right font-bold">{formatNaira(c.earned_gross)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>
          <SectionHeader title="Top content" className="mt-8" />
          {data.top_content.length === 0 ? (
            <EmptyState className="bg-navy-800" title="No posts with views yet" />
          ) : (
            <ol className="flex flex-col gap-2">
              {data.top_content.map((t, i) => (
                <li key={t.id}>
                  <Link href={`/creator/submissions/${t.id}`} className={`flex items-center gap-3 rounded-full py-2 pl-2 pr-5 ${i === 0 ?"bg-coral-500 text-navy-900" : "bg-cream-100 text-navy-900"}`}>
                    <span className="flex size-10 items-center justify-center rounded-full bg-navy-900 text-sm font-extrabold text-cream-100">{i + 1}</span>
                    <PlatformIcon platform={t.platform} size={18} />
                    <span className="min-w-0 flex-1 truncate font-semibold">{t.post_url.replace(/^https?:\/\/(www\.)?/, "")}</span>
                    <StatusBadge kind="submission" value={t.status} className="hidden sm:inline-flex" />
                    <span className="tabular font-extrabold">{formatCount(t.verified_views)}</span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </>
  );
}
