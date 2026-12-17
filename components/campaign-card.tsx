import Image from "next/image";
import Link from "next/link";
import type { CampaignCard as Card } from "@/lib/api/types";
import { formatCount, formatDate } from "@/lib/format";
import { formatNairaCompact, formatNairaWhole } from "@/lib/money";
import { cn } from "@/lib/format";
import { PlatformStack } from "./ui/badge";
import { ArrowUpRightIcon } from "./ui/icons";
import { TiltCard } from "./motion/tilt-card";

const FILLS = ["bg-cream-100", "bg-coral-100", "bg-cream-200"];

/** Campaign tile used on the homepage and Explore: payout per 1,000 views is the hero number. */
export function CampaignCard({ campaign, index = 0 }: { campaign: Card; index?: number }) {
  const fill = FILLS[index % FILLS.length];
  const spent = campaign.budget > 0 ? 1 - campaign.remaining_budget / campaign.budget : 0;
  return (
    <TiltCard className="h-full rounded-[28px]">
      <Link
        href={`/campaigns/${campaign.id}`}
        className={cn("group flex h-full flex-col overflow-hidden rounded-[28px] text-navy-900", fill)}
      >
        <div className="relative h-36 overflow-hidden bg-navy-800">
          {campaign.cover_image ? (
            <Image src={campaign.cover_image} alt="" fill sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
          ) : (
            <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,#ff6b5b_0,transparent_45%),radial-gradient(circle_at_85%_70%,#2a3d68_0,transparent_55%)]" />
          )}
          <span className="absolute left-3 top-3 rounded-full bg-navy-900/80 px-3 py-1 text-xs font-bold text-cream-100 backdrop-blur">
            {campaign.category}
          </span>
          <span className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full bg-cream-100 text-navy-900 transition-transform duration-200 group-hover:rotate-45">
            <ArrowUpRightIcon size={18} />
          </span>
        </div>
        <div className="flex flex-1 flex-col gap-4 p-5">
          <h3 className="line-clamp-2 text-lg font-extrabold leading-snug">{campaign.title}</h3>
          <div className="mt-auto flex items-end justify-between gap-3">
            <div>
              <p className="text-3xl font-extrabold leading-none tracking-tight tabular">{formatNairaWhole(campaign.payout_per_1000_views)}</p>
              <p className="mt-1 text-xs font-semibold opacity-60">per 1,000 views</p>
            </div>
            <PlatformStack platforms={campaign.target_platforms} size={14} />
          </div>
          <div>
            <div className="h-2 overflow-hidden rounded-full bg-navy-900/10" role="img" aria-label={`${Math.round(spent * 100)}% of budget used`}>
              <div className="h-full rounded-full bg-navy-900" style={{ width: `${Math.max(4, Math.min(100, spent * 100))}%` }} />
            </div>
            <div className="mt-2 flex justify-between text-xs font-semibold opacity-70">
              <span>{formatNairaCompact(campaign.remaining_budget)} left</span>
              <span>
                {campaign.creators_count ? `${formatCount(campaign.creators_count)} creators · ` : ""}ends {formatDate(campaign.end_date)}
              </span>
            </div>
          </div>
        </div>
      </Link>
    </TiltCard>
  );
}
