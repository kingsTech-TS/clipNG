"use client";

import Link from "next/link";
import { PageHeader } from "@/components/app/app-shell";
import { ListCard, TransactionRow } from "@/components/app/rows";
import { StatusBadge } from "@/components/ui/badge";
import { ProgressRing } from "@/components/ui/brand";
import { ButtonLink } from "@/components/ui/button";
import { Card, SectionHeader, StatCard } from "@/components/ui/card";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { EyeIcon, LayersIcon, PlusIcon, WalletIcon } from "@/components/ui/icons";
import { useAdvertiserDashboard } from "@/lib/api/hooks";
import { formatCount } from "@/lib/format";
import { formatNaira, formatNairaCompact } from "@/lib/money";

export default function AdvertiserHome() {
  const { data, error, isPending, refetch } = useAdvertiserDashboard();

  if (isPending)
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Skeleton className="h-60 rounded-[28px]" />
        <Skeleton className="h-60 rounded-[28px]" />
      </div>
    );
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;

  const spentShare = data.total_budget ? data.total_spent / data.total_budget : 0;

  return (
    <>
      <PageHeader title="Your campaigns at a glance" subtitle="You only pay for views we verify." action={<ButtonLink href="/advertiser/campaigns/new" icon={<PlusIcon size={16} />}>New campaign</ButtonLink>} />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-6">
        <StatCard
          big
          tone="coral"
          className="md:col-span-3 md:row-span-2"
          label="Verified views delivered"
          value={data.total_views}
          format="count"
          icon={<EyeIcon size={18} />}
          hint={<>{formatCount(data.approved_submissions)} approved posts · {formatCount(data.pending_submissions)} in review</>}
        />
        <Card className="flex items-center gap-5 md:col-span-3">
          <div className="relative shrink-0">
            <ProgressRing value={spentShare} size={104} stroke={12} label={`${Math.round(spentShare * 100)}% of budget spent`} />
            <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center text-xl font-extrabold">
              {Math.round(spentShare * 100)}%
            </span>
          </div>
          <div>
            <p className="text-sm font-semibold opacity-70">Spent of total budget</p>
            <p className="text-3xl font-extrabold tracking-tight">{formatNairaCompact(data.total_spent)}</p>
            <p className="text-sm opacity-70">of {formatNaira(data.total_budget)} · {formatNairaCompact(data.remaining_budget)} left</p>
          </div>
        </Card>
        <StatCard index={2} tone="sand" className="md:col-span-1 md:col-start-4" label="Active" value={data.active_campaigns} icon={<LayersIcon size={18} />} />
        <StatCard index={3} tone="sand" className="md:col-span-2" label="Wallet" value={data.wallet_balance} format="naira" icon={<WalletIcon size={18} />} action={<ButtonLink href="/wallet/top-up" variant="dark" size="sm" className="self-start">Add money</ButtonLink>} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section>
          <SectionHeader title="Campaigns" action={<ButtonLink href="/advertiser/campaigns" variant="ghost" size="sm">See all</ButtonLink>} />
          {data.campaign_performance.length === 0 ? (
            <EmptyState className="bg-navy-800" title="No campaigns yet" body="Create your first campaign: set a budget and a payout per 1,000 views." action={<ButtonLink href="/advertiser/campaigns/new">Create a campaign</ButtonLink>} />
          ) : (
            <ul className="flex flex-col gap-2">
              {data.campaign_performance.slice(0, 6).map((c) => {
                const id = c.id ?? c._id ?? c.campaign_id ?? "";
                const share = c.budget ? c.spent_amount / c.budget : 0;
                return (
                  <li key={id}>
                    <Link href={`/advertiser/campaigns/${id}`} className="flex items-center gap-4 rounded-[24px] bg-cream-100 p-4 text-navy-900 transition-transform hover:-translate-y-0.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-extrabold">{c.title}</p>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-navy-900/10">
                          <div className="h-full rounded-full bg-navy-900" style={{ width: `${Math.min(100, share * 100)}%` }} />
                        </div>
                        <p className="mt-1 text-xs opacity-60">
                          {formatNairaCompact(c.spent_amount)} of {formatNairaCompact(c.budget)} · {formatCount(c.stats?.total_verified_views ?? 0)} views
                        </p>
                      </div>
                      <StatusBadge kind="campaign" value={c.status} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <section>
          <SectionHeader title="Recent activity" action={<ButtonLink href="/wallet" variant="ghost" size="sm">Wallet</ButtonLink>} />
          {data.recent_activity.length ? (
            <ListCard>
              {data.recent_activity.slice(0, 6).map((t) => (
                <TransactionRow key={t.id} t={t} />
              ))}
            </ListCard>
          ) : (
            <EmptyState className="bg-navy-800" title="No activity yet" />
          )}
        </section>
      </div>
    </>
  );
}
