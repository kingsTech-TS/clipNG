import Link from "next/link";
import { Suspense } from "react";
import { CampaignCard } from "@/components/campaign-card";
import { Bento } from "@/components/home/bento";
import { Faq } from "@/components/home/faq";
import { Hero } from "@/components/home/hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { ButtonLink } from "@/components/ui/button";
import { PlatformStack } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/feedback";
import { getCategories, getFeatured, getLatest, getTrending } from "@/lib/api/public";
import { formatNairaWhole } from "@/lib/money";

export default function HomePage() {
  return (
    <>
      <Hero />
      <Suspense fallback={<StripSkeleton />}>
        <LiveNumbers />
      </Suspense>
      <Suspense fallback={<RailSkeleton />}>
        <FeaturedRail />
      </Suspense>
      <HowItWorks />
      <Bento />
      <Suspense fallback={<RailSkeleton />}>
        <TrendingBoard />
      </Suspense>
      <Suspense fallback={null}>
        <CategoryCloud />
      </Suspense>
      <Faq />
      <FinalCta />
    </>
  );
}

async function LiveNumbers() {
  const categories = await getCategories();
  const active = categories.reduce((n, c) => n + c.active_campaigns, 0);
  const live = categories.filter((c) => c.active_campaigns > 0).length;
  const stats = [
    { value: active, label: "Live campaigns right now" },
    { value: live || categories.length, label: live ? "Categories with live campaigns" : "Categories to choose from" },
    { value: 5, label: "Platforms supported" },
  ];
  return (
    <section aria-label="clipNG in numbers" className="mx-auto max-w-6xl px-6">
      <div className="grid grid-cols-1 gap-3 rounded-[28px] bg-navy-800 p-3 sm:grid-cols-3">
        {stats.map((s, i) => (
          <div key={s.label} className={`rounded-[22px] px-6 py-5 ${i === 0 ?"bg-coral-500 text-navy-900" : "bg-white/[0.04]"}`}>
            <p className="text-5xl font-extrabold tracking-tight tabular">{s.value}</p>
            <p className="mt-1 text-sm font-semibold opacity-75">{s.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

async function FeaturedRail() {
  let campaigns = await getFeatured(8);
  let heading = "Featured campaigns";
  if (!campaigns.length) {
    campaigns = (await getLatest(8)).items;
    heading = "Fresh campaigns";
  }
  if (!campaigns.length) return null;
  return (
    <section className="mx-auto max-w-6xl px-6 pt-20" aria-labelledby="featured-title">
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2 id="featured-title" className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          {heading}
        </h2>
        <Link href="/explore" className="shrink-0 text-sm font-bold text-coral-500 hover:underline">
          See all →
        </Link>
      </div>
      <div className="scrollbar-none -mx-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-6 pb-4">
        {campaigns.map((c, i) => (
          <div key={c.id} className="w-[290px] shrink-0 snap-start">
            <CampaignCard campaign={c} index={i} />
          </div>
        ))}
      </div>
    </section>
  );
}

async function TrendingBoard() {
  const trending = await getTrending(5);
  if (!trending.length) return null;
  return (
    <section className="mx-auto max-w-6xl px-6 py-10" aria-labelledby="trending-title">
      <div className="rounded-[28px] bg-cream-100 p-6 text-navy-900 sm:p-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 id="trending-title" className="text-3xl font-extrabold tracking-tight">
            Trending this week
          </h2>
          <span className="rounded-full bg-navy-900 px-4 py-2 text-xs font-bold text-cream-100">Updated every 10 min</span>
        </div>
        <ol className="flex flex-col gap-2">
          {trending.map((c, i) => (
            <li key={c.id}>
              <Link href={`/campaigns/${c.id}`} className="flex items-center gap-4 rounded-full bg-navy-900/[0.05] p-2 pr-5 transition-colors hover:bg-navy-900/10">
                <span className={`flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${i === 0 ?"bg-coral-500" : "bg-navy-900 text-cream-100"}`}>
                  #{i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{c.title}</span>
                  <span className="block text-xs opacity-60">{c.category}</span>
                </span>
                <PlatformStack platforms={c.target_platforms} size={14} className="hidden sm:inline-flex" />
                <span className="shrink-0 text-right">
                  <span className="block font-extrabold tabular">{formatNairaWhole(c.payout_per_1000_views)}</span>
                  <span className="block text-xs opacity-60">per 1k views</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

async function CategoryCloud() {
  const categories = await getCategories();
  if (!categories.length) return null;
  return (
    <section className="mx-auto max-w-6xl px-6 py-10" aria-labelledby="categories-title">
      <h2 id="categories-title" className="mb-5 text-2xl font-extrabold">
        Find your niche
      </h2>
      <div className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <Link
            key={c.name}
            href={`/explore?category=${encodeURIComponent(c.name)}`}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-white/[0.07] px-5 text-sm font-semibold transition-colors hover:bg-coral-500 hover:text-navy-900"
          >
            {c.name}
            <span className="tabular text-xs opacity-60">{c.active_campaigns}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="mx-auto max-w-6xl px-6 pt-10">
      <div className="relative overflow-hidden rounded-[36px] bg-coral-500 px-8 py-14 text-center text-navy-900 sm:px-16">
        <div aria-hidden="true" className="absolute -left-16 -top-16 size-64 rounded-full bg-coral-300/60 blur-2xl" />
        <div aria-hidden="true" className="absolute -bottom-20 -right-10 size-72 rounded-full bg-navy-900/20 blur-2xl" />
        <h2 className="relative text-4xl font-extrabold tracking-tight sm:text-5xl">Your next post could pay rent.</h2>
        <p className="relative mx-auto mt-3 max-w-lg font-medium opacity-80">Join clipNG free. Brands, launch your first campaign in minutes.</p>
        <div className="relative mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/signup?role=creator" size="lg" variant="dark">
            Start earning
          </ButtonLink>
          <ButtonLink href="/signup?role=advertiser" size="lg" variant="secondary">
            Launch a campaign
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}

function StripSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-6">
      <Skeleton className="h-32" />
    </div>
  );
}

function RailSkeleton() {
  return (
    <div className="mx-auto flex max-w-6xl gap-4 overflow-hidden px-6 pt-20">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-80 w-[290px] shrink-0" />
      ))}
    </div>
  );
}
