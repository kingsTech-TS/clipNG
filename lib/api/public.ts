import { cacheLife, cacheTag } from "next/cache";
import type { Campaign, CampaignCard, Category, Page } from "./types";

/**
 * Server-side reads of public campaign data for the homepage and Explore (implement.md §3.2, §5.1).
 * Cached with "use cache" + cacheLife('minutes'), matching the backend's own trending recompute.
 * A failure returns an empty result so marketing pages still render when the API is down.
 */

const BASE = (process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1").replace(/\/$/, "");

async function get<T>(path: string, fallback: T): Promise<T> {
  try {
    const res = await fetch(`${BASE}${path}`, { headers: { Accept: "application/json" } });
    if (!res.ok) return fallback;
    const json = await res.json();
    return json?.success ? (json.data as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function getFeatured(limit = 8): Promise<CampaignCard[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("campaigns");
  return get<CampaignCard[]>(`/campaigns/featured?limit=${limit}`, []);
}

export async function getTrending(limit = 6): Promise<CampaignCard[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("campaigns");
  return get<CampaignCard[]>(`/campaigns/trending?limit=${limit}`, []);
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("campaigns");
  return get<Category[]>("/campaigns/categories", []);
}

const EMPTY_PAGE: Page<CampaignCard> = { items: [], pagination: { page: 1, limit: 0, total: 0, total_pages: 0, next_cursor: null } };

export async function getLatest(limit = 8): Promise<Page<CampaignCard>> {
  "use cache";
  cacheLife("minutes");
  cacheTag("campaigns");
  return get<Page<CampaignCard>>(`/campaigns?limit=${limit}&sort=newest`, EMPTY_PAGE);
}

/** Public campaign detail (anonymous view). Logged-in creators re-fetch client-side for their application state. */
export async function getCampaign(id: string): Promise<Campaign | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("campaigns", `campaign:${id}`);
  if (!/^[a-f0-9]{24}$/i.test(id)) return null;
  return get<Campaign | null>(`/campaigns/${id}`, null);
}
