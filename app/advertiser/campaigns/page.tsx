"use client";

import { useState } from "react";
import { PageHeader } from "@/components/app/app-shell";
import { CampaignCard } from "@/components/campaign-card";
import { StatusBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { PlusIcon } from "@/components/ui/icons";
import { Tabs } from "@/components/ui/tabs";
import { useAdvertiserCampaigns } from "@/lib/api/hooks";
import { formatCount, formatDate } from "@/lib/format";
import { formatNairaCompact } from "@/lib/money";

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
            <Skeleton key={i} className="h-96 rounded-[32px]" />
          ))}
        </div>
      ) : error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : data.items.length === 0 ? (
        <EmptyState className="bg-navy-800" title="No campaigns here" action={tab === "all" ? <ButtonLink href="/advertiser/campaigns/new">Create a campaign</ButtonLink> : undefined} />
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.items.map((c, i) => (
            <li key={c.id}>
              <CampaignCard
                campaign={c}
                index={i}
                href={`/advertiser/campaigns/${c.id}`}
                badge={<StatusBadge kind="campaign" value={c.status} className="bg-cream-50 shadow-sm" />}
                details={
                  <>
                    {formatNairaCompact(c.spent_amount)} spent of {formatNairaCompact(c.budget)} · {formatCount(c.stats?.total_verified_views ?? c.total_verified_views)} views · ends {formatDate(c.end_date)}
                  </>
                }
                cta="Manage"
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
