"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { use, useEffect, useRef, useState } from "react";
import { celebrate } from "@/components/motion/confetti";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DotLoader } from "@/components/ui/feedback";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/errors";
import { keys } from "@/lib/api/hooks";
import type { CreatorProfile } from "@/lib/api/types";
import { PLATFORMS, PLATFORM_LABEL, type Platform } from "@/lib/constants";

export function OAuthCallback({ params }: { params: Promise<{ platform: string }> }) {
  const { platform } = use(params);
  const search = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const started = useRef(false);
  const code = search.get("code");
  const state = search.get("state");
  const denied = search.get("error_description") ?? search.get("error");
  const valid = (PLATFORMS as readonly string[]).includes(platform);
  const [error, setError] = useState<string | null>(!valid ? "Unknown platform." : denied ? `Sign-in was cancelled: ${denied}` : !code || !state ? "The sign-in response was incomplete." : null);

  useEffect(() => {
    if (error || started.current) return;
    started.current = true; // the code is single use
    api<CreatorProfile>(`/creators/social-accounts/${platform}/callback`, { method: "POST", body: { code, state } })
      .then((profile) => {
        queryClient.setQueryData(keys.creatorProfile, profile);
        celebrate();
        router.replace("/creator/social");
      })
      .catch((err) => setError(errorMessage(err)));
  }, [error, platform, code, state, queryClient, router]);

  if (!error) return <DotLoader label={`Linking ${PLATFORM_LABEL[platform as Platform] ?? "your account"}`} />;
  return (
    <Card className="mx-auto max-w-md">
      <p className="text-lg font-extrabold">We couldn&apos;t link that account</p>
      <p className="mt-2 text-sm opacity-75">{error}</p>
      <ButtonLink href="/creator/social" variant="dark" className="mt-5">
        Back to social accounts
      </ButtonLink>
    </Card>
  );
}
