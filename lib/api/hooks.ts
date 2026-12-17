"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { api, type RequestOptions } from "./client";
import type {
  AdminDashboard,
  AdvertiserAnalytics,
  AdvertiserDashboard,
  AdvertiserProfile,
  Application,
  Bank,
  Campaign,
  CampaignAnalytics,
  CampaignCard,
  CreatorAnalytics,
  CreatorDashboard,
  CreatorProfile,
  Doc,
  EarningsPage,
  MyCampaign,
  NotificationPage,
  Page,
  PlatformSettings,
  Recipient,
  Submission,
  SubmissionDetail,
  Transaction,
  Wallet,
  Withdrawal,
} from "./types";

/** Query keys in one place so mutations invalidate the right things (implement.md §4.2). */
export const keys = {
  me: ["me"] as const,
  wallet: ["wallet"] as const,
  transactions: (scope: string, filters?: object) => ["transactions", scope, filters ?? {}] as const,
  notifications: ["notifications"] as const,
  creatorDashboard: ["creator", "dashboard"] as const,
  creatorProfile: ["creator", "profile"] as const,
  creatorCampaigns: (status?: string) => ["creator", "campaigns", status ?? "all"] as const,
  creatorEarnings: ["creator", "earnings"] as const,
  creatorAnalytics: (preset: string) => ["creator", "analytics", preset] as const,
  submissions: (filters?: object) => ["submissions", filters ?? {}] as const,
  submission: (id: string) => ["submission", id] as const,
  campaign: (id: string) => ["campaign", id] as const,
  advertiserDashboard: ["advertiser", "dashboard"] as const,
  advertiserProfile: ["advertiser", "profile"] as const,
  advertiserCampaigns: (status?: string) => ["advertiser", "campaigns", status ?? "all"] as const,
  advertiserCampaign: (id: string) => ["advertiser", "campaign", id] as const,
  applications: (id: string, status?: string) => ["advertiser", "campaign", id, "applications", status ?? "all"] as const,
  campaignSubmissions: (id: string, status?: string) => ["advertiser", "campaign", id, "submissions", status ?? "all"] as const,
  campaignAnalytics: (id: string, preset: string) => ["campaign-analytics", id, preset] as const,
  advertiserAnalytics: (preset: string) => ["advertiser", "analytics", preset] as const,
  recipient: ["withdrawals", "recipient"] as const,
  withdrawals: ["withdrawals"] as const,
  withdrawal: (id: string) => ["withdrawal", id] as const,
  banks: ["banks"] as const,
  admin: (...parts: unknown[]) => ["admin", ...parts] as const,
};

/* ------------------------------------------------------------------ shared */

export const useWallet = () => useQuery({ queryKey: keys.wallet, queryFn: () => api<Wallet>("/wallets/me") });

/** Cursor-paged list (implement.md §1.1: cursor for long feeds). */
export function useCursorList<T>(queryKey: QueryKey, path: string, query: RequestOptions["query"] = {}, limit = 20) {
  return useInfiniteQuery({
    queryKey,
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => api<Page<T>>(path, { query: { ...query, limit, cursor: pageParam ?? undefined } }),
    getNextPageParam: (last) => last.pagination.next_cursor,
  });
}

export const useNotifications = () =>
  useQuery({
    queryKey: keys.notifications,
    queryFn: () => api<NotificationPage>("/notifications", { query: { limit: 20 } }),
    refetchInterval: () => (typeof document !== "undefined" && document.visibilityState === "visible" ? 60_000 : false),
  });

export function useMarkNotifications() {
  const qc = useQueryClient();
  const done = () => qc.invalidateQueries({ queryKey: keys.notifications });
  return {
    markOne: useMutation({ mutationFn: (id: string) => api(`/notifications/${id}/read`, { method: "PATCH" }), onSuccess: done }),
    markAll: useMutation({ mutationFn: () => api("/notifications/read-all", { method: "POST" }), onSuccess: done }),
  };
}

export const useCampaign = (id: string) =>
  useQuery({ queryKey: keys.campaign(id), queryFn: () => api<Campaign>(`/campaigns/${id}`), enabled: Boolean(id) });

export const useBanks = () =>
  useQuery({ queryKey: keys.banks, queryFn: () => api<Bank[]>("/payments/banks"), staleTime: 24 * 3_600_000 });

/* ------------------------------------------------------------------ creator */

export const useCreatorDashboard = () =>
  useQuery({ queryKey: keys.creatorDashboard, queryFn: () => api<CreatorDashboard>("/creators/dashboard") });

export const useCreatorProfile = () =>
  useQuery({ queryKey: keys.creatorProfile, queryFn: () => api<CreatorProfile>("/creators/profile") });

export const useCreatorCampaigns = (status?: string) =>
  useQuery({
    queryKey: keys.creatorCampaigns(status),
    queryFn: () => api<Page<MyCampaign>>("/creators/campaigns", { query: { status, limit: 50 } }),
  });

