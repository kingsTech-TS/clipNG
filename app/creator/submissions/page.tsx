"use client";

import { useState } from "react";
import { PageHeader } from "@/components/app/app-shell";
import { ListCard, SubmissionRow } from "@/components/app/rows";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { PlusIcon } from "@/components/ui/icons";
import { Tabs } from "@/components/ui/tabs";
import { useMySubmissions } from "@/lib/api/hooks";

const TABS = [
  { value: "all", label: "All" },
  { value: "pending_review", label: "In review" },
  { value: "under_verification", label: "Verifying" },
  { value: "approved", label: "Approved" },
  { value: "paid", label: "Paid" },
  { value: "rejected", label: "Rejected" },
  { value: "flagged", label: "Flagged" },
] as const;
type Tab = (typeof TABS)[number]["value"];

export default function SubmissionsPage() {
  const [tab, setTab] = useState<Tab>("all");
  const { data, error, isPending, refetch } = useMySubmissions(tab === "all" ? undefined : tab);

  return (
    <>
      <PageHeader title="Submissions" subtitle="Every post you've submitted and how many views we've verified." action={<ButtonLink href="/creator/submit" icon={<PlusIcon size={16} />}>Submit a post</ButtonLink>} />
      <Tabs value={tab} onChange={setTab} items={TABS} className="mb-5" />
      {isPending ? (
        <Skeleton className="h-80 rounded-[28px]" />
      ) : error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : data.items.length === 0 ? (
        <EmptyState className="bg-navy-800" title="No submissions here" body={tab === "all" ? "Submit your first post to start earning." : undefined} />
      ) : (
        <ListCard>
          {data.items.map((s) => (
            <SubmissionRow key={s.id} s={s} href={`/creator/submissions/${s.id}`} />
          ))}
        </ListCard>
      )}
    </>
  );
}
