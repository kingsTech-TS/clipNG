import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PlatformStack, StatusBadge } from "@/components/ui/badge";
import { ProgressRing } from "@/components/ui/brand";
import { Skeleton } from "@/components/ui/feedback";
import { getCampaign } from "@/lib/api/public";
import { formatCount, formatDate, formatInt } from "@/lib/format";
import { formatNaira, formatNairaCompact, formatNairaWhole } from "@/lib/money";
import { PLATFORM_LABEL, type Platform } from "@/lib/constants";
import { CampaignActions } from "./campaign-actions";

export default function CampaignPage({ params }: PageProps<"/campaigns/[id]">) {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-28 sm:px-6">
      <Suspense fallback={<DetailSkeleton />}>
        <CampaignDetail params={params} />
      </Suspense>
    </div>
  );
}

export async function generateMetadata({ params }: PageProps<"/campaigns/[id]">) {
  const { id } = await params;
  const campaign = await getCampaign(id);
  return campaign ? { title: campaign.title, description: campaign.description.slice(0, 160) } : { title: "Campaign not found" };
}

async function CampaignDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await getCampaign(id);
  if (!c) notFound();
  const spent = c.budget > 0 ? Math.min(1, Math.max(0, 1 - c.remaining_budget / c.budget)) : 0;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex flex-col gap-6">
        <div className="relative h-56 overflow-hidden rounded-[28px] bg-navy-800 sm:h-72">
          {c.cover_image ? (
            <Image src={c.cover_image} alt="" fill priority sizes="(min-width: 1024px) 66vw, 100vw" className="object-cover" />
          ) : (
            <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_25%_30%,#ff6b5b_0,transparent_45%),radial-gradient(circle_at_80%_70%,#2a3d68_0,transparent_55%)]" />
          )}
          <div className="absolute left-4 top-4 flex gap-2">
            <span className="rounded-full bg-navy-900/80 px-3 py-1 text-xs font-bold backdrop-blur">{c.category}</span>
            <StatusBadge kind="campaign" value={c.status} />
          </div>
        </div>
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">{c.title}</h1>
          <p className="mt-4 whitespace-pre-line text-cream-100/80">{c.description}</p>
        </div>

        {c.campaign_rules.length > 0 && (
          <section className="rounded-[28px] bg-cream-100 p-6 text-navy-900">
            <h2 className="text-xl font-extrabold">Campaign rules</h2>
            <ol className="mt-4 flex flex-col gap-3">
              {c.campaign_rules.map((rule, i) => (
                <li key={i} className="flex gap-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xs font-extrabold text-cream-100">{i + 1}</span>
                  <span className="pt-0.5 text-sm">{rule}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {c.campaign_assets.length > 0 && (
          <section className="rounded-[28px] bg-navy-800 p-6">
            <h2 className="text-xl font-extrabold">Brand assets</h2>
            <ul className="mt-3 flex flex-col gap-2 text-sm">
              {c.campaign_assets.map((a, i) => {
                const url = a.secure_url ?? a.url;
                return url ? (
                  <li key={i}>
                    <a href={url} target="_blank" rel="noopener noreferrer" className="font-semibold text-coral-300 underline-offset-4 hover:underline">
                      Asset {i + 1} {a.format ? `(${a.format})` : ""}
                    </a>
                  </li>
                ) : null;
              })}
            </ul>
          </section>
        )}
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-[28px] bg-coral-500 p-6 text-navy-900">
          <p className="text-sm font-bold opacity-75">Payout</p>
          <p className="mt-1 text-4xl font-extrabold sm:text-5xl tracking-tight tabular">{formatNairaWhole(c.payout_per_1000_views)}</p>
          <p className="text-sm font-semibold opacity-75">per 1,000 verified views</p>
          <div className="mt-6">
            <CampaignActions campaignId={c.id} advertiserId={c.advertiser_id} status={c.status} />
          </div>
        </div>

        <div className="flex items-center gap-5 rounded-[28px] bg-cream-100 p-6 text-navy-900">
          <div className="relative">
            <ProgressRing value={spent} label={`${Math.round(spent * 100)}% of budget used`} />
            <span className="absolute inset-0 flex items-center justify-center text-lg font-extrabold">{Math.round(spent * 100)}%</span>
          </div>
          <div>
            <p className="text-2xl font-extrabold tabular">{formatNairaCompact(c.remaining_budget)}</p>
            <p className="text-sm opacity-70">left of {formatNairaCompact(c.budget)}</p>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-3">
          <Fact label="Platforms" value={<PlatformStack platforms={c.target_platforms} />} sub={c.target_platforms.map((p) => PLATFORM_LABEL[p as Platform] ?? p).join(", ")} />
          <Fact label="Min. views" value={formatInt(c.minimum_views)} sub="per post before it pays" />
          <Fact label="Ends" value={formatDate(c.end_date)} sub={`Started ${formatDate(c.start_date)}`} />
          <Fact label="Creators" value={formatCount(c.stats?.creators_count ?? c.creators_count)} sub={`${formatCount(c.stats?.total_verified_views ?? 0)} views so far`} />
          {c.maximum_views_per_creator ? (
            <Fact label="Cap per creator" value={formatCount(c.maximum_views_per_creator)} sub={`up to ${formatNaira(Math.floor((c.maximum_views_per_creator / 1000) * c.payout_per_1000_views))}`} />
          ) : null}
          {c.applications_require_approval && <Fact label="Joining" value="Approval" sub="The brand reviews each creator" />}
        </dl>
      </aside>
    </div>
  );
}

function Fact({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="rounded-[22px] bg-navy-800 p-4">
      <dt className="text-xs font-semibold text-cream-100/60">{label}</dt>
      <dd className="mt-1 text-lg font-extrabold">{value}</dd>
      {sub && <dd className="mt-0.5 text-xs text-cream-100/60">{sub}</dd>}
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex flex-col gap-4">
        <Skeleton className="h-72" />
        <Skeleton className="h-12 w-3/4 rounded-full" />
        <Skeleton className="h-32" />
      </div>
      <Skeleton className="h-96" />
    </div>
  );
}
