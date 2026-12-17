"use client";

import Link from "next/link";
import { useState } from "react";
import { PageHeader } from "@/components/app/app-shell";
import { TrendChart } from "@/components/charts/charts";
import { StatusBadge } from "@/components/ui/badge";
import { Card, SectionHeader, StatCard } from "@/components/ui/card";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Tabs } from "@/components/ui/tabs";
import { useAdvertiserAnalytics } from "@/lib/api/hooks";
import { RANGE_PRESETS, type RangePreset } from "@/lib/constants";
import { formatCount, formatInt } from "@/lib/format";
import { formatNaira, formatNairaCompact } from "@/lib/money";

export default function AdvertiserAnalyticsPage() {
  const [preset, setPreset] = useState<RangePreset>("30d");
  const { data, error, isPending, refetch } = useAdvertiserAnalytics(preset);

  return (
    <>
      <PageHeader title="Analytics" subtitle="What your money bought: verified views, spend and cost per 1,000 views." />
      <Tabs value={preset} onChange={setPreset} items={RANGE_PRESETS} className="mb-5" />
      {isPending ? (
        <Skeleton className="h-96 rounded-[28px]" />
      ) : error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard tone="coral" label="Cost per 1,000 views" value={data.cost_per_1000_views ?? 0} format="naira" hint={data.cost_per_1000_views == null ? "No verified views yet" : undefined} />
            <StatCard index={1} label="Verified views" value={data.total_views} format="count" />
            <StatCard index={2} label="Spent" value={data.total_spent} format="naira" />
            <StatCard index={3} tone="sand" label="Creators taking part" value={data.creator_participation} />
          </div>
          {/* Two charts on purpose: views and naira don't share an axis. */}
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <SectionHeader title="Verified views" />
              <TrendChart data={data.views_over_time} label="Verified views" format={formatCount} />
            </Card>
            <Card>
              <SectionHeader title="Spend" />
              <TrendChart data={data.spend_over_time} label="Spend" format={formatNairaCompact} />
            </Card>
          </div>
          <SectionHeader title="By campaign" className="mt-8" />
          {data.campaigns.length === 0 ? (
            <EmptyState className="bg-navy-800" title="No campaign activity in this period" />
          ) : (
            <Card className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="text-xs opacity-60">
                  <tr>
                    <th className="py-2 pr-3 font-semibold">Campaign</th>
                    <th className="py-2 pr-3 font-semibold">Status</th>
                    <th className="py-2 pr-3 text-right font-semibold">Views</th>
                    <th className="py-2 pr-3 text-right font-semibold">Creators</th>
                    <th className="py-2 pr-3 text-right font-semibold">Spent</th>
                    <th className="py-2 pr-3 text-right font-semibold">Left</th>
                    <th className="py-2 text-right font-semibold">Cost / 1k</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-900/[0.08]">
                  {data.campaigns.map((c) => (
                    <tr key={c.campaign_id}>
                      <td className="py-3 pr-3 font-bold">
                        <Link href={`/advertiser/campaigns/${c.campaign_id}`} className="hover:underline">
                          {c.title}
                        </Link>
                      </td>
                      <td className="py-3 pr-3"><StatusBadge kind="campaign" value={c.status} /></td>
                      <td className="tabular py-3 pr-3 text-right">{formatCount(c.views)}</td>
                      <td className="tabular py-3 pr-3 text-right">{formatInt(c.creators)}</td>
                      <td className="tabular py-3 pr-3 text-right">{formatNaira(c.spent)}</td>
                      <td className="tabular py-3 pr-3 text-right">{formatNairaCompact(c.remaining_budget)}</td>
                      <td className="tabular py-3 text-right font-bold">{c.cost_per_1000_views == null ? "—" : formatNaira(c.cost_per_1000_views)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </>
      )}
    </>
  );
}
