import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/feedback";
import { ExploreClient } from "./explore-client";

export const metadata: Metadata = {
  title: "Explore campaigns",
  description: "Browse live brand campaigns and see what each pays per 1,000 verified views.",
};

export default function ExplorePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-28 sm:px-6">
      <p className="text-sm font-bold uppercase tracking-widest text-coral-500">Explore</p>
      <h1 className="mb-8 mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">Find a campaign worth posting about</h1>
      {/* useSearchParams lives inside this boundary so the rest of the page prerenders. */}
      <Suspense fallback={<Skeleton className="h-96" />}>
        <ExploreClient />
      </Suspense>
    </div>
  );
}
