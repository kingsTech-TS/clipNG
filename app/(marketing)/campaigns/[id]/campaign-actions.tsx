"use client";

import Link from "next/link";
import { useState } from "react";
import { celebrate } from "@/components/motion/confetti";
import { HoldButton } from "@/components/motion/hold-button";
import { Button, ButtonLink } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { useApply, useCampaign } from "@/lib/api/hooks";
import { errorMessage } from "@/lib/api/errors";
import { useAuth } from "@/lib/auth/auth-provider";

/** Viewer-specific call to action on a campaign (implement.md §5.1). */
export function CampaignActions({ campaignId, advertiserId, status }: { campaignId: string; advertiserId: string; status: string }) {
  const { status: authStatus, user } = useAuth();
  const isCreator = user?.role === "creator";
  const campaign = useCampaign(isCreator ? campaignId : "");
  const { join, leave } = useApply(campaignId);
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);

  if (authStatus === "loading") return <div className="h-14" aria-hidden="true" />;

  if (!user) {
    return (
      <div className="flex flex-col gap-2">
        <ButtonLink href={`/signup?role=creator&next=/campaigns/${campaignId}`} size="lg" className="w-full">
          Sign up to join
        </ButtonLink>
        <p className="text-center text-xs opacity-60">
          Already on clipNG?{" "}
          <Link href={`/login?next=/campaigns/${campaignId}`} className="font-bold underline">
            Log in
          </Link>
        </p>
      </div>
    );
  }

  if (user.role === "advertiser") {
    return user.id === advertiserId ? (
      <ButtonLink href={`/advertiser/campaigns/${campaignId}`} size="lg" className="w-full">
        Manage campaign
      </ButtonLink>
    ) : (
      <p className="text-sm opacity-70">You&apos;re viewing as a brand. Creators join from their accounts.</p>
    );
  }

  if (!isCreator) {
    return (
      <ButtonLink href={`/admin/campaigns?focus=${campaignId}`} size="lg" variant="secondary" className="w-full">
        Open in admin
      </ButtonLink>
    );
  }

  const application = campaign.data?.my_application;
  const joined = application && application.status !== "withdrawn" && application.status !== "rejected";

  if (joined) {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold">Your status</span>
          <StatusBadge kind="application" value={application.status} />
        </div>
        {application.status === "approved" && (
          <ButtonLink href={`/creator/submit?campaign=${campaignId}`} size="lg" className="w-full">
            Submit a post
          </ButtonLink>
        )}
        <HoldButton
          onConfirm={() =>
            leave.mutate(undefined, {
              onSuccess: () => toast.success("You left this campaign"),
              onError: (e) => toast.error("Couldn't leave", errorMessage(e)),
            })
          }
          className="w-full"
        >
          Hold to leave campaign
        </HoldButton>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        size="lg"
        className="w-full"
        disabled={status !== "active"}
        loading={join.isPending || campaign.isLoading}
        onClick={() => {
          setError(null);
          join.mutate(undefined, {
            onSuccess: (app) => {
              if (app.status === "approved") {
                celebrate();
                toast.success("You're in!", "Post your video, then submit the link here.");
              } else {
                toast.success("Application sent", "The brand will review it soon.");
              }
            },
            onError: (e) => setError(errorMessage(e)),
          });
        }}
      >
        {status === "active" ? "Join campaign" : "Not accepting creators"}
      </Button>
      {error && (
        <p role="alert" className="rounded-[16px] bg-coral-100 px-3 py-2 text-sm text-navy-900">
          {error}{" "}
          {/social|verif/i.test(error) && (
            <Link href="/creator/social" className="font-bold underline">
              Link a social account
            </Link>
          )}
        </p>
      )}
    </div>
  );
}
