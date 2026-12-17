"use client";

import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/app/app-shell";
import { CampaignPreview, CampaignStep, STEPS, draftToBody, emptyDraft, useDraft, validateStep, type Errors } from "@/components/app/campaign-form";
import { celebrate } from "@/components/motion/confetti";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api/client";
import { ApiError, errorMessage } from "@/lib/api/errors";
import type { Campaign } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/auth-provider";
import { cn } from "@/lib/format";

/** Which step owns each API field, so a server error jumps back to the right step. */
const FIELD_STEP: Record<string, number> = {
  title: 0, description: 0, category: 0, cover_image_upload_id: 0,
  target_platforms: 1, campaign_rules: 1, applications_require_approval: 1,
  budget: 2, payout_per_1000_views: 2, minimum_views: 2, maximum_views_per_creator: 2,
  start_date: 3, end_date: 3,
};

export default function NewCampaignPage() {
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [draft, set] = useDraft(() => emptyDraft());
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState<"draft" | "review" | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const go = (next: number) => {
    if (next > step) {
      const e = validateStep(step, draft, { checkStartInPast: true });
      setErrors(e);
      if (Object.keys(e).length) return;
    }
    setDir(next > step ? 1 : -1);
    setStep(next);
  };

  const save = async (submit: boolean) => {
    for (let s = 0; s < STEPS.length; s++) {
      const e = validateStep(s, draft, { checkStartInPast: true });
      if (Object.keys(e).length) {
        setErrors(e);
        setStep(s);
        return;
      }
    }
    setBusy(submit ? "review" : "draft");
    setFormError(null);
    try {
      let c = await api<Campaign>("/advertisers/campaigns", { method: "POST", body: draftToBody(draft) });
      if (submit) {
        try {
          c = await api<Campaign>(`/advertisers/campaigns/${c.id}/submit-for-review`, { method: "POST" });
          celebrate();
          toast.success("Sent for review", "We'll let you know when it's approved. Fund it now so it can start straight away.");
        } catch (err) {
          toast.error("Saved as a draft, but not submitted", errorMessage(err));
        }
      } else toast.success("Draft saved");
      void queryClient.invalidateQueries({ queryKey: ["advertiser"] });
      router.push(`/advertiser/campaigns/${c.id}`);
    } catch (err) {
      if (err instanceof ApiError) {
        const fe = err.fieldErrors;
        setErrors(fe as Errors);
        const first = Object.keys(fe).map((k) => FIELD_STEP[k]).filter((n) => n !== undefined);
        if (first.length) setStep(Math.min(...first));
      }
      setFormError(errorMessage(err));
      setBusy(null);
    }
  };

  const last = step === STEPS.length - 1;

  return (
    <>
      <PageHeader title="New campaign" subtitle="Four short steps. You can save a draft at the end and fund it later." back={{ href: "/advertiser/campaigns", label: "Campaigns" }} />
      <ol className="mb-5 grid grid-cols-4 gap-2" aria-label="Steps">
        {STEPS.map((label, i) => (
          <li key={label}>
            <button type="button" onClick={() => i < step && go(i)} disabled={i > step} aria-current={i === step ? "step" : undefined} className="flex w-full flex-col gap-1.5 text-left disabled:cursor-default">
              <span className={cn("h-2 rounded-full transition-colors", i <= step ? "bg-coral-500" : "bg-white/10")} />
              <span className={cn("hidden text-xs font-semibold sm:block", i === step ? "opacity-100" : "opacity-50")}>{label}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card className="overflow-hidden">
          <h2 className="mb-5 text-2xl font-extrabold">{STEPS[step]}</h2>
          {formError && <p role="alert" className="mb-4 rounded-[18px] bg-coral-500 px-4 py-3 text-sm font-semibold text-navy-900">{formError}</p>}
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.div key={step} custom={dir} initial={{ opacity: 0, x: dir * 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -24 }} transition={{ duration: 0.2 }}>
              <CampaignStep step={step} draft={draft} set={set} errors={errors} />
            </motion.div>
          </AnimatePresence>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-2">
            <Button variant="ghost" icon={<ArrowLeftIcon size={16} />} onClick={() => go(step - 1)} disabled={step === 0}>
              Back
            </Button>
            {last ? (
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" className="ring-1 ring-navy-900/15" loading={busy === "draft"} disabled={busy !== null} onClick={() => save(false)}>
                  Save draft
                </Button>
                <Button loading={busy === "review"} disabled={busy !== null || !user?.email_verified} title={!user?.email_verified ? "Verify your email to submit for review" : undefined} onClick={() => save(true)}>
                  Submit for review
                </Button>
              </div>
            ) : (
              <Button variant="dark" onClick={() => go(step + 1)}>
                Next <ArrowRightIcon size={16} />
              </Button>
            )}
          </div>
          {last && !user?.email_verified && <p className="mt-3 text-right text-xs opacity-70">Verify your email to submit campaigns for review. You can still save a draft.</p>}
        </Card>
        <div className="hidden lg:block">
          <div className="sticky top-6">
            <CampaignPreview draft={draft} />
          </div>
        </div>
      </div>
    </>
  );
}
