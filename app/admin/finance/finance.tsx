"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ActionModal } from "@/components/app/action-modal";
import { PageHeader } from "@/components/app/app-shell";
import { ListCard, TransactionRow } from "@/components/app/rows";
import { TrendChart } from "@/components/charts/charts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, SectionHeader } from "@/components/ui/card";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Field, Input, MoneyInput } from "@/components/ui/form";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api/client";
import { useAdminList, usePlatformSettings } from "@/lib/api/hooks";
import type { PlatformSettings, SeriesPoint, Transaction } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/auth-provider";
import { RANGE_PRESETS, type RangePreset } from "@/lib/constants";
import { formatDateTime, formatInt } from "@/lib/format";
import { formatNaira, formatNairaCompact } from "@/lib/money";
import { TRANSACTION_TYPE_LABEL, humanize } from "@/lib/status";

const TABS = [
  { value: "transactions", label: "Transactions" },
  { value: "reports", label: "Reports" },
  { value: "webhooks", label: "Webhooks" },
  { value: "settings", label: "Settings" },
] as const;
type Tab = (typeof TABS)[number]["value"];

export function Finance() {
  const [tab, setTab] = useState<Tab>("transactions");
  return (
    <>
      <PageHeader title="Finance" subtitle="Ledger-backed money movements, revenue and platform settings." />
      <Tabs value={tab} onChange={setTab} items={TABS} className="mb-5" />
      {tab === "transactions" && <Transactions />}
      {tab === "reports" && <Reports />}
      {tab === "webhooks" && <Webhooks />}
      {tab === "settings" && <Settings />}
    </>
  );
}

function Transactions() {
  const user = useSearchParams().get("user");
  const [type, setType] = useState("");
  const { data, error, isPending, refetch } = useAdminList("transactions", { type: type || undefined, user_id: user && /^[a-f0-9]{24}$/.test(user) ? user : undefined });
  const items = (data?.items ?? []) as unknown as Transaction[];
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <select aria-label="Transaction type" value={type} onChange={(e) => setType(e.target.value)} className="h-10 rounded-full bg-cream-100 px-4 text-sm font-semibold text-navy-900">
          <option value="">All types</option>
          {Object.entries(TRANSACTION_TYPE_LABEL).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        {user && <Badge tone="info">Filtered to one user</Badge>}
      </div>
      {isPending ? <Skeleton className="h-80 rounded-[28px]" /> : error ? <ErrorState error={error} onRetry={() => refetch()} /> : items.length === 0 ? <EmptyState className="bg-navy-800" title="No transactions" /> : (
        <ListCard>{items.map((t) => <TransactionRow key={t.id} t={t} />)}</ListCard>
      )}
    </>
  );
}

interface Report {
  transactions: { type: string; status: string; total: number; count: number }[];
  ledger_movements: { kind: string; total: number; count: number }[];
  revenue: { total: number; daily: SeriesPoint[] };
  platform_accounts: { code: string; balance: number; currency: string }[];
}

function Reports() {
  const { user } = useAuth();
  const [preset, setPreset] = useState<RangePreset>("30d");
  const q = useQuery({ queryKey: ["admin", "financial-reports", preset], queryFn: () => api<Report>("/admin/financial-reports", { query: { preset } }) });
  const health = useQuery({
    queryKey: ["admin", "ledger-health"],
    enabled: user?.role === "super_admin",
    queryFn: () => api<{ healthy: boolean; drift: unknown[] }>("/admin/ledger/health"),
  });
  return (
    <>
      <Tabs value={preset} onChange={setPreset} items={RANGE_PRESETS} size="sm" className="mb-4" />
      {q.isPending ? <Skeleton className="h-80 rounded-[28px]" /> : q.error ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="lg:col-span-2">
            <SectionHeader title={`Revenue · ${formatNaira(q.data.revenue.total)}`} />
            <TrendChart data={q.data.revenue.daily} label="Revenue" format={formatNairaCompact} />
          </Card>
          <Card>
            <SectionHeader title="Transactions by type" />
            <Table head={["Type", "Status", "Count", "Total"]} rows={q.data.transactions.map((r) => [TRANSACTION_TYPE_LABEL[r.type] ?? humanize(r.type), humanize(r.status), formatInt(r.count), formatNaira(r.total)])} />
          </Card>
          <Card>
            <SectionHeader title="Platform accounts" action={user?.role === "super_admin" && health.data ? <Badge tone={health.data.healthy ? "success" : "danger"}>{health.data.healthy ? "Ledger healthy" : `${health.data.drift.length} drifting`}</Badge> : undefined} />
            <Table head={["Account", "Balance"]} rows={q.data.platform_accounts.map((a) => [a.code, formatNaira(a.balance)])} />
            <SectionHeader title="Ledger movements" className="mt-6" />
            <Table head={["Kind", "Count", "Total"]} rows={q.data.ledger_movements.map((m) => [humanize(m.kind), formatInt(m.count), formatNaira(m.total)])} />
          </Card>
        </div>
      )}
    </>
  );
}

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  if (!rows.length) return <p className="text-sm opacity-60">Nothing in this period.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-xs opacity-60"><tr>{head.map((h, i) => <th key={h} className={`py-2 pr-3 font-semibold ${i === head.length - 1 ?"text-right" : ""}`}>{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-navy-900/[0.08]">
          {rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={`tabular py-2.5 pr-3 ${j === r.length - 1 ?"text-right font-bold" : ""}`}>{c}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}

