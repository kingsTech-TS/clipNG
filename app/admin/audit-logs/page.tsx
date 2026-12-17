"use client";

import { useDeferredValue, useState } from "react";
import { PageHeader } from "@/components/app/app-shell";
import { ListCard } from "@/components/app/rows";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Input } from "@/components/ui/form";
import { useAdminList } from "@/lib/api/hooks";
import { formatDateTime } from "@/lib/format";
import { humanize } from "@/lib/status";

const s = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));

export default function AuditLogPage() {
  const [action, setAction] = useState("");
  const q = useDeferredValue(action.trim());
  const { data, error, isPending, refetch } = useAdminList("audit-logs", { action: q || undefined });

  return (
    <>
      <PageHeader title="Audit log" subtitle="Every sensitive action, who did it and why." />
      <Input aria-label="Filter by action" placeholder="Filter by action, e.g. withdrawal.review" value={action} onChange={(e) => setAction(e.target.value)} className="mb-5 max-w-sm" />
      {isPending ? (
        <Skeleton className="h-80 rounded-[28px]" />
      ) : error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : data.items.length === 0 ? (
        <EmptyState className="bg-navy-800" title="No entries" />
      ) : (
        <ListCard>
          {data.items.map((e) => (
            <li key={e.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-3 text-sm">
              <span className="font-extrabold">{humanize(s(e.action))}</span>
              <span className="opacity-60">
                {s(e.target_type)} {s(e.target_id) && `…${s(e.target_id).slice(-6)}`}
              </span>
              <span className="ml-auto text-xs opacity-60">{formatDateTime(s(e.created_at) || null)}</span>
              <p className="w-full text-xs opacity-70">
                by {s(e.actor_role) || "user"} …{s(e.actor_id).slice(-6)}
                {s(e.reason) && <> · “{s(e.reason)}”</>}
              </p>
            </li>
          ))}
        </ListCard>
      )}
    </>
  );
}