export const useCreatorEarnings = () =>
  useQuery({ queryKey: keys.creatorEarnings, queryFn: () => api<EarningsPage>("/creators/earnings", { query: { limit: 50 } }) });

export const useCreatorAnalytics = (preset: string) =>
  useQuery({ queryKey: keys.creatorAnalytics(preset), queryFn: () => api<CreatorAnalytics>("/creators/analytics", { query: { preset } }) });

export const useMySubmissions = (status?: string, campaignId?: string) =>
  useQuery({
    queryKey: keys.submissions({ status, campaignId }),
    queryFn: () => api<Page<Submission>>("/submissions/my-submissions", { query: { status, campaign_id: campaignId, limit: 50 } }),
  });

export const useSubmission = (id: string) =>
  useQuery({ queryKey: keys.submission(id), queryFn: () => api<SubmissionDetail>(`/submissions/${id}`), enabled: Boolean(id) });

export function useApply(campaignId: string) {
  const qc = useQueryClient();
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: keys.campaign(campaignId) });
    qc.invalidateQueries({ queryKey: ["creator"] });
  };
  return {
    join: useMutation({ mutationFn: () => api<Application>(`/campaigns/${campaignId}/apply`, { method: "POST" }), onSuccess: invalidate }),
    leave: useMutation({ mutationFn: () => api(`/campaigns/${campaignId}/apply`, { method: "DELETE" }), onSuccess: invalidate }),
  };
}

/* ------------------------------------------------------------------ advertiser */

export const useAdvertiserDashboard = () =>
  useQuery({ queryKey: keys.advertiserDashboard, queryFn: () => api<AdvertiserDashboard>("/advertisers/dashboard") });

export const useAdvertiserProfile = () =>
  useQuery({ queryKey: keys.advertiserProfile, queryFn: () => api<AdvertiserProfile>("/advertisers/profile") });

export const useAdvertiserCampaigns = (status?: string) =>
  useQuery({
    queryKey: keys.advertiserCampaigns(status),
    queryFn: () => api<Page<Campaign>>("/advertisers/campaigns", { query: { status, limit: 50 } }),
  });

export const useAdvertiserCampaign = (id: string) =>
  useQuery({ queryKey: keys.advertiserCampaign(id), queryFn: () => api<Campaign>(`/advertisers/campaigns/${id}`), enabled: Boolean(id) });

export const useApplications = (id: string, status?: string) =>
  useQuery({
    queryKey: keys.applications(id, status),
    queryFn: () => api<Page<Application>>(`/advertisers/campaigns/${id}/applications`, { query: { status, limit: 50 } }),
  });

export const useCampaignSubmissions = (id: string, status?: string) =>
  useQuery({
    queryKey: keys.campaignSubmissions(id, status),
    queryFn: () => api<Page<Submission>>(`/advertisers/campaigns/${id}/submissions`, { query: { status, limit: 50 } }),
  });

export const useCampaignAnalytics = (id: string, preset: string) =>
  useQuery({
    queryKey: keys.campaignAnalytics(id, preset),
    queryFn: () => api<CampaignAnalytics>(`/analytics/campaigns/${id}`, { query: { preset } }),
  });

export const useAdvertiserAnalytics = (preset: string) =>
  useQuery({ queryKey: keys.advertiserAnalytics(preset), queryFn: () => api<AdvertiserAnalytics>("/advertisers/analytics", { query: { preset } }) });

/* ------------------------------------------------------------------ withdrawals */

export const useRecipient = () => useQuery({ queryKey: keys.recipient, queryFn: () => api<Recipient | null>("/withdrawals/recipient") });

export const useWithdrawals = () =>
  useQuery({ queryKey: keys.withdrawals, queryFn: () => api<Page<Withdrawal>>("/withdrawals", { query: { limit: 20 } }) });

export const useWithdrawal = (id: string) =>
  useQuery({
    queryKey: keys.withdrawal(id),
    queryFn: () => api<Withdrawal>(`/withdrawals/${id}`),
    // Poll while the transfer is open.
    refetchInterval: (q) => (q.state.data && ["pending", "processing"].includes(q.state.data.status) ? 5_000 : false),
  });

/* ------------------------------------------------------------------ admin */

export const useAdminDashboard = () => useQuery({ queryKey: keys.admin("dashboard"), queryFn: () => api<AdminDashboard>("/admin/dashboard") });

export function useAdminList(resource: string, query: RequestOptions["query"] = {}) {
  return useQuery({
    queryKey: keys.admin(resource, query),
    queryFn: () => api<Page<Doc>>(`/admin/${resource}`, { query: { limit: 50, ...query } }),
  });
}

export const usePlatformSettings = () =>
  useQuery({ queryKey: keys.admin("platform-settings"), queryFn: () => api<PlatformSettings>("/admin/platform-settings") });

export type { CampaignCard, Transaction };
