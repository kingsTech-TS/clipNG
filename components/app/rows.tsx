"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { PlatformIcon, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowRightIcon } from "@/components/ui/icons";
import type { Submission, Transaction } from "@/lib/api/types";
import { cn, formatCount, formatDateTime } from "@/lib/format";
import { formatNaira } from "@/lib/money";
import { TRANSACTION_TYPE_LABEL, humanize } from "@/lib/status";

/** A cream list card: rows separated by hairlines. */
export function ListCard({ children, className }: { children: ReactNode; className?: string }) {
  return <ul className={cn("divide-y divide-navy-900/[0.08] rounded-[28px] bg-cream-100 px-5 text-navy-900", className)}>{children}</ul>;
}

export function TransactionRow({ t }: { t: Transaction }) {
  const credit = t.direction === "credit";
  return (
    <li className="flex items-center gap-3 py-3.5">
      <span
        aria-hidden="true"
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-full text-lg font-extrabold",
          credit ? "bg-navy-900 text-cream-100" : "bg-navy-900/[0.08] text-navy-900",
        )}
      >
        {credit ? "+" : "−"}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold">{t.description || TRANSACTION_TYPE_LABEL[t.transaction_type] || humanize(t.transaction_type)}</p>
        <p className="text-xs opacity-60">
          {formatDateTime(t.created_at)} · {TRANSACTION_TYPE_LABEL[t.transaction_type] ?? humanize(t.transaction_type)}
        </p>
      </div>
      <div className="text-right">
        <p className="tabular font-extrabold">
          <span className="sr-only">{credit ? "Credit" : "Debit"} </span>
          {credit ? "+" : "−"}
          {formatNaira(t.amount)}
        </p>
        {t.status !== "successful" && <StatusBadge kind="transaction" value={t.status} className="mt-1" />}
      </div>
    </li>
  );
}

export function SubmissionRow({ s, href }: { s: Submission; href: string }) {
  return (
    <li>
      <Link href={href} className="group flex items-center gap-3 py-3.5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-navy-900 text-cream-100">
          <PlatformIcon platform={s.platform} size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold">{s.caption || s.post_url.replace(/^https?:\/\/(www\.)?/, "")}</p>
          <p className="text-xs opacity-60">Submitted {formatDateTime(s.submitted_at)}</p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <p className="tabular text-sm font-extrabold">{formatCount(s.verified_views)} views</p>
          <StatusBadge kind="submission" value={s.status} />
        </div>
        <ArrowRightIcon size={16} className="opacity-40 transition-transform group-hover:translate-x-0.5" />
      </Link>
    </li>
  );
}

/** "Load more" for infinite lists. */
export function LoadMore({ hasNext, loading, onClick }: { hasNext: boolean | undefined; loading: boolean; onClick: () => void }) {
  if (!hasNext) return null;
  return (
    <div className="mt-4 flex justify-center">
      <Button variant="secondary" loading={loading} onClick={onClick}>
        Load more
      </Button>
    </div>
  );
}

/** Two-column definition list used on detail pages. */
export function Facts({ items, className }: { items: [string, ReactNode][]; className?: string }) {
  return (
    // Two tiles per row when they fit, one when the screen is too narrow for full naira amounts.
    <dl className={cn("grid grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-3", className)}>
      {items.map(([k, v]) => (
        <div key={k} className="min-w-0 rounded-[20px] bg-navy-900/[0.06] p-3.5 sm:p-4">
          <dt className="text-xs font-semibold opacity-60">{k}</dt>
          <dd className="tabular mt-1 text-sm font-extrabold sm:text-base">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
