"use client";

import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { PageHeader } from "@/components/app/app-shell";
import { StatusBadge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/brand";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Input } from "@/components/ui/form";
import { ArrowRightIcon } from "@/components/ui/icons";
import { Tabs } from "@/components/ui/tabs";
import { useAdminList } from "@/lib/api/hooks";
import type { User } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { humanize } from "@/lib/status";

const ROLES = [
  { value: "all", label: "Everyone" },
  { value: "creator", label: "Creators" },
  { value: "advertiser", label: "Brands" },
  { value: "admin", label: "Admins" },
] as const;
type RoleTab = (typeof ROLES)[number]["value"];

export default function AdminUsers() {
  const [role, setRole] = useState<RoleTab>("all");
  const [search, setSearch] = useState("");
  const q = useDeferredValue(search.trim());
  const { data, error, isPending, refetch } = useAdminList("users", {
    role: role === "all" ? undefined : role,
    search: q.length >= 2 ? q : undefined,
  });
  const items = (data?.items ?? []) as unknown as User[];

  return (
    <>
      <PageHeader title="Users" />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Tabs value={role} onChange={setRole} items={ROLES} />
        <Input aria-label="Search users" placeholder="Search name, email or username" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
      </div>
      {isPending ? (
        <Skeleton className="h-80 rounded-[28px]" />
      ) : error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : items.length === 0 ? (
        <EmptyState className="bg-navy-800" title="No users match" />
      ) : (
        <ul className="divide-y divide-navy-900/[0.08] rounded-[28px] bg-cream-100 px-5 text-navy-900">
          {items.map((u) => (
            <li key={u.id}>
              <Link href={`/admin/users/${u.id}`} className="group flex items-center gap-3 py-3.5">
                <Avatar name={u.full_name} src={u.avatar} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{u.full_name}</p>
                  <p className="truncate text-xs opacity-60">
                    {u.email} · @{u.username} · joined {formatDate(u.created_at)}
                  </p>
                </div>
                <span className="hidden rounded-full bg-navy-900/[0.07] px-2.5 py-1 text-xs font-bold sm:inline">{humanize(u.role)}</span>
                <StatusBadge kind="user" value={u.status} />
                <ArrowRightIcon size={16} className="opacity-40 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
