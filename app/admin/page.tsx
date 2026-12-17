"use client";

import Link from "next/link";
import { PageHeader } from "@/components/app/app-shell";
import { ListCard, TransactionRow } from "@/components/app/rows";
import { PillBars, TrendChart } from "@/components/charts/charts";
import { Card, SectionHeader, StatCard } from "@/components/ui/card";
import { ErrorState, Skeleton } from "@/components/ui/feedback";
import { ArrowRightIcon } from "@/components/ui/icons";
import { useAdminDashboard } from "@/lib/api/hooks";
import { formatInt } from "@/lib/format";
import { formatNaira, formatNairaCompact } from "@/lib/money";

export default function AdminOverview() {
  const { data, error, isPending, refetch } = useAdminDashboard();
  if (isPending) return <Skeleton className="h-[520px] rounded-[28px]" />;
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;

  const queues = [
    { href: "/admin/campaigns", label: "Campaigns to review", value: data.pending_campaigns },
    { href: "/admin/submissions", label: "Submissions to review", value: data.pending_submissions },
    { href: "/admin/withdrawals", label: "Withdrawals waiting", value: data.pending_withdrawals.count, hint: formatNaira(data.pending_withdrawals.amount) },
  ];

  return (
    <>
      <PageHeader title="Overview" subtitle="Queues first, then money and growth." />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {queues.map((q, i) => (
          <Link key={q.href} href={q.href} className={`group flex items-center justify-between rounded-[28px] p-6 transition-transform hover:-translate-y-0.5 ${i === 0 && q.value > 0 ?"bg-coral-500 text-navy-900" : "bg-cream-100 text-navy-900"}`}>
            <div>
              <p className="text-sm font-semibold opacity-70">{q.label}</p>
              <p className="text-4xl font-extrabold sm:text-5xl tracking-tight">{formatInt(q.value)}</p>
              {q.hint && <p className="text-sm opacity-70">{q.hint}</p>}
            </div>
            <span className="flex size-11 items-center justify-center rounded-full bg-navy-900 text-cream-100 transition-transform group-hover:translate-x-1">
              <ArrowRightIcon size={18} />
            </span>
          </Link>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard tone="sand" label="Platform revenue" value={data.platform_revenue} format="naira" />
        <StatCard index={1} tone="sand" label="Deposits" value={data.total_deposits} format="naira" />
        <StatCard index={2} tone="sand" label="Creator earnings" value={data.total_creator_earnings} format="naira" />
        <StatCard index={3} tone="sand" label="Paid out" value={data.total_withdrawals} format="naira" />
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <SectionHeader title="Revenue, last 30 days" />
          <TrendChart data={data.revenue_chart} label="Revenue" format={formatNairaCompact} />
        </Card>
        <Card>
          <SectionHeader title={`New users · ${formatInt(data.total_users)} total`} />
          <PillBars data={data.user_growth_chart} label="New users" format={formatInt} />
          <p className="mt-2 text-sm opacity-70">
            {formatInt(data.total_creators)} creators · {formatInt(data.total_advertisers)} brands · {formatInt(data.active_campaigns)} active campaigns
          </p>
        </Card>
      </div>
      <SectionHeader title="Latest transactions" className="mt-8" action={<Link href="/admin/finance" className="text-sm font-bold opacity-80 hover:opacity-100">Finance</Link>} />
      <ListCard>
        {data.recent_transactions.map((t) => (
          <TransactionRow key={t.id} t={t} />
        ))}
      </ListCard>
    </>
  );
}
