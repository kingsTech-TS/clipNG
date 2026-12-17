"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useState, type ReactNode } from "react";
import { UploadField } from "@/components/app/upload-field";
import { PlatformIcon } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, MoneyInput, Select, Slider, Switch, Textarea } from "@/components/ui/form";
import { CheckIcon, PlusIcon, XIcon } from "@/components/ui/icons";
import type { Campaign } from "@/lib/api/types";
import { CATEGORIES, PLATFORMS, PLATFORM_LABEL, type Platform } from "@/lib/constants";
import { cn, formatInt } from "@/lib/format";
import { formatNairaWhole } from "@/lib/money";

/** Mirrors backend rules (schemas/campaign.py) so mistakes show before the request. */
export const MIN_BUDGET = 1_000_000; // ₦10,000 in kobo (MIN_CAMPAIGN_FUNDING)
const MAX_DAYS = 365;

export interface CampaignDraft {
  title: string;
  description: string;
  category: string;
  budget: number | null;
  payout_per_1000_views: number | null;
  minimum_views: string;
  maximum_views_per_creator: string;
  target_platforms: Platform[];
  campaign_rules: string[];
  start_date: string; // datetime-local
  end_date: string;
  cover_image_upload_id: string | null;
  cover_preview: string | null;
  applications_require_approval: boolean;
}

