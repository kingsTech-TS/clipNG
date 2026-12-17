"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CampaignCard } from "@/components/campaign-card";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/badge";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Input } from "@/components/ui/form";
import { SearchIcon } from "@/components/ui/icons";
import { Tabs } from "@/components/ui/tabs";
import { api } from "@/lib/api/client";
import type { CampaignCard as Card, Page } from "@/lib/api/types";
import { CAMPAIGN_SORTS, CATEGORIES, PLATFORM_LABEL, PLATFORMS, type CampaignSort } from "@/lib/constants";

const PAGE = 12;

/** Explore (implement.md §5.1): filters live in the URL so results are shareable. */
export function ExploreClient() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const category = params.get("category") ?? "";
  const platform = params.get("platform") ?? "";
  const sort = (params.get("sort") as CampaignSort) || "newest";
  const q = params.get("q") ?? "";
  const [search, setSearch] = useState(q);

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  // Debounce typing into the URL (search needs at least 2 characters).
  useEffect(() => {
    const t = setTimeout(() => {
      const term = search.trim();
      if (term === q || (term.length === 1 && !q)) return;
      setParam("q", term.length >= 2 ? term : "");
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const query = useInfiniteQuery({
    queryKey: ["explore", { category, platform, sort, q }],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      api<Page<Card>>(q ? "/campaigns/search" : "/campaigns", {
        anonymous: true,
        signal,
        query: { q: q || undefined, category: category || undefined, platform: platform || undefined, sort: q ? undefined : sort, page: pageParam, limit: PAGE },
      }),
    getNextPageParam: (last) => (last.pagination.page < last.pagination.total_pages ? last.pagination.page + 1 : undefined),
  });

  const items = query.data?.pages.flatMap((p) => p.items) ?? [];
  const total = query.data?.pages[0]?.pagination.total ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="relative max-w-xl">
        <SearchIcon className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-navy-500" size={18} />
        <Input aria-label="Search campaigns" placeholder="Search campaigns, brands, products…" className="pl-11" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="flex flex-col gap-3">
        <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Category">
          <Chip active={!category} onClick={() => setParam("category", "")}>
            All
          </Chip>
          {CATEGORIES.map((c) => (
            <Chip key={c} active={category === c} onClick={() => setParam("category", category === c ? "" : c)}>
              {c}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="scrollbar-none flex gap-2 overflow-x-auto" role="group" aria-label="Platform">
            {PLATFORMS.map((p) => (
              <Chip key={p} active={platform === p} onClick={() => setParam("platform", platform === p ? "" : p)}>
                {PLATFORM_LABEL[p]}
              </Chip>
            ))}
          </div>
          {!q && <Tabs value={sort} onChange={(v) => setParam("sort", v === "newest" ? "" : v)} items={CAMPAIGN_SORTS} size="sm" />}
        </div>
      </div>

      <p className="text-sm text-cream-100/60" aria-live="polite">
        {query.isLoading ? "Loading campaigns…" : `${total} campaign${total === 1 ? "" : "s"}${q ? ` matching “${q}”` : ""}`}
      </p>

      {query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : query.isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-80" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          className="bg-navy-800"
          title="No campaigns match"
          body="Try another category or platform, or clear your search."
          action={
            <Button variant="secondary" onClick={() => router.replace(pathname)}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((c, i) => (
              <CampaignCard key={c.id} campaign={c} index={i} />
            ))}
          </div>
          {query.hasNextPage && (
            <div className="flex justify-center">
              <Button variant="secondary" loading={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>
                Load more
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
