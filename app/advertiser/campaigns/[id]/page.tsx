"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/app/app-shell";
import { CampaignStep, STEPS, draftFromCampaign, draftToBody, useDraft, validateStep, type Errors } from "@/components/app/campaign-form";
import { Facts, ListCard } from "@/components/app/rows";
import { TrendChart } from "@/components/charts/charts";
import { celebrate } from "@/components/motion/confetti";
import { HoldButton } from "@/components/motion/hold-button";
import { SlideToConfirm } from "@/components/motion/slide-to-confirm";
import { PlatformIcon, StatusBadge } from "@/components/ui/badge";
import { ProgressRing } from "@/components/ui/brand";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, SectionHeader, StatCard } from "@/components/ui/card";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Field, MoneyInput } from "@/components/ui/form";
import { ArrowUpRightIcon, CheckIcon, XIcon } from "@/components/ui/icons";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { api, newIdempotencyKey } from "@/lib/api/client";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { keys, useAdvertiserCampaign, useApplications, useCampaignAnalytics, useCampaignSubmissions, useWallet } from "@/lib/api/hooks";
import type { Campaign } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/auth-provider";
import { RANGE_PRESETS, type RangePreset } from "@/lib/constants";
import { formatCount, formatDate, formatDateTime, formatInt } from "@/lib/format";
import { formatNaira, formatNairaCompact, formatNairaWhole } from "@/lib/money";

const TABS = [
  { value: "overview", label: "Overview" },
  { value: "creators", label: "Creators" },
  { value: "submissions", label: "Submissions" },
  { value: "analytics", label: "Analytics" },
  { value: "edit", label: "Edit" },
] as const;
type Tab = (typeof TABS)[number]["value"];

export default function ManageCampaignPage() {
  const { id } = useParams<{ id: string }>();
  const { data: c, error, isPending, refetch } = useAdvertiserCampaign(id);
  const [tab, setTab] = useState<Tab>("overview");

  if (isPending) return <Skeleton className="h-[520px] rounded-[28px]" />;
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;

  const editable = c.status !== "completed" && c.status !== "cancelled";

  return (
    <>
      <PageHeader
        title={c.title}
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-2">
            <StatusBadge kind="campaign" value={c.status} /> {c.category} · {formatDate(c.start_date)} – {formatDate(c.end_date)}
          </span>
        }
        back={{ href: "/advertiser/campaigns", label: "Campaigns" }}
        action={
          c.status === "active" || c.status === "paused" || c.status === "completed" ? (
            <ButtonLink href={`/campaigns/${c.id}`} variant="secondary" icon={<ArrowUpRightIcon size={16} />}>
              Public page
            </ButtonLink>
          ) : undefined
        }
      />
      <Tabs value={tab} onChange={setTab} items={editable ? TABS : TABS.filter((t) => t.value !== "edit")} className="mb-5" />
      {tab === "overview" && <Overview c={c} />}
      {tab === "creators" && <Creators c={c} />}
      {tab === "submissions" && <Submissions c={c} />}
      {tab === "analytics" && <Analytics c={c} />}
      {tab === "edit" && editable && <Edit c={c} onSaved={() => setTab("overview")} />}
    </>
  );
}

function useInvalidate(id: string) {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: keys.advertiserCampaign(id) });
    void qc.invalidateQueries({ queryKey: ["advertiser", "campaigns"] });
    void qc.invalidateQueries({ queryKey: keys.advertiserDashboard });
    void qc.invalidateQueries({ queryKey: keys.wallet });
  };
}

