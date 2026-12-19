import Image from "next/image";
import type { ReactNode } from "react";
import Link from "next/link";
import type { CampaignCard as Card } from "@/lib/api/types";
import { formatCount, formatDate } from "@/lib/format";
import { formatNairaCompact, formatNairaWhole } from "@/lib/money";
import { cn } from "@/lib/format";
import { PlatformStack } from "./ui/badge";
import { ArrowUpRightIcon } from "./ui/icons";
import { TiltCard } from "./motion/tilt-card";

const FILLS = ["bg-coral-100", "bg-cream-200", "bg-navy-300/40"];

/**
 * Campaign tile used on the homepage and Explore: a framed cover image with a stepped content panel
 * rising into it, a platform chip on the step, then title, category, details and the payout per 1,000 views.
 */
export function CampaignCard({
  campaign,
  index = 0,
  href = `/campaigns/${campaign.id}`,
  badge,
  details,
  cta = "View",
}: {
  campaign: Card;
  index?: number;
  href?: string;
  /** Shown over the top-left of the cover, e.g. a status badge. */
  badge?: ReactNode;
  /** Replaces the default budget / creators / end date line. */
  details?: ReactNode;
  cta?: string;
}) {
  const fill = FILLS[index % FILLS.length];
  return (
    <TiltCard className="h-full rounded-[32px]">
      <Link
        href={href}
        className="group flex h-full flex-col rounded-[32px] bg-cream-50 p-2.5 text-navy-900 shadow-[0_10px_30px_-12px_rgb(12_21_40/0.45)]"
      >
        <div className={cn("relative h-48 overflow-hidden rounded-[24px] rounded-br-none", fill)}>
          {campaign.cover_image ? (
            <Image src={campaign.cover_image} alt="" fill sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
          ) : (
            <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_25%_25%,#ffa89e_0,transparent_50%),radial-gradient(circle_at_80%_60%,#8e9ab5_0,transparent_55%)]" />
          )}
          {badge && <div className="absolute left-3 top-3">{badge}</div>}
          <span className="absolute right-3 top-3 flex size-11 items-center justify-center rounded-full bg-cream-50 text-coral-700 shadow-md transition-transform duration-200 group-hover:rotate-45">
            <ArrowUpRightIcon size={20} />
          </span>

          {/* Stepped edge: the content panel rises into the image on the right. */}
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 flex h-9">
            <div className="w-[44%]" />
            <svg viewBox="0 0 44 36" preserveAspectRatio="none" className="h-full w-11 shrink-0 text-cream-50">
              <path d="M0 36 C 22 36, 20 0, 44 0 L 44 36 Z" fill="currentColor" />
            </svg>
            <div className="flex-1 bg-cream-50" />
          </div>
          {campaign.target_platforms.length > 0 && (
            <span className="absolute bottom-2 left-3 inline-flex items-center rounded-full bg-cream-50 px-1.5 py-1 shadow-sm">
              <PlatformStack platforms={campaign.target_platforms.slice(0, 3)} size={13} />
              {campaign.target_platforms.length > 3 && <span className="px-1 text-xs font-bold">+{campaign.target_platforms.length - 3}</span>}
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col px-3 pb-2 pt-3">
          <h3 className="line-clamp-2 text-xl font-extrabold leading-snug text-coral-700">{campaign.title}</h3>
          <p className="mt-0.5 text-base font-semibold text-navy-500">{campaign.category}</p>
          <p className="mt-3 text-sm leading-relaxed text-navy-500">
            {details ?? (
              <>
                {formatNairaCompact(campaign.remaining_budget)} budget left
                {campaign.creators_count ? ` · ${formatCount(campaign.creators_count)} creators` : ""} · ends {formatDate(campaign.end_date)}
              </>
            )}
          </p>
          <div className="mt-auto flex items-center justify-between gap-3 pt-5">
            <p className="leading-none">
              <span className="text-2xl font-extrabold tracking-tight tabular">{formatNairaWhole(campaign.payout_per_1000_views)}</span>
              <span className="mt-1 block text-xs font-semibold text-navy-500">per 1,000 views</span>
            </p>
            <span className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-coral-500 px-5 text-sm font-bold text-navy-900 transition-colors duration-150 group-hover:bg-coral-300">
              {cta}
              <ArrowUpRightIcon size={16} />
            </span>
          </div>
        </div>
      </Link>
    </TiltCard>
  );
}
