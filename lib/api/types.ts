/**
 * Response shapes of the clipNG API (../clipNG-BD/backend/app/schemas and services).
 * Money is always integer kobo; dates are ISO strings in UTC.
 */

export type Role = "creator" | "advertiser" | "admin" | "super_admin";

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
  next_cursor: string | null;
}

export interface Page<T> {
  items: T[];
  pagination: Pagination;
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  username: string;
  phone_number: string | null;
  avatar: string | null;
  role: Role;
  status: string;
  email_verified: boolean;
  phone_verified: boolean;
  is_suspended: boolean;
  last_login: string | null;
  created_at: string;
  updated_at: string;
}

export interface Session {
  user: User;
  access_token: string;
  expires_in: number;
}

export interface CampaignCard {
  id: string;
  title: string;
  slug: string;
  category: string;
  cover_image: string | null;
  budget: number;
  currency: string;
  payout_per_1000_views: number;
  minimum_views: number;
  maximum_views_per_creator: number | null;
  target_platforms: string[];
  start_date: string;
  end_date: string;
  status: string;
  featured: boolean;
  remaining_budget: number;
  creators_count: number;
  total_verified_views: number;
}

export interface CampaignStats {
  creators_count: number;
  applications_count: number;
  submissions_count: number;
  approved_submissions: number;
  total_verified_views: number;
  total_paid: number;
}

export interface Application {
  id: string;
  campaign_id: string;
  creator_id: string;
  status: string;
  application_date: string;
  approval_date: string | null;
  rejection_reason: string | null;
}

export interface Campaign extends CampaignCard {
  advertiser_id: string;
  description: string;
  campaign_assets: { url?: string; secure_url?: string; resource_type?: string; format?: string }[];
  funded_amount: number;
  spent_amount: number;
  reserved_amount: number;
  campaign_rules: string[];
  approval_status: string;
  rejection_reason: string | null;
  terms_locked: boolean;
  applications_require_approval: boolean;
  stats: CampaignStats;
  created_at: string;
  updated_at: string;
  my_application?: Application | null;
  reviews?: { decision: string; reason?: string; notes?: string; created_at: string }[];
}

export interface Category {
  name: string;
  active_campaigns: number;
}

export interface Submission {
  id: string;
  campaign_id: string;
  creator_id: string;
  platform: string;
  post_url: string;
  post_id: string;
  caption: string | null;
  verified_views: number;
  eligible_views: number;
  settled_eligible_views: number;
  settled_amount_gross: number;
  status: string;
  verification_mode: string | null;
  flags: { type?: string; code?: string; message?: string; reason?: string }[];
  review_notes: string | null;
  rejection_reason: string | null;
  submitted_at: string;
  approved_at: string | null;
  last_verified_at: string | null;
}

export interface SubmissionDetail extends Submission {
  review_history: { action?: string; status?: string; notes?: string; reason?: string; at?: string; created_at?: string }[];
  snapshots: { views: number; likes?: number; comments?: number; shares?: number; status?: string; captured_at?: string; created_at?: string }[];
}

export interface Transaction {
  id: string;
  transaction_type: string;
  direction: "credit" | "debit";
  amount: number;
  currency: string;
  reference: string;
  status: string;
  description: string | null;
  related_campaign_id: string | null;
  related_submission_id: string | null;
  related_withdrawal_id: string | null;
  created_at: string;
}

export interface Wallet {
  currency: string;
  available_balance: number;
  pending_balance: number;
  locked_balance: number;
  total_earned: number;
  total_withdrawn: number;
  total_deposited: number;
  updated_at: string | null;
}

export interface SeriesPoint {
  date: string;
  value: number;
}

export interface CreatorDashboard {
  total_earnings: number;
  available_balance: number;
  pending_balance: number;
  locked_balance?: number;
  total_views: number;
  active_campaigns: number;
  completed_campaigns: number;
  pending_submissions: number;
  approved_submissions: number;
  recent_transactions: Transaction[];
  recent_submissions: Submission[];
  earnings_chart: SeriesPoint[];
}

export interface CreatorAnalytics {
  range: { start: string; end: string };
  views_over_time: SeriesPoint[];
  earnings_over_time: SeriesPoint[];
  campaign_performance: { campaign_id: string; title: string; submissions: number; views: number; earned_gross: number }[];
  submission_status_counts: Record<string, number>;
  approval_rate: number | null;
  top_content: { id: string; post_url: string; platform: string; verified_views: number; campaign_id: string; status: string }[];
}

export interface SocialAccount {
  platform: string;
  username: string | null;
  profile_url: string | null;
  verified: boolean;
  verification_method: string | null;
  verified_at: string | null;
}

