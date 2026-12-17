"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/app/app-shell";
import { UploadField } from "@/components/app/upload-field";
import { celebrate } from "@/components/motion/confetti";
import { PlatformIcon } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { XIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api/client";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { useCreatorCampaigns } from "@/lib/api/hooks";
import type { Submission } from "@/lib/api/types";
import { PLATFORM_LABEL, detectPlatform, type Platform } from "@/lib/constants";
import { formatNairaWhole } from "@/lib/money";

export function SubmitForm() {
  const params = useSearchParams();
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const joined = useCreatorCampaigns("approved");
  const [campaignId, setCampaignId] = useState(params.get("campaign") ?? "");
  const [url, setUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [evidence, setEvidence] = useState<{ id: string; name: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  if (joined.isPending) return <Skeleton className="h-96 rounded-[28px]" />;
  if (joined.error) return <ErrorState error={joined.error} onRetry={() => joined.refetch()} />;

  const open = joined.data.items.filter((a) => a.campaign?.status === "active");
  const campaign = open.find((a) => a.campaign?.id === campaignId)?.campaign ?? null;
  const platform = url ? detectPlatform(url) : null;
  const platformMismatch = Boolean(campaign && platform && !campaign.target_platforms.includes(platform));

  if (open.length === 0) {
    return (
      <>
        <PageHeader title="Submit a post" back={{ href: "/creator", label: "Home" }} />
        <EmptyState className="bg-navy-800" title="Join a campaign first" body="You can submit posts for active campaigns you've joined." action={<ButtonLink href="/explore">Explore campaigns</ButtonLink>} />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Submit a post" subtitle="Paste the public link to your post. We verify views automatically and pay per 1,000." back={{ href: "/creator/campaigns", label: "My campaigns" }} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <form
            className="flex flex-col gap-5"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError(null);
              setFieldErrors({});
              try {
                const s = await api<Submission>("/submissions", {
                  method: "POST",
                  body: { campaign_id: campaignId, post_url: url.trim(), caption: caption.trim() || null, evidence_upload_ids: evidence.map((e) => e.id) },
                });
                celebrate();
                toast.success("Submitted. We'll start verifying views shortly.");
                void queryClient.invalidateQueries({ queryKey: ["submissions"] });
                void queryClient.invalidateQueries({ queryKey: ["creator"] });
                router.push(`/creator/submissions/${s.id}`);
              } catch (err) {
                if (err instanceof ApiError) setFieldErrors(err.fieldErrors);
                setError(errorMessage(err));
                setBusy(false);
              }
            }}
          >
            {error && (
              <p role="alert" className="rounded-[18px] bg-coral-500 px-4 py-3 text-sm font-semibold text-navy-900">
                {error}
              </p>
            )}
            <Field label="Campaign" error={fieldErrors.campaign_id}>
              {(p) => (
                <Select {...p} required value={campaignId} onChange={(e) => setCampaignId(e.target.value)}>
                  <option value="" disabled>
                    Choose a campaign
                  </option>
                  {open.map((a) => (
                    <option key={a.id} value={a.campaign!.id}>
                      {a.campaign!.title}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field
              label="Post link"
              error={fieldErrors.post_url ?? (platformMismatch ? `This campaign only pays for ${campaign!.target_platforms.map((p) => PLATFORM_LABEL[p as Platform] ?? p).join(", ")} posts.` : undefined)}
              hint={platform ? `Looks like a ${PLATFORM_LABEL[platform]} post.` : "TikTok, Instagram, YouTube, Facebook or X. The post must be public."}
            >
              {(p) => (
                <div className="relative">
                  <Input {...p} type="url" inputMode="url" required minLength={10} maxLength={500} placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} className="pr-12" />
                  {platform && (
                    <span className="absolute right-3 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-navy-900 text-cream-100">
                      <PlatformIcon platform={platform} size={16} />
                    </span>
                  )}
                </div>
              )}
            </Field>
            <Field label="Caption (optional)" error={fieldErrors.caption}>
              {(p) => <Textarea {...p} rows={3} maxLength={2200} value={caption} onChange={(e) => setCaption(e.target.value)} />}
            </Field>
            <div>
              <p className="mb-2 text-sm font-bold">Evidence (optional)</p>
              {evidence.length > 0 && (
                <ul className="mb-3 flex flex-wrap gap-2">
                  {evidence.map((f) => (
                    <li key={f.id} className="inline-flex items-center gap-2 rounded-full bg-navy-900/[0.08] py-1 pl-3 pr-1 text-sm font-semibold">
                      <span className="max-w-40 truncate">{f.name}</span>
                      <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setEvidence((list) => list.filter((x) => x.id !== f.id))} className="rounded-full p-1 hover:bg-navy-900/10">
                        <XIcon size={12} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {evidence.length < 5 && (
                <UploadField
                  purpose="submission_evidence"
                  accept="image/*"
                  label="Add a screenshot of your post's insights"
                  hint="Up to 5 images. Helps if automatic verification isn't available."
                  onUploaded={(u, file) => setEvidence((list) => [...list, { id: u.upload_id, name: file.name }])}
                />
              )}
            </div>
            <Button type="submit" size="lg" loading={busy} disabled={!campaignId || !url || platformMismatch}>
              Submit post
            </Button>
          </form>
        </Card>
        {campaign && (
          <Card tone="coral" className="self-start">
            <p className="text-sm font-semibold opacity-70">You earn</p>
            <p className="mt-1 text-4xl font-extrabold sm:text-5xl tracking-tight">{formatNairaWhole(campaign.payout_per_1000_views)}</p>
            <p className="text-sm font-semibold opacity-70">per 1,000 verified views</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {campaign.target_platforms.map((p) => (
                <span key={p} className="inline-flex items-center gap-1.5 rounded-full bg-navy-900 px-3 py-1.5 text-xs font-bold text-cream-100">
                  <PlatformIcon platform={p} size={14} /> {PLATFORM_LABEL[p as Platform] ?? p}
                </span>
              ))}
            </div>
            <ButtonLink href={`/campaigns/${campaign.id}`} variant="dark" size="sm" className="mt-5">
              Read the campaign rules
            </ButtonLink>
          </Card>
        )}
      </div>
    </>
  );
}