function Overview({ c }: { c: Campaign }) {
  const toast = useToast();
  const router = useRouter();
  const { user } = useAuth();
  const invalidate = useInvalidate(c.id);
  const [busy, setBusy] = useState<string | null>(null);
  const spentShare = c.budget ? c.spent_amount / c.budget : 0;
  const lastReview = c.reviews?.[0];

  const act = async (label: string, path: string, done: string) => {
    setBusy(label);
    try {
      await api(`/advertisers/campaigns/${c.id}/${path}`, { method: "POST" });
      toast.success(done);
      invalidate();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-4">
        {(c.status === "rejected" || c.rejection_reason) && (
          <Card tone="sand">
            <p className="font-extrabold">Changes needed before this can go live</p>
            <p className="mt-1 text-sm">{c.rejection_reason ?? lastReview?.reason ?? "See the reviewer's notes."}</p>
            <p className="mt-2 text-xs opacity-60">Edit the campaign, then submit it for review again.</p>
          </Card>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard tone="coral" label="Verified views" value={c.stats.total_verified_views} format="count" />
          <StatCard index={1} label="Creators" value={c.stats.creators_count} hint={`${formatInt(c.stats.applications_count)} applied`} />
          <StatCard index={2} label="Posts approved" value={c.stats.approved_submissions} hint={`of ${formatInt(c.stats.submissions_count)} submitted`} />
        </div>
        <Card className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="relative shrink-0 self-center">
            <ProgressRing value={spentShare} size={128} stroke={14} label={`${Math.round(spentShare * 100)}% of budget spent`} />
            <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center text-2xl font-extrabold">
              {Math.round(spentShare * 100)}%
            </span>
          </div>
          <Facts
            className="flex-1"
            items={[
              ["Budget", formatNaira(c.budget)],
              ["Funded", formatNaira(c.funded_amount)],
              ["Spent", formatNaira(c.spent_amount)],
              ["Left in escrow", formatNaira(c.remaining_budget)],
            ]}
          />
        </Card>
        <Card>
          <SectionHeader title="Terms" />
          <Facts
            items={[
              ["Payout", `${formatNairaWhole(c.payout_per_1000_views)} / 1k views`],
              ["Minimum views", formatInt(c.minimum_views)],
              ["Cap per creator", c.maximum_views_per_creator ? `${formatInt(c.maximum_views_per_creator)} views` : "No cap"],
              ["Approval", c.applications_require_approval ? "You approve creators" : "Open to all"],
              [
                "Platforms",
                <span key="p" className="flex gap-1.5">
                  {c.target_platforms.map((p) => (
                    <PlatformIcon key={p} platform={p} size={16} />
                  ))}
                </span>,
              ],
              ["Terms", c.terms_locked ? "Locked (creators joined)" : "Editable"],
            ]}
          />
        </Card>
      </div>
      <div className="flex flex-col gap-4">
        <Fund c={c} />
        <Card className="flex flex-col gap-3">
          <SectionHeader title="Actions" />
          {(c.status === "draft" || c.status === "rejected") && (
            <>
              <Button loading={busy === "review"} disabled={!user?.email_verified} onClick={() => act("review", "submit-for-review", "Sent for review")}>
                Submit for review
              </Button>
              {!user?.email_verified && <p className="text-xs opacity-70">Verify your email to submit for review.</p>}
            </>
          )}
          {c.status === "active" && (
            <Button variant="dark" loading={busy === "pause"} onClick={() => act("pause", "pause", "Campaign paused. Creators can't submit new posts until you resume.")}>
              Pause campaign
            </Button>
          )}
          {c.status === "paused" && (
            <Button loading={busy === "resume"} onClick={() => act("resume", "resume", "Campaign resumed")}>
              Resume campaign
            </Button>
          )}
          {c.status !== "completed" && c.status !== "cancelled" && (
            <HoldButton
              onConfirm={async () => {
                try {
                  const res = await api<{ outcome: string }>(`/advertisers/campaigns/${c.id}`, { method: "DELETE" });
                  toast.success(res.outcome === "deleted" ? "Draft deleted" : "Campaign cancelled. Unspent budget is back in your wallet.");
                  invalidate();
                  router.push("/advertiser/campaigns");
                } catch (err) {
                  toast.error(errorMessage(err));
                }
              }}
            >
              {c.status === "draft" && c.funded_amount === 0 ? "Hold to delete draft" : "Hold to cancel campaign"}
            </HoldButton>
          )}
          {lastReview && (
            <p className="text-xs opacity-60">
              Last review: {lastReview.decision} on {formatDate(lastReview.created_at)}
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}

function Fund({ c }: { c: Campaign }) {
  const wallet = useWallet();
  const toast = useToast();
  const invalidate = useInvalidate(c.id);
  const fundable = Math.max(0, c.budget - c.funded_amount);
  const [amount, setAmount] = useState<number | null>(fundable || null);
  const [busy, setBusy] = useState(false);
  // One key per intended payment: a retry after a network error can't fund twice.
  const [key, setKey] = useState(() => newIdempotencyKey());

  if (c.status === "completed" || c.status === "cancelled" || c.status === "rejected") return null;
  if (fundable === 0) {
    return (
      <Card tone="ink">
        <p className="flex items-center gap-2 font-extrabold">
          <CheckIcon size={18} /> Fully funded
        </p>
        <p className="mt-1 text-sm opacity-70">Raise the budget in Edit to add more.</p>
      </Card>
    );
  }

  const balance = wallet.data?.available_balance ?? 0;
  const short = amount != null && amount > balance;

  return (
    <Card tone="coral" className="flex flex-col gap-4">
      <div>
        <p className="text-sm font-semibold opacity-70">Still to fund</p>
        <p className="text-4xl font-extrabold tracking-tight">{formatNaira(fundable)}</p>
        <p className="text-sm font-semibold opacity-70">Wallet: {wallet.isPending ? "…" : formatNaira(balance)}</p>
      </div>
      <Field label="Amount to move into this campaign" error={amount != null && amount > fundable ? `At most ${formatNaira(fundable)}` : undefined}>
        {(p) => <MoneyInput {...p} valueKobo={amount} onChangeKobo={setAmount} />}
      </Field>
      {short ? (
        <ButtonLink href="/wallet/top-up" variant="dark">
          Add {formatNairaWhole((amount ?? 0) - balance)} to your wallet
        </ButtonLink>
      ) : (
        <SlideToConfirm
          label={amount ? `Slide to fund ${formatNairaWhole(amount)}` : "Enter an amount"}
          disabled={!amount || amount <= 0 || amount > fundable}
          loading={busy}
          onConfirm={async () => {
            if (!amount) return;
            setBusy(true);
            try {
              await api<Campaign>(`/advertisers/campaigns/${c.id}/fund`, { method: "POST", body: { amount }, idempotencyKey: key });
              celebrate();
              toast.success(`${formatNaira(amount)} moved into the campaign`);
              setKey(newIdempotencyKey());
              invalidate();
            } catch (err) {
              // Only a definite rejection frees the key; on a network error we keep it so a retry is safe.
              if (err instanceof ApiError && err.status >= 400 && err.status < 500) setKey(newIdempotencyKey());
              toast.error(errorMessage(err));
            } finally {
              setBusy(false);
            }
          }}
        />
      )}
    </Card>
  );
}

const APP_TABS = [
  { value: "pending", label: "Waiting" },
  { value: "approved", label: "Joined" },
  { value: "rejected", label: "Declined" },
] as const;

function Creators({ c }: { c: Campaign }) {
  const [status, setStatus] = useState<(typeof APP_TABS)[number]["value"]>(c.applications_require_approval ? "pending" : "approved");
  const { data, error, isPending, refetch } = useApplications(c.id, status);
  const toast = useToast();
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);

  const decide = async (appId: string, decision: "approve" | "reject") => {
    setBusy(appId + decision);
    try {
      await api(`/advertisers/campaigns/${c.id}/applications/${appId}/${decision}`, { method: "POST", body: {} });
      toast.success(decision === "approve" ? "Creator approved" : "Application declined");
      void qc.invalidateQueries({ queryKey: ["advertiser", "campaign", c.id] });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <Tabs value={status} onChange={setStatus} items={APP_TABS} size="sm" className="mb-4" />
      {isPending ? (
        <Skeleton className="h-60 rounded-[28px]" />
      ) : error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : data.items.length === 0 ? (
        <EmptyState className="bg-navy-800" title={status === "pending" ? "No one waiting" : "No creators here yet"} body={status === "pending" && !c.applications_require_approval ? "This campaign is open: creators join without approval." : undefined} />
      ) : (
        <ListCard>
          {data.items.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-3 py-3.5">
              <span className="flex size-10 items-center justify-center rounded-full bg-navy-900 text-xs font-extrabold text-cream-100">{a.creator_id.slice(-2).toUpperCase()}</span>
              <div className="min-w-0 flex-1">
                <p className="font-bold">Creator …{a.creator_id.slice(-6)}</p>
                <p className="text-xs opacity-60">Applied {formatDateTime(a.application_date)}</p>
              </div>
              {a.status === "pending" ? (
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" icon={<XIcon size={14} />} loading={busy === a.id + "reject"} onClick={() => decide(a.id, "reject")}>
                    Decline
                  </Button>
                  <Button size="sm" variant="dark" icon={<CheckIcon size={14} />} loading={busy === a.id + "approve"} onClick={() => decide(a.id, "approve")}>
                    Approve
                  </Button>
                </div>
              ) : (
                <StatusBadge kind="application" value={a.status} />
              )}
            </li>
          ))}
        </ListCard>
      )}
    </>
  );
}

const SUB_TABS = [
  { value: "all", label: "All" },
  { value: "pending_review", label: "In review" },
  { value: "approved", label: "Approved" },
  { value: "paid", label: "Paid" },
  { value: "rejected", label: "Rejected" },
] as const;

function Submissions({ c }: { c: Campaign }) {
  const [status, setStatus] = useState<(typeof SUB_TABS)[number]["value"]>("all");
  const { data, error, isPending, refetch } = useCampaignSubmissions(c.id, status === "all" ? undefined : status);
  return (
    <>
      <p className="mb-3 text-sm opacity-70">clipNG reviews every post and verifies views. You only pay for verified views.</p>
      <Tabs value={status} onChange={setStatus} items={SUB_TABS} size="sm" className="mb-4" />
      {isPending ? (
        <Skeleton className="h-60 rounded-[28px]" />
      ) : error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : data.items.length === 0 ? (
        <EmptyState className="bg-navy-800" title="No posts yet" />
      ) : (
        <ListCard>
          {data.items.map((s) => (
            <li key={s.id}>
              <a href={s.post_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 py-3.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-navy-900 text-cream-100">
                  <PlatformIcon platform={s.platform} size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{s.caption || s.post_url.replace(/^https?:\/\/(www\.)?/, "")}</p>
                  <p className="text-xs opacity-60">{formatDateTime(s.submitted_at)}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <p className="tabular text-sm font-extrabold">{formatCount(s.verified_views)} views</p>
                  <StatusBadge kind="submission" value={s.status} />
                </div>
                <ArrowUpRightIcon size={16} className="opacity-40" />
              </a>
            </li>
          ))}
        </ListCard>
      )}
    </>
  );
}

function Analytics({ c }: { c: Campaign }) {
  const [preset, setPreset] = useState<RangePreset>("30d");
  const { data, error, isPending, refetch } = useCampaignAnalytics(c.id, preset);
  return (
    <>
      <Tabs value={preset} onChange={setPreset} items={RANGE_PRESETS} size="sm" className="mb-4" />
      {isPending ? (
        <Skeleton className="h-72 rounded-[28px]" />
      ) : error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : (
        <>
          <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard tone="coral" label="Cost per 1,000 views" value={data.totals.cost_per_1000_views ?? 0} format="naira" hint={data.totals.cost_per_1000_views == null ? "No verified views yet" : undefined} />
            <StatCard index={1} label="Views" value={data.totals.views} format="count" />
            <StatCard index={2} label="Spent" value={data.totals.spent} format="naira" />
          </div>
          {/* Views and spend have different units: two charts, never a dual axis. */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <SectionHeader title="Verified views" />
              <TrendChart data={data.views_over_time} label="Verified views" format={formatCount} />
            </Card>
            <Card>
              <SectionHeader title="Spend" />
              <TrendChart data={data.spend_over_time} label="Spend" format={formatNairaCompact} />
            </Card>
          </div>
        </>
      )}
    </>
  );
}

function Edit({ c, onSaved }: { c: Campaign; onSaved: () => void }) {
  const toast = useToast();
  const invalidate = useInvalidate(c.id);
  const [draft, set] = useDraft(() => draftFromCampaign(c));
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const startLocked = !["draft", "rejected", "pending_review"].includes(c.status);

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const all: Errors = {};
        STEPS.forEach((_, i) => Object.assign(all, validateStep(i, draft, { checkStartInPast: !startLocked })));
        if (draft.budget != null && draft.budget < c.funded_amount) all.budget = `Can't be lower than the ${formatNaira(c.funded_amount)} already funded`;
        setErrors(all);
        if (Object.keys(all).length) return;

        // Send only what changed: locked fields must not be re-sent.
        const before = draftToBody(draftFromCampaign(c));
        const after = draftToBody(draft);
        const changed = Object.fromEntries(Object.entries(after).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(before[k])));
        if (startLocked) delete changed.start_date;
        if (Object.keys(changed).length === 0) {
          toast.show("Nothing to save");
          return;
        }
        setBusy(true);
        try {
          await api(`/advertisers/campaigns/${c.id}`, { method: "PATCH", body: changed });
          toast.success("Campaign updated");
          invalidate();
          onSaved();
        } catch (err) {
          if (err instanceof ApiError) setErrors(err.fieldErrors as Errors);
          toast.error(errorMessage(err));
        } finally {
          setBusy(false);
        }
      }}
    >
      {STEPS.map((label, i) => (
        <Card key={label}>
          <h2 className="mb-5 text-xl font-extrabold">{label}</h2>
          <CampaignStep step={i} draft={draft} set={set} errors={errors} locked={c.terms_locked} startLocked={startLocked} />
        </Card>
      ))}
      <div className="sticky bottom-24 flex justify-end lg:bottom-6">
        <Button type="submit" size="lg" loading={busy} className="shadow-xl">
          Save changes
        </Button>
      </div>
    </form>
  );
}
