"use client";

import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/app/app-shell";
import { NotificationList, notificationHref } from "@/components/app/notification-bell";
import { LoadMore } from "@/components/app/rows";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { keys, useCursorList, useMarkNotifications } from "@/lib/api/hooks";
import type { Notification } from "@/lib/api/types";

export default function NotificationsPage() {
  const list = useCursorList<Notification>([...keys.notifications, "all"], "/notifications");
  const { markOne, markAll } = useMarkNotifications();
  const router = useRouter();
  const items = list.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <>
      <PageHeader
        title="Notifications"
        action={
          <Button
            variant="secondary"
            loading={markAll.isPending}
            disabled={!items.some((n) => !n.read_at)}
            onClick={() => markAll.mutate(undefined, { onSuccess: () => list.refetch() })}
          >
            Mark all read
          </Button>
        }
      />
      {list.isPending ? (
        <Skeleton className="h-80 rounded-[28px]" />
      ) : list.error ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState className="bg-navy-800" title="You're all caught up" body="We'll let you know about approvals, payouts and campaign updates here." />
      ) : (
        <Card className="max-w-2xl">
          <NotificationList
            items={items}
            onOpen={(n) => {
              if (!n.read_at) markOne.mutate(n.id, { onSuccess: () => list.refetch() });
              const href = notificationHref(n);
              if (href) router.push(href);
            }}
          />
          <LoadMore hasNext={list.hasNextPage} loading={list.isFetchingNextPage} onClick={() => list.fetchNextPage()} />
        </Card>
      )}
    </>
  );
}
