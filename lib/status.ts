/**
 * One place for every status label and badge tone, so wording and colours never drift
 * (implement.md §1.3). A badge always shows text, never colour alone.
 */

export type Tone = "neutral" | "info" | "success" | "warning" | "danger" | "accent";

type Meta = { label: string; tone: Tone };

const CAMPAIGN: Record<string, Meta> = {
  draft: { label: "Draft", tone: "neutral" },
  pending_review: { label: "In review", tone: "warning" },
  active: { label: "Active", tone: "success" },
  paused: { label: "Paused", tone: "warning" },
  completed: { label: "Completed", tone: "info" },
  cancelled: { label: "Cancelled", tone: "danger" },
  rejected: { label: "Rejected", tone: "danger" },
};

const APPLICATION: Record<string, Meta> = {
  pending: { label: "Pending approval", tone: "warning" },
  approved: { label: "Joined", tone: "success" },
  rejected: { label: "Not approved", tone: "danger" },
  withdrawn: { label: "Left", tone: "neutral" },
};

const SUBMISSION: Record<string, Meta> = {
  pending_review: { label: "In review", tone: "warning" },
  under_verification: { label: "Verifying views", tone: "info" },
  approved: { label: "Approved", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
  flagged: { label: "Flagged", tone: "danger" },
  paid: { label: "Paid", tone: "accent" },
};

const WITHDRAWAL: Record<string, Meta> = {
  pending: { label: "Pending", tone: "warning" },
  processing: { label: "Processing", tone: "info" },
  successful: { label: "Paid out", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

const TRANSACTION: Record<string, Meta> = {
  pending: { label: "Pending", tone: "warning" },
  successful: { label: "Successful", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
  reversed: { label: "Reversed", tone: "neutral" },
};

const USER: Record<string, Meta> = {
  pending_verification: { label: "Unverified", tone: "warning" },
  active: { label: "Active", tone: "success" },
  suspended: { label: "Suspended", tone: "danger" },
  deactivated: { label: "Deactivated", tone: "neutral" },
};

const VERIFICATION: Record<string, Meta> = {
  pending: { label: "Pending", tone: "warning" },
  verified: { label: "Verified", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
  not_submitted: { label: "Not submitted", tone: "neutral" },
};

const TABLES = {
  campaign: CAMPAIGN,
  application: APPLICATION,
  submission: SUBMISSION,
  withdrawal: WITHDRAWAL,
  transaction: TRANSACTION,
  user: USER,
  verification: VERIFICATION,
} as const;

export type StatusKind = keyof typeof TABLES;

export function statusMeta(kind: StatusKind, value: string | null | undefined): Meta {
  if (!value) return { label: "—", tone: "neutral" };
  return TABLES[kind][value] ?? { label: humanize(value), tone: "neutral" };
}

export const TRANSACTION_TYPE_LABEL: Record<string, string> = {
  deposit: "Wallet top-up",
  campaign_funding: "Campaign funding",
  campaign_reservation: "Campaign reserve",
  creator_earning: "Earnings",
  withdrawal: "Withdrawal",
  refund: "Refund",
  adjustment: "Adjustment",
  platform_fee: "Platform fee",
};

export function humanize(value: string): string {
  const s = value.replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * A campaign waiting for an admin decision. Approved campaigns keep status pending_review until
 * they are funded and their start date arrives, so status alone is not enough.
 */
export const needsReview = (c: { status: string; approval_status?: string | null }) =>
  c.status === "pending_review" && c.approval_status === "pending";

/** Approved by an admin but not live yet (waiting for funding or the start date). */
export const awaitingLaunch = (c: { status: string; approval_status?: string | null }) =>
  c.status === "pending_review" && c.approval_status === "approved";
