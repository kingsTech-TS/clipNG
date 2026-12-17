"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { PageHeader } from "@/components/app/app-shell";
import { PlatformStack, StatusBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { PlusIcon } from "@/components/ui/icons";
import { Tabs } from "@/components/ui/tabs";
import { useAdvertiserCampaigns } from "@/lib/api/hooks";
import { formatCount, formatDate } from "@/lib/format";
import { formatNairaCompact, formatNairaWhole } from "@/lib/money";

const TABS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "draft", label: "Drafts" },
  { value: "pending_review", label: "In review" },
  { value: "paused", label: "Paused" },
  { value: "completed", label: "Completed" },
  { value: "rejected", label: "Rejected" },
] as const;
type Tab = (typeof TABS)[number]["value"];

export default function AdvertiserCampaigns() {
  const [tab, setTab] = useState<Tab>("all");
  const { data, error, isPending, refetch } = useAdvertiserCampaigns(tab === "all" ? undefined : tab);

  return (
    <>
      <PageHeader title="Campaigns" action={<ButtonLink href="/advertiser/campaigns/new" icon={<PlusIcon size={16} />}>New campaign</ButtonLink>} />
      <Tabs value={tab} onChange={setTab} items={TABS} className="mb-5" />
      {isPending ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-56 rounded-[28px]" />
          ))}
        </div>
      ) : error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : data.items.length === 0 ? (
        <EmptyState className="bg-navy-800" title="No campaigns here" action={tab === "all" ? <ButtonLink href="/advertiser/campaigns/new">Create a campaign</ButtonLink> : undefined} />
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {data.items.map((c) => {
            const share = c.budget ? c.spent_amount / c.budget : 0;
            return (
              <li key={c.id}>
                <Link href={`/advertiser/campaigns/${c.id}`} className="group flex h-full flex-col overflow-hidden rounded-[28px] bg-cream-100 text-navy-900 transition-transform hover:-translate-y-1">
                  <div className="relative h-28 bg-gradient-to-br from-coral-300 to-coral-500">
                    {c.cover_image && <Image src={c.cover_image} alt="" fill sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw" className="object-cover" />}
                    <StatusBadge kind="campaign" value={c.status} className="absolute left-3 top-3 bg-cream-100" />
                  </div>
                  <div className="flex flex-1 flex-col gap-3 p-5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="line-clamp-2 font-extrabold">{c.title}</p>
                      <PlatformStack platforms={c.target_platforms} />
                    </div>
                    <p className="text-sm opacity-70">
                      {formatNairaWhole(c.payout_per_1000_views)}/1k views · ends {formatDate(c.end_date)}
                    </p>
                    <div className="mt-auto">
                      <div className="h-2 overflow-hidden rounded-full bg-navy-900/10">
                        <div className="h-full rounded-full bg-navy-900" style={{ width: `${Math.min(100, share * 100)}%` }} />
                      </div>
                      <div className="mt-1.5 flex justify-between text-xs opacity-70">
                        <span>{formatNairaCompact(c.spent_amount)} spent of {formatNairaCompact(c.budget)}</span>
                        <span>{formatCount(c.stats?.total_verified_views ?? c.total_verified_views)} views</span>
                      </div>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
