"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { PageHeader } from "@/components/app/app-shell";
import { HoldButton } from "@/components/motion/hold-button";
import { Badge, PlatformIcon } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RevealCard } from "@/components/ui/card";
import { ErrorState, Skeleton } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api/client";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { keys, useCreatorProfile } from "@/lib/api/hooks";
import type { CreatorProfile } from "@/lib/api/types";
import { PLATFORMS, PLATFORM_LABEL, type Platform } from "@/lib/constants";
import { formatDate } from "@/lib/format";

export default function SocialAccountsPage() {
  const { data, error, isPending, refetch } = useCreatorProfile();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [manual, setManual] = useState<Platform | null>(null);
  const [connecting, setConnecting] = useState<Platform | null>(null);

  if (isPending) return <Skeleton className="h-96 rounded-[28px]" />;
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;

  const byPlatform = new Map(data.social_accounts.map((a) => [a.platform, a]));
  const setProfile = (p: CreatorProfile) => queryClient.setQueryData(keys.creatorProfile, p);

  const connect = async (platform: Platform) => {
    setConnecting(platform);
    try {
      const { authorize_url } = await api<{ authorize_url: string }>(`/creators/social-accounts/${platform}/connect`, { method: "POST" });
      const target = new URL(authorize_url);
      if (target.protocol !== "https:") throw new Error("Unexpected sign-in address");
      window.location.assign(target.toString());
    } catch (err) {
      // 503 means OAuth isn't configured for this platform yet: offer the manual route instead.
      if (err instanceof ApiError && err.status === 503) {
        toast.show(`${PLATFORM_LABEL[platform]} sign-in isn't available yet. Add your handle and we'll verify it.`);
        setManual(platform);
      } else toast.error(errorMessage(err));
      setConnecting(null);
    }
  };

  return (
    <>
      <PageHeader title="Social accounts" subtitle="Link the accounts you post from. Verified accounts can join campaigns and get views checked automatically." back={{ href: "/settings", label: "Settings" }} />
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {PLATFORMS.map((platform, i) => {
          const account = byPlatform.get(platform);
          return (
            <li key={platform}>
              <RevealCard index={i} tone={account?.verified ? "cream" : account ? "sand" : "glass"} className="flex h-full flex-col gap-4">
                <div className="flex items-center gap-3">
                  <span className="flex size-12 items-center justify-center rounded-full bg-navy-900 text-cream-100">
                    <PlatformIcon platform={platform} size={22} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-extrabold">{PLATFORM_LABEL[platform]}</p>
                    <p className="truncate text-sm opacity-70">{account ? `@${account.username?.replace(/^@/, "")}` : "Not linked"}</p>
                  </div>
                  {account && (account.verified ? <Badge tone="success">Verified</Badge> : <Badge tone="warning">Unverified</Badge>)}
                </div>
                {account?.verified_at && <p className="text-xs opacity-60">Verified {formatDate(account.verified_at)} via {account.verification_method ?? "OAuth"}</p>}
                <div className="mt-auto flex flex-wrap gap-2">
                  {!account?.verified && (
                    <Button size="sm" variant={account ? "dark" : "primary"} loading={connecting === platform} onClick={() => connect(platform)}>
                      {account ? "Verify with sign-in" : "Connect"}
                    </Button>
                  )}
                  {!account && (
                    <Button size="sm" variant="ghost" onClick={() => setManual(platform)}>
                      Add manually
                    </Button>
                  )}
                  {account && (
                    <HoldButton
                      onConfirm={async () => {
                        try {
                          setProfile(await api<CreatorProfile>(`/creators/social-accounts/${platform}`, { method: "DELETE" }));
                          toast.success(`${PLATFORM_LABEL[platform]} removed`);
                        } catch (err) {
                          toast.error(errorMessage(err));
                        }
                      }}
                    >
                      Hold to remove
                    </HoldButton>
                  )}
                </div>
              </RevealCard>
            </li>
          );
        })}
      </ul>
      <ManualModal
        platform={manual}
        onClose={() => setManual(null)}
        onSaved={(p) => {
          setProfile(p);
          setManual(null);
          toast.success("Account added. It stays unverified until you sign in with it or an admin checks it.");
        }}
      />
    </>
  );
}

function ManualModal({ platform, onClose, onSaved }: { platform: Platform | null; onClose: () => void; onSaved: (p: CreatorProfile) => void }) {
  const [username, setUsername] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  return (
    <Modal open={platform !== null} onClose={onClose} title={platform ? `Add ${PLATFORM_LABEL[platform]}` : ""}>
      <form
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!platform) return;
          setBusy(true);
          setError(null);
          setFieldErrors({});
          try {
            onSaved(await api<CreatorProfile>("/creators/social-accounts", { method: "POST", body: { platform, username: username.trim(), profile_url: url.trim() } }));
            setUsername("");
            setUrl("");
          } catch (err) {
            if (err instanceof ApiError) setFieldErrors(err.fieldErrors);
            setError(errorMessage(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        {error && <p role="alert" className="rounded-[18px] bg-coral-500 px-4 py-3 text-sm font-semibold text-navy-900">{error}</p>}
        <Field label="Username" error={fieldErrors.username}>
          {(p) => <Input {...p} required maxLength={60} pattern="@?[A-Za-z0-9_.\-]+" placeholder="@yourhandle" value={username} onChange={(e) => setUsername(e.target.value)} />}
        </Field>
        <Field label="Profile link" error={fieldErrors.profile_url}>
          {(p) => <Input {...p} type="url" required placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} />}
        </Field>
        <Button type="submit" loading={busy}>
          Add account
        </Button>
      </form>
    </Modal>
  );
}
