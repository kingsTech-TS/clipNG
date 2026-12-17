export const CATEGORIES = [
  "Technology",
  "Fashion",
  "Beauty",
  "Food",
  "Finance",
  "Entertainment",
  "Music",
  "Gaming",
  "Sports",
  "Education",
  "Health",
  "Travel",
  "Lifestyle",
  "Other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const PLATFORMS = ["tiktok", "instagram", "youtube", "facebook", "x"] as const;
export type Platform = (typeof PLATFORMS)[number];

export const PLATFORM_LABEL: Record<Platform, string> = {
  tiktok: "TikTok",
  instagram: "Instagram",
  youtube: "YouTube",
  facebook: "Facebook",
  x: "X",
};

const PLATFORM_HOSTS: [Platform, RegExp][] = [
  ["tiktok", /(^|\.)tiktok\.com$/],
  ["instagram", /(^|\.)instagram\.com$/],
  ["youtube", /(^|\.)(youtube\.com|youtu\.be)$/],
  ["facebook", /(^|\.)(facebook\.com|fb\.watch)$/],
  ["x", /(^|\.)(x\.com|twitter\.com)$/],
];

/** Best-effort platform detection for the submit form; the API does the real validation. */
export function detectPlatform(url: string): Platform | null {
  try {
    const host = new URL(url.trim()).hostname.toLowerCase();
    return PLATFORM_HOSTS.find(([, re]) => re.test(host))?.[0] ?? null;
  } catch {
    return null;
  }
}

export const CAMPAIGN_SORTS = [
  { value: "newest", label: "Newest" },
  { value: "payout", label: "Top payout" },
  { value: "budget", label: "Biggest budget" },
  { value: "ending_soon", label: "Ending soon" },
  { value: "trending", label: "Trending" },
] as const;
export type CampaignSort = (typeof CAMPAIGN_SORTS)[number]["value"];

export const RANGE_PRESETS = [
  { value: "24h", label: "24h" },
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
] as const;
export type RangePreset = (typeof RANGE_PRESETS)[number]["value"];

export const UPLOAD_PURPOSES = [
  "avatar",
  "advertiser_logo",
  "campaign_image",
  "campaign_video",
  "campaign_asset",
  "verification_document",
  "submission_evidence",
] as const;
export type UploadPurpose = (typeof UPLOAD_PURPOSES)[number];