const pad = (n: number) => String(n).padStart(2, "0");
export function toLocalInput(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function emptyDraft(now = new Date()): CampaignDraft {
  const start = new Date(now.getTime() + 30 * 60_000);
  start.setMinutes(0, 0, 0);
  start.setHours(start.getHours() + 1);
  const end = new Date(start.getTime() + 30 * 86_400_000);
  return {
    title: "",
    description: "",
    category: "",
    budget: 10_000_000,
    payout_per_1000_views: 50_000,
    minimum_views: "1000",
    maximum_views_per_creator: "",
    target_platforms: [],
    campaign_rules: [],
    start_date: toLocalInput(start),
    end_date: toLocalInput(end),
    cover_image_upload_id: null,
    cover_preview: null,
    applications_require_approval: false,
  };
}

export function draftFromCampaign(c: Campaign): CampaignDraft {
  return {
    title: c.title,
    description: c.description,
    category: c.category,
    budget: c.budget,
    payout_per_1000_views: c.payout_per_1000_views,
    minimum_views: String(c.minimum_views),
    maximum_views_per_creator: c.maximum_views_per_creator != null ? String(c.maximum_views_per_creator) : "",
    target_platforms: c.target_platforms as Platform[],
    campaign_rules: c.campaign_rules,
    start_date: toLocalInput(new Date(c.start_date)),
    end_date: toLocalInput(new Date(c.end_date)),
    cover_image_upload_id: null,
    cover_preview: c.cover_image,
    applications_require_approval: c.applications_require_approval,
  };
}

/** Converts the draft into the API body. */
export function draftToBody(d: CampaignDraft): Record<string, unknown> {
  return {
    title: d.title.trim(),
    description: d.description.trim(),
    category: d.category,
    budget: d.budget,
    currency: "NGN",
    payout_per_1000_views: d.payout_per_1000_views,
    minimum_views: Number(d.minimum_views || 0),
    maximum_views_per_creator: d.maximum_views_per_creator ? Number(d.maximum_views_per_creator) : null,
    target_platforms: d.target_platforms,
    campaign_rules: d.campaign_rules.map((r) => r.trim()).filter(Boolean),
    start_date: new Date(d.start_date).toISOString(),
    end_date: new Date(d.end_date).toISOString(),
    applications_require_approval: d.applications_require_approval,
    ...(d.cover_image_upload_id ? { cover_image_upload_id: d.cover_image_upload_id } : {}),
  };
}

export type Errors = Partial<Record<keyof CampaignDraft | "rules", string>>;

export function validateStep(step: number, d: CampaignDraft, opts: { checkStartInPast: boolean }): Errors {
  const e: Errors = {};
  if (step === 0) {
    if (d.title.trim().length < 5) e.title = "At least 5 characters";
    if (d.title.trim().length > 120) e.title = "At most 120 characters";
    if (!d.category) e.category = "Choose a category";
    if (d.description.trim().length < 20) e.description = "Tell creators a bit more (at least 20 characters)";
  }
  if (step === 1) {
    if (d.target_platforms.length === 0) e.target_platforms = "Pick at least one platform";
    if (d.campaign_rules.some((r) => r.trim().length > 0 && r.trim().length < 2)) e.rules = "Rules need at least 2 characters";
  }
  if (step === 2) {
    if (d.budget == null) e.budget = "Enter a budget";
    else if (d.budget < MIN_BUDGET) e.budget = `Minimum budget is ${formatNairaWhole(MIN_BUDGET)}`;
    if (d.payout_per_1000_views == null || d.payout_per_1000_views < 1) e.payout_per_1000_views = "Enter a payout";
    else if (d.budget != null && d.payout_per_1000_views > d.budget) e.payout_per_1000_views = "Payout can't exceed the budget";
    const min = Number(d.minimum_views || 0);
    if (!Number.isInteger(min) || min < 0) e.minimum_views = "Whole number, 0 or more";
    if (d.maximum_views_per_creator) {
      const max = Number(d.maximum_views_per_creator);
      if (!Number.isInteger(max) || max < 1) e.maximum_views_per_creator = "Whole number above 0";
      else if (max < min) e.maximum_views_per_creator = "Must be at least the minimum views";
    }
  }
  if (step === 3) {
    const start = new Date(d.start_date).getTime();
    const end = new Date(d.end_date).getTime();
    if (Number.isNaN(start)) e.start_date = "Pick a start date";
    else if (opts.checkStartInPast && start < Date.now() - 5 * 60_000) e.start_date = "Start date can't be in the past";
    if (Number.isNaN(end)) e.end_date = "Pick an end date";
    else if (end <= start + 3_600_000) e.end_date = "End at least an hour after the start";
    else if (end - start > MAX_DAYS * 86_400_000) e.end_date = `Campaigns run at most ${MAX_DAYS} days`;
    else if (end <= Date.now()) e.end_date = "End date must be in the future";
  }
  return e;
}

export const STEPS = ["Basics", "Platforms & rules", "Budget & payout", "Schedule"] as const;

/** Renders one step of the campaign form. `locked` disables financial terms (creators have joined). */
export function CampaignStep({
  step,
  draft,
  set,
  errors,
  locked,
  startLocked,
}: {
  step: number;
  draft: CampaignDraft;
  set: (patch: Partial<CampaignDraft>) => void;
  errors: Errors;
  locked?: boolean;
  startLocked?: boolean;
}) {
  if (step === 0) {
    return (
      <div className="flex flex-col gap-5">
        <Field label="Campaign title" error={errors.title} hint={`${draft.title.trim().length}/120`}>
          {(p) => <Input {...p} maxLength={120} value={draft.title} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Show us your Jollof" />}
        </Field>
        <Field label="Category" error={errors.category}>
          {(p) => (
            <Select {...p} value={draft.category} onChange={(e) => set({ category: e.target.value })}>
              <option value="" disabled>
                Choose a category
              </option>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Brief for creators" error={errors.description} hint="What to make, the message, the vibe. Creators read this first.">
          {(p) => <Textarea {...p} rows={6} maxLength={5000} value={draft.description} onChange={(e) => set({ description: e.target.value })} />}
        </Field>
        <div>
          <p className="mb-2 text-sm font-bold">Cover image</p>
          {draft.cover_preview && (
            <div className="relative mb-3 h-40 overflow-hidden rounded-[20px]">
              <Image src={draft.cover_preview} alt="Cover preview" fill sizes="600px" className="object-cover" unoptimized={draft.cover_preview.startsWith("blob:")} />
            </div>
          )}
          <UploadField
            purpose="campaign_image"
            accept="image/jpeg,image/png,image/webp"
            label={draft.cover_preview ? "Replace the cover" : "Add a cover image"}
            hint="JPG, PNG or WebP. Wide images look best."
            onUploaded={(u, file) => set({ cover_image_upload_id: u.upload_id, cover_preview: u.secure_url ?? URL.createObjectURL(file) })}
          />
        </div>
      </div>
    );
  }

  if (step === 1) {
    return (
      <div className="flex flex-col gap-6">
        <fieldset>
          <legend className="mb-2 text-sm font-bold">Where should creators post?</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {PLATFORMS.map((p) => {
              const on = draft.target_platforms.includes(p);
              return (
                <button
                  key={p}
                  type="button"
                  aria-pressed={on}
                  disabled={locked}
                  onClick={() => set({ target_platforms: on ? draft.target_platforms.filter((x) => x !== p) : [...draft.target_platforms, p] })}
                  className={cn(
                    "flex items-center gap-2 rounded-[18px] px-4 py-3 text-left font-bold transition-colors disabled:opacity-50",
                    on ? "bg-navy-900 text-cream-100" : "bg-navy-900/[0.06] hover:bg-navy-900/[0.1]",
                  )}
                >
                  <PlatformIcon platform={p} size={18} />
                  <span className="flex-1">{PLATFORM_LABEL[p]}</span>
                  {on && <CheckIcon size={16} />}
                </button>
              );
            })}
          </div>
          {errors.target_platforms && <p className="mt-2 text-sm font-semibold text-coral-700">{errors.target_platforms}</p>}
        </fieldset>
        <div>
          <p className="mb-2 text-sm font-bold">Rules (optional)</p>
          <ul className="flex flex-col gap-2">
            <AnimatePresence initial={false}>
              {draft.campaign_rules.map((rule, i) => (
                <motion.li key={i} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="flex gap-2">
                  <Input
                    aria-label={`Rule ${i + 1}`}
                    maxLength={300}
                    value={rule}
                    onChange={(e) => set({ campaign_rules: draft.campaign_rules.map((r, j) => (j === i ? e.target.value : r)) })}
                    placeholder="e.g. Mention @brand in the caption"
                  />
                  <button type="button" aria-label={`Remove rule ${i + 1}`} onClick={() => set({ campaign_rules: draft.campaign_rules.filter((_, j) => j !== i) })} className="shrink-0 rounded-full px-3 hover:bg-navy-900/10">
                    <XIcon size={16} />
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          {errors.rules && <p className="mt-2 text-sm font-semibold text-coral-700">{errors.rules}</p>}
          {draft.campaign_rules.length < 20 && (
            <Button size="sm" variant="ghost" icon={<PlusIcon size={14} />} className="mt-2" onClick={() => set({ campaign_rules: [...draft.campaign_rules, ""] })}>
              Add a rule
            </Button>
          )}
        </div>
        <Switch checked={draft.applications_require_approval} onChange={(v) => set({ applications_require_approval: v })} label="Approve each creator before they can join" />
      </div>
    );
  }

  if (step === 2) {
    const reach = draft.budget && draft.payout_per_1000_views ? Math.floor((draft.budget / draft.payout_per_1000_views) * 1000) : 0;
    return (
      <div className="flex flex-col gap-6">
        {locked && <Note>Creators have joined, so the payout and view rules are locked. You can still add to the budget.</Note>}
        <div className="flex flex-col gap-3">
          <Field label="Total budget" error={errors.budget} hint={`Minimum ${formatNairaWhole(MIN_BUDGET)}. You fund it from your wallet; unspent money comes back if you cancel.`}>
            {(p) => <MoneyInput {...p} valueKobo={draft.budget} onChangeKobo={(v) => set({ budget: v })} />}
          </Field>
          <Slider label="Budget" min={MIN_BUDGET} max={500_000_000} step={500_000} value={draft.budget ?? MIN_BUDGET} onChange={(v) => set({ budget: v })} format={formatNairaWhole} />
        </div>
        <div className="flex flex-col gap-3">
          <Field label="Payout per 1,000 verified views" error={errors.payout_per_1000_views}>
            {(p) => <MoneyInput {...p} disabled={locked} valueKobo={draft.payout_per_1000_views} onChangeKobo={(v) => set({ payout_per_1000_views: v })} />}
          </Field>
          {!locked && <Slider label="Payout per 1,000 views" min={5_000} max={500_000} step={5_000} value={draft.payout_per_1000_views ?? 5_000} onChange={(v) => set({ payout_per_1000_views: v })} format={formatNairaWhole} />}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Minimum views to qualify" error={errors.minimum_views}>
            {(p) => <Input {...p} disabled={locked} inputMode="numeric" value={draft.minimum_views} onChange={(e) => set({ minimum_views: e.target.value.replace(/\D/g, "") })} />}
          </Field>
          <Field label="Max paid views per creator" error={errors.maximum_views_per_creator} hint="Leave empty for no cap">
            {(p) => <Input {...p} disabled={locked} inputMode="numeric" value={draft.maximum_views_per_creator} onChange={(e) => set({ maximum_views_per_creator: e.target.value.replace(/\D/g, "") })} />}
          </Field>
        </div>
        <div className="rounded-[22px] bg-navy-900 p-5 text-cream-100">
          <p className="text-sm font-semibold opacity-70">Estimated reach</p>
          <p className="text-4xl font-extrabold tracking-tight">{formatInt(reach)} views</p>
          <p className="mt-1 text-xs opacity-60">Budget ÷ payout × 1,000. Platform fees come out of creator payouts, not on top.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Starts" error={errors.start_date} hint={startLocked ? "Can't change once the campaign is live" : undefined}>
          {(p) => <Input {...p} type="datetime-local" disabled={startLocked} value={draft.start_date} onChange={(e) => set({ start_date: e.target.value })} />}
        </Field>
        <Field label="Ends" error={errors.end_date}>
          {(p) => <Input {...p} type="datetime-local" value={draft.end_date} onChange={(e) => set({ end_date: e.target.value })} />}
        </Field>
      </div>
      <Note>Times are in your local time zone. Campaigns run at most {MAX_DAYS} days.</Note>
    </div>
  );
}

function Note({ children }: { children: ReactNode }) {
  return <p className="rounded-[18px] bg-navy-900/[0.06] p-3 text-sm">{children}</p>;
}

/** Summary card shown beside the wizard. */
export function CampaignPreview({ draft }: { draft: CampaignDraft }) {
  return (
    <Card tone="coral" className="flex flex-col gap-4">
      <div className="relative h-32 overflow-hidden rounded-[20px] bg-coral-300">
        {draft.cover_preview && <Image src={draft.cover_preview} alt="" fill sizes="400px" className="object-cover" unoptimized={draft.cover_preview.startsWith("blob:")} />}
        {draft.category && <span className="absolute left-3 top-3 rounded-full bg-cream-100 px-3 py-1 text-xs font-bold">{draft.category}</span>}
      </div>
      <p className="line-clamp-2 text-xl font-extrabold">{draft.title || "Your campaign title"}</p>
      <div>
        <p className="text-4xl font-extrabold sm:text-5xl tracking-tight">{draft.payout_per_1000_views ? formatNairaWhole(draft.payout_per_1000_views) : "₦—"}</p>
        <p className="text-sm font-semibold opacity-70">per 1,000 views</p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {draft.target_platforms.map((p) => (
          <span key={p} className="flex size-9 items-center justify-center rounded-full bg-navy-900 text-cream-100">
            <PlatformIcon platform={p} size={16} />
          </span>
        ))}
      </div>
      <p className="text-sm font-semibold">Budget {draft.budget ? formatNairaWhole(draft.budget) : "—"}</p>
    </Card>
  );
}

export function useDraft(initial: () => CampaignDraft) {
  const [draft, setDraft] = useState(initial);
  const set = (patch: Partial<CampaignDraft>) => setDraft((d) => ({ ...d, ...patch }));
  return [draft, set, setDraft] as const;
}
