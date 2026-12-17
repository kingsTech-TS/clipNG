"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMarkNotifications, useNotifications } from "@/lib/api/hooks";
import type { Notification } from "@/lib/api/types";
import { formatRelative } from "@/lib/format";
import { IconButton } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/feedback";
import { BellIcon } from "@/components/ui/icons";
import { Modal } from "@/components/ui/modal";

/** Where a notification takes you (implement.md §5.6). */
export function notificationHref(n: Notification): string | null {
  const d = n.data ?? {};
  if (d.withdrawal_id) return `/wallet/withdrawals/${d.withdrawal_id}`;
  if (d.submission_id) return `/creator/submissions/${d.submission_id}`;
  if (d.campaign_id) {
    if (n.type.startsWith("campaign_") || n.type === "new_submission") return `/advertiser/campaigns/${d.campaign_id}`;
    return `/campaigns/${d.campaign_id}`;
  }
  if (n.type.startsWith("withdrawal_") || n.type === "earnings_credited") return "/wallet";
  if (n.type === "password_changed" || n.type === "security_alert") return "/settings";
  return null;
}

export function NotificationList({ items, onOpen }: { items: Notification[]; onOpen: (n: Notification) => void }) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((n) => (
        <li key={n.id}>
          <button
            type="button"
            onClick={() => onOpen(n)}
            className="flex w-full items-start gap-3 rounded-[20px] bg-navy-900/[0.05] p-3 text-left transition-colors hover:bg-navy-900/10"
          >
            <span aria-hidden="true" className={`mt-1.5 size-2 shrink-0 rounded-full ${n.read_at ? "bg-transparent" : "bg-coral-500"}`} />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold">{n.title}</span>
              <span className="block text-sm opacity-75">{n.body}</span>
              <span className="mt-1 block text-xs opacity-55">{formatRelative(n.created_at)}</span>
            </span>
            {!n.read_at && <span className="sr-only">(unread)</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const { data, isLoading } = useNotifications();
  const { markOne, markAll } = useMarkNotifications();
  const router = useRouter();
  const unread = data?.unread_count ?? 0;

  const openNotification = (n: Notification) => {
    if (!n.read_at) markOne.mutate(n.id);
    const href = notificationHref(n);
    setOpen(false);
    if (href) router.push(href);
  };

  return (
    <>
      <span className="relative">
        <IconButton label={unread ? `Notifications, ${unread} unread` : "Notifications"} tone="glass" onClick={() => setOpen(true)}>
          <BellIcon />
        </IconButton>
        {unread > 0 && (
          <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 flex min-w-5 items-center justify-center rounded-full bg-coral-500 px-1 text-[11px] font-extrabold text-navy-900">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </span>
      <Modal open={open} onClose={() => setOpen(false)} title="Notifications">
        {isLoading ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-16 bg-navy-900/10" />
            <Skeleton className="h-16 bg-navy-900/10" />
          </div>
        ) : data?.items.length ? (
          <>
            <NotificationList items={data.items.slice(0, 8)} onOpen={openNotification} />
            <div className="mt-4 flex items-center justify-between">
              <button type="button" className="text-sm font-bold underline-offset-4 hover:underline disabled:opacity-50" disabled={!unread || markAll.isPending} onClick={() => markAll.mutate()}>
                Mark all as read
              </button>
              <Link href="/notifications" onClick={() => setOpen(false)} className="text-sm font-bold underline-offset-4 hover:underline">
                See all
              </Link>
            </div>
          </>
        ) : (
          <p className="py-8 text-center text-sm opacity-70">You&apos;re all caught up.</p>
        )}
      </Modal>
    </>
  );
}
