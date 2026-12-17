"use client";

import { ListCard, SubmissionRow, TransactionRow } from "@/components/app/rows";
import { PageHeader } from "@/components/app/app-shell";
import { PillBars, lastDays } from "@/components/charts/charts";
import { ButtonLink } from "@/components/ui/button";
import { Card, SectionHeader, StatCard } from "@/components/ui/card";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { ArrowUpRightIcon, EyeIcon, LayersIcon, WalletIcon } from "@/components/ui/icons";
import { useCreatorDashboard } from "@/lib/api/hooks";
import { formatNaira, formatNairaCompact } from "@/lib/money";

export default function CreatorHome() {
  const { data, error, isPending, refetch } = useCreatorDashboard();

  if (isPending) return <DashboardSkeleton />;
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;

  const week = lastDays(data.earnings_chart, 14);

  return (
    <>
      <PageHeader title="Your earnings" subtitle="Money moves to available once views are verified and the holding period ends." action={<ButtonLink href="/explore" icon={<ArrowUpRightIcon size={16} />}>Find campaigns</ButtonLink>} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-6">
        <StatCard
          big
          tone="coral"
          className="md:col-span-3 md:row-span-2"
          label="Available to withdraw"
          value={data.available_balance}
          format="naira"
          icon={<WalletIcon size={18} />}
          hint={<>Pending {formatNaira(data.pending_balance)}</>}
          action={
            <ButtonLink href="/wallet/withdraw" variant="dark" className="self-start">
              Withdraw
            </ButtonLink>
          }
        />
        <StatCard index={1} className="md:col-span-3" label="Total earned" value={data.total_earnings} format="naira" />
        <StatCard index={2} tone="sand" className="md:col-span-1 md:col-start-4" label="Views" value={data.total_views} format="count" icon={<EyeIcon size={18} />} />
        <StatCard index={3} tone="sand" className="md:col-span-1" label="Active" value={data.active_campaigns} icon={<LayersIcon size={18} />} />
        <StatCard index={4} tone="sand" className="md:col-span-1" label="In review" value={data.pending_submissions} />
      </div>

      <Card className="mt-4">
        <SectionHeader title="Earnings, last 14 days" />
        {week.some((p) => p.value > 0) ? (
          <PillBars data={week} label="Earnings per day" format={formatNairaCompact} />
        ) : (
          <EmptyState title="No earnings yet" body="Join a campaign, post, and submit your link. Earnings show up here as views are verified." action={<ButtonLink href="/explore">Explore campaigns</ButtonLink>} />
        )}
      </Card>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section>
          <SectionHeader title="Recent submissions" action={<ButtonLink href="/creator/submissions" variant="ghost" size="sm">See all</ButtonLink>} />
          {data.recent_submissions.length ? (
            <ListCard>
              {data.recent_submissions.slice(0, 5).map((s) => (
                <SubmissionRow key={s.id} s={s} href={`/creator/submissions/${s.id}`} />
              ))}
            </ListCard>
          ) : (
            <EmptyState className="bg-navy-800" title="Nothing submitted yet" body="Posted about a campaign? Submit the link to start earning." action={<ButtonLink href="/creator/submit" variant="secondary">Submit a post</ButtonLink>} />
          )}
        </section>
        <section>
          <SectionHeader title="Recent activity" action={<ButtonLink href="/wallet" variant="ghost" size="sm">Wallet</ButtonLink>} />
          {data.recent_transactions.length ? (
            <ListCard>
              {data.recent_transactions.slice(0, 5).map((t) => (
                <TransactionRow key={t.id} t={t} />
              ))}
            </ListCard>
          ) : (
            <EmptyState className="bg-navy-800" title="No money movements yet" />
          )}
        </section>
      </div>
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4" aria-busy="true" aria-label="Loading dashboard">
      <Skeleton className="h-12 w-64" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Skeleton className="h-64 rounded-[28px]" />
        <Skeleton className="h-64 rounded-[28px]" />
      </div>
      <Skeleton className="h-56 rounded-[28px]" />
    </div>
  );
}
