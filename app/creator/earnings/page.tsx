"use client";

import Link from "next/link";
import { PageHeader } from "@/components/app/app-shell";
import { ListCard } from "@/components/app/rows";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { SectionHeader, StatCard } from "@/components/ui/card";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { useCreatorEarnings } from "@/lib/api/hooks";
import { formatDate, formatInt } from "@/lib/format";
import { formatNaira } from "@/lib/money";

const num = (v: unknown) => (typeof v === "number" ? v : 0);
const str = (v: unknown) => (typeof v === "string" ? v : null);

export default function EarningsPage() {
  const { data, error, isPending, refetch } = useCreatorEarnings();

  if (isPending) return <Skeleton className="h-96 rounded-[28px]" />;
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  const s = data.summary;

  return (
    <>
      <PageHeader title="Earnings" subtitle="Each line is a batch of newly verified views. Money waits in pending for the holding period, then becomes available." back={{ href: "/wallet", label: "Wallet" }} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard tone="coral" label="Total earned" value={s.total_earned} format="naira" />
        <StatCard index={1} label="Available" value={s.available_balance} format="naira" />
        <StatCard index={2} tone="sand" label="Pending" value={s.pending_balance} format="naira" />
        <StatCard index={3} tone="sand" label="Withdrawn" value={s.total_withdrawn} format="naira" />
      </div>
      <SectionHeader title="History" className="mt-8" />
      {data.items.length === 0 ? (
        <EmptyState className="bg-navy-800" title="No earnings yet" body="Earnings appear once your submissions' views are verified." action={<ButtonLink href="/explore">Find a campaign</ButtonLink>} />
      ) : (
        <ListCard>
          {data.items.map((e, i) => {
            const views = num(e.to_views) - num(e.from_views);
            const status = str(e.status);
            const submission = str(e.submission_id);
            return (
              <li key={str(e.id) ?? i} className="flex items-center gap-3 py-3.5">
                <div className="min-w-0 flex-1">
                  <p className="font-bold">
                    {formatInt(views)} views at {formatNaira(num(e.rate_per_1000))}/1k
                  </p>
                  <p className="text-xs opacity-60">
                    {formatDate(str(e.created_at))}
                    {status === "pending" && str(e.release_at) && <> · available {formatDate(str(e.release_at))}</>}
                    {submission && (
                      <>
                        {" · "}
                        <Link href={`/creator/submissions/${submission}`} className="underline">
                          submission
                        </Link>
                      </>
                    )}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <p className="tabular font-extrabold">+{formatNaira(num(e.net))}</p>
                  <p className="text-xs opacity-60">fee {formatNaira(num(e.fee))}</p>
                </div>
                {status && <Badge tone={status === "pending" ? "warning" : status === "released" ? "success" : "neutral"}>{status === "released" ? "Available" : status[0].toUpperCase() + status.slice(1)}</Badge>}
              </li>
            );
          })}
        </ListCard>
      )}
    </>
  );
}
