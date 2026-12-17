"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { PageHeader } from "@/components/app/app-shell";
import { PlatformStack, StatusBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Tabs } from "@/components/ui/tabs";
import { useCreatorCampaigns } from "@/lib/api/hooks";
import { formatDate } from "@/lib/format";
import { formatNairaWhole } from "@/lib/money";

const TABS = [
  { value: "approved", label: "Joined" },
  { value: "pending", label: "Pending" },
  { value: "rejected", label: "Not approved" },
  { value: "withdrawn", label: "Left" },
] as const;
type Tab = (typeof TABS)[number]["value"];

export default function CreatorCampaigns() {
  const [tab, setTab] = useState<Tab>("approved");
  const { data, error, isPending, refetch } = useCreatorCampaigns(tab);

  return (
    <>
      <PageHeader title="My campaigns" subtitle="Campaigns you've joined or asked to join." action={<ButtonLink href="/explore">Find more</ButtonLink>} />
      <Tabs value={tab} onChange={setTab} items={TABS} className="mb-5" />
      {isPending ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-36 rounded-[28px]" />
          ))}
        </div>
      ) : error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : data.items.length === 0 ? (
        <EmptyState
          className="bg-navy-800"
          title={tab === "approved" ? "You haven't joined a campaign yet" : "Nothing here"}
          body={tab === "approved" ? "Browse open campaigns and join the ones that fit your audience." : undefined}
          action={tab === "approved" ? <ButtonLink href="/explore">Explore campaigns</ButtonLink> : undefined}
        />
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {data.items.map((a) => {
            const c = a.campaign;
            return (
              <li key={a.id} className="flex flex-col gap-4 rounded-[28px] bg-cream-100 p-5 text-navy-900">
                <div className="flex items-start gap-3">
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-[18px] bg-coral-300">
                    {c?.cover_image && <Image src={c.cover_image} alt="" fill sizes="56px" className="object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link href={c ? `/campaigns/${c.id}` : "#"} className="line-clamp-2 font-extrabold hover:underline">
                      {c?.title ?? "Campaign removed"}
                    </Link>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <StatusBadge kind="application" value={a.status} />
                      {c && <StatusBadge kind="campaign" value={c.status} />}
                    </div>
                  </div>
                  {c && <PlatformStack platforms={c.target_platforms} />}
                </div>
                {c && (
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="text-2xl font-extrabold tracking-tight">{formatNairaWhole(c.payout_per_1000_views)}</p>
                      <p className="text-xs opacity-60">per 1,000 views · ends {formatDate(c.end_date)}</p>
                    </div>
                    {a.status === "approved" && c.status === "active" && (
                      <ButtonLink href={`/creator/submit?campaign=${c.id}`} variant="dark" size="sm">
                        Submit a post
                      </ButtonLink>
                    )}
                  </div>
                )}
                {a.rejection_reason && <p className="rounded-[16px] bg-navy-900/[0.06] p-3 text-sm">{a.rejection_reason}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