export interface CreatorProfile {
  id: string;
  user_id: string;
  bio: string | null;
  country: string | null;
  state: string | null;
  social_accounts: SocialAccount[];
  total_views: number;
  total_earnings: number;
  available_balance: number;
  pending_balance: number;
  completed_campaigns: number;
  kyc_status: string | null;
}

export interface MyCampaign extends Application {
  campaign: Pick<
    CampaignCard,
    "id" | "title" | "slug" | "status" | "cover_image" | "payout_per_1000_views" | "end_date" | "target_platforms"
  > | null;
}

export interface EarningsPage extends Page<Record<string, unknown>> {
  summary: {
    total_earned: number;
    pending_balance: number;
    available_balance: number;
    locked_balance: number;
    total_withdrawn: number;
  };
}

export interface AdvertiserProfile {
  id: string;
  user_id: string;
  company_name: string | null;
  business_email: string | null;
  website: string | null;
  industry: string | null;
  description: string | null;
  logo_url: string | null;
  verification_status: string;
  verification_note: string | null;
  total_campaigns: number;
  total_spent: number;
}

export interface AdvertiserDashboard {
  total_campaigns: number;
  active_campaigns: number;
  total_budget: number;
  total_spent: number;
  remaining_budget: number;
  total_views: number;
  total_submissions: number;
  pending_submissions: number;
  approved_submissions: number;
  wallet_balance: number;
  campaign_performance: {
    id?: string;
    _id?: string;
    campaign_id?: string;
    title: string;
    status: string;
    budget: number;
    spent_amount: number;
    escrow_balance?: number;
    cpm?: number | null;
    stats?: Partial<CampaignStats>;
    end_date?: string;
  }[];
  recent_activity: Transaction[];
}

export interface AdvertiserAnalytics {
  range: { start: string; end: string };
  views_over_time: SeriesPoint[];
  spend_over_time: SeriesPoint[];
  campaigns: {
    campaign_id: string;
    title: string;
    status: string;
    spent: number;
    remaining_budget: number;
    views: number;
    creators: number;
    submissions: number;
    cost_per_1000_views: number | null;
  }[];
  total_spent: number;
  total_views: number;
  creator_participation: number;
  cost_per_1000_views: number | null;
  remaining_budget: number;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, string>;
  read_at: string | null;
  created_at: string;
}

export interface NotificationPage extends Page<Notification> {
  unread_count: number;
}

export interface Bank {
  name: string;
  code: string;
  slug?: string;
}

export interface Recipient {
  id: string;
  bank_code: string;
  bank_name: string | null;
  account_name: string;
  account_number_masked: string;
  verified_at: string | null;
}

export interface Withdrawal {
  id: string;
  user_id: string;
  amount: number;
  fee_amount: number;
  net_amount: number;
  currency: string;
  bank_name: string | null;
  bank_code: string | null;
  account_name: string | null;
  account_last4: string | null;
  transfer_reference: string;
  status: string;
  requires_review: boolean;
  failure_reason: string | null;
  requested_at: string;
  processed_at: string | null;
}

export interface UploadSignature {
  upload_id: string;
  upload_url: string;
  cloud_name: string;
  resource_type: string;
  max_bytes: number;
  params: Record<string, string | number>;
}

export interface UploadConfirmed {
  upload_id: string;
  status: string;
  secure_url: string | null;
  bytes: number | null;
  format: string | null;
}

export interface AdminDashboard {
  total_users: number;
  total_creators: number;
  total_advertisers: number;
  active_campaigns: number;
  pending_campaigns: number;
  total_submissions: number;
  pending_submissions: number;
  total_deposits: number;
  total_campaign_funding: number;
  total_creator_earnings: number;
  total_withdrawals: number;
  pending_withdrawals: { count: number; amount: number };
  platform_revenue: number;
  recent_transactions: Transaction[];
  user_growth_chart: SeriesPoint[];
  revenue_chart: SeriesPoint[];
}

export interface PlatformSettings {
  platform_fee_bps: number;
  withdrawal_fee_flat: number;
  min_withdrawal_amount: number;
  max_withdrawal_amount: number;
  daily_withdrawal_limit: number;
  earnings_holding_period_days: number;
  submission_review_period_hours: number;
  [key: string]: unknown;
}

/** Admin lists return raw documents; we only rely on a few fields and render the rest defensively. */
export type Doc = Record<string, unknown> & { id: string };

export interface CampaignAnalytics {
  campaign_id: string;
  views_over_time: SeriesPoint[];
  spend_over_time: SeriesPoint[];
  totals: {
    budget: number;
    funded: number;
    spent: number;
    remaining_budget: number;
    views: number;
    creators: number;
    submissions: number;
    approved_submissions: number;
    cost_per_1000_views: number | null;
  };
}