function Webhooks() {
  const [status, setStatus] = useState<"all" | "failed" | "processed" | "received">("all");
  const { data, error, isPending, refetch } = useAdminList("webhooks", { status: status === "all" ? undefined : status });
  return (
    <>
      <Tabs value={status} onChange={setStatus} size="sm" className="mb-4" items={[{ value: "all", label: "All" }, { value: "failed", label: "Failed" }, { value: "received", label: "Received" }, { value: "processed", label: "Processed" }]} />
      {isPending ? <Skeleton className="h-60 rounded-[28px]" /> : error ? <ErrorState error={error} onRetry={() => refetch()} /> : !data.items.length ? <EmptyState className="bg-navy-800" title="No webhook events" /> : (
        <ListCard>
          {data.items.map((w) => (
            <li key={w.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
              <span className="font-bold">{String(w.event ?? w.event_type ?? "event")}</span>
              <span className="font-mono text-xs opacity-60">{String(w.reference ?? "")}</span>
              <span className="ml-auto text-xs opacity-60">{formatDateTime(typeof w.received_at === "string" ? w.received_at : null)}</span>
              <Badge tone={w.status === "failed" ? "danger" : w.status === "processed" ? "success" : "neutral"}>{humanize(String(w.status ?? ""))}</Badge>
              {typeof w.error === "string" && <p className="w-full text-xs opacity-70">{w.error}</p>}
            </li>
          ))}
        </ListCard>
      )}
    </>
  );
}

const MONEY_FIELDS = ["withdrawal_fee_flat", "min_withdrawal_amount", "max_withdrawal_amount", "daily_withdrawal_limit"] as const;
const INT_FIELDS = [
  ["platform_fee_bps", "Platform fee (basis points, 100 = 1%)"],
  ["earnings_holding_period_days", "Earnings holding period (days)"],
  ["submission_review_period_hours", "Submission review period (hours)"],
] as const;

function Settings() {
  const { user } = useAuth();
  const superAdmin = user?.role === "super_admin";
  const { data, error, isPending, refetch } = usePlatformSettings();
  const [edit, setEdit] = useState<Partial<PlatformSettings>>({});
  const [confirm, setConfirm] = useState(false);
  const qc = useQueryClient();
  const toast = useToast();

  if (isPending) return <Skeleton className="h-80 rounded-[28px]" />;
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  const value = { ...data, ...edit };
  const changes = Object.fromEntries(Object.entries(edit).filter(([k, v]) => v !== data[k]));

  return (
    <Card className="max-w-2xl">
      {!superAdmin && <p className="mb-4 rounded-[16px] bg-navy-900/[0.06] p-3 text-sm">Only a super admin can change these.</p>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {INT_FIELDS.map(([k, label]) => (
          <Field key={k} label={label}>
            {(p) => <Input {...p} inputMode="numeric" disabled={!superAdmin} value={String(value[k] ?? "")} onChange={(e) => setEdit((s) => ({ ...s, [k]: Number(e.target.value.replace(/\D/g, "") || 0) }))} />}
          </Field>
        ))}
        {MONEY_FIELDS.map((k) => (
          <Field key={k} label={humanize(k)}>
            {(p) => <MoneyInput {...p} disabled={!superAdmin} valueKobo={value[k] ?? null} onChangeKobo={(v) => v != null && setEdit((s) => ({ ...s, [k]: v }))} />}
          </Field>
        ))}
      </div>
      {superAdmin && (
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setEdit({})} disabled={!Object.keys(changes).length}>Reset</Button>
          <Button onClick={() => setConfirm(true)} disabled={!Object.keys(changes).length}>Save {Object.keys(changes).length || ""} change{Object.keys(changes).length === 1 ? "" : "s"}</Button>
        </div>
      )}
      <ActionModal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Change platform settings"
        description={<ul className="list-disc pl-5">{Object.entries(changes).map(([k, v]) => <li key={k}>{humanize(k)}: {String(data[k])} → <strong>{String(v)}</strong></li>)}</ul>}
        reasonMin={10}
        requirePassword
        onSubmit={async ({ reason, password }) => {
          await api("/admin/platform-settings", { method: "PATCH", body: { ...changes, reason }, confirmPassword: password });
          toast.success("Settings updated");
          setEdit({});
          void qc.invalidateQueries({ queryKey: ["admin", "platform-settings"] });
        }}
      />
    </Card>
  );
}
