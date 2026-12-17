"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { PageHeader } from "@/components/app/app-shell";
import { Facts } from "@/components/app/rows";
import { celebrate } from "@/components/motion/confetti";
import { HoldButton } from "@/components/motion/hold-button";
import { StatusBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ErrorState, Skeleton } from "@/components/ui/feedback";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/errors";
import { keys, useWithdrawal } from "@/lib/api/hooks";
import { cn, formatDateTime } from "@/lib/format";
import { formatNaira } from "@/lib/money";

const STEPS = ["pending", "processing", "successful"] as const;

export default function WithdrawalPage() {
  const { id } = useParams<{ id: string }>();
  const { data: w, error, isPending, refetch } = useWithdrawal(id);
  const queryClient = useQueryClient();
  const toast = useToast();
  const prev = useRef<string | null>(null);

  useEffect(() => {
    if (!w) return;
    if (prev.current && prev.current !== "successful" && w.status === "successful") celebrate();
    prev.current = w.status;
  }, [w]);

  if (isPending) return <Skeleton className="mx-auto h-96 max-w-lg rounded-[28px]" />;
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;

  const stepIndex = STEPS.indexOf(w.status as (typeof STEPS)[number]);
  const failed = stepIndex === -1;

  return (
    <>
      <PageHeader title="Withdrawal" back={{ href: "/wallet", label: "Wallet" }} />
      <Card className="mx-auto flex max-w-lg flex-col gap-5">
        <div className="flex flex-wrap-reverse items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold opacity-70">You receive</p>
            <p className="text-4xl font-extrabold tracking-tight sm:text-5xl">{formatNaira(w.net_amount)}</p>
          </div>
          <StatusBadge kind="withdrawal" value={w.status} />
        </div>
        {!failed && (
          <ol className="flex items-center gap-2" aria-label="Progress">
            {STEPS.map((s, i) => (
              <li key={s} className="flex flex-1 flex-col gap-1.5">
                <span className={cn("h-2 rounded-full", i <= stepIndex ? "bg-coral-500" : "bg-navy-900/10", i === stepIndex && s !== "successful" && "animate-pulse")} />
                <span className={cn("text-xs font-semibold", i <= stepIndex ? "opacity-100" : "opacity-50")}>{s === "pending" ? "Requested" : s === "processing" ? "Sending" : "Paid"}</span>
              </li>
            ))}
          </ol>
        )}
        {w.requires_review && w.status === "pending" && <p className="rounded-[18px] bg-navy-900/[0.06] p-3 text-sm">This withdrawal is being reviewed by our team before it&apos;s sent. That usually takes less than a day.</p>}
        {w.failure_reason && <p className="rounded-[18px] bg-navy-900/[0.06] p-3 text-sm"><strong>Reason:</strong> {w.failure_reason}</p>}
        <Facts
          items={[
            ["Amount", formatNaira(w.amount)],
            ["Fee", formatNaira(w.fee_amount)],
            ["To", `${w.account_name ?? ""} · ${w.bank_name ?? ""} ••${w.account_last4 ?? ""}`],
            ["Requested", formatDateTime(w.requested_at)],
            ["Processed", formatDateTime(w.processed_at)],
            ["Reference", <span key="ref" className="break-all font-mono text-xs">{w.transfer_reference}</span>],
          ]}
        />
        {w.status === "pending" && (
          <HoldButton
            className="self-start"
            onConfirm={async () => {
              try {
                await api(`/withdrawals/${w.id}/cancel`, { method: "POST" });
                toast.success("Withdrawal cancelled. The money is back in your balance.");
                void queryClient.invalidateQueries({ queryKey: keys.withdrawal(w.id) });
                void queryClient.invalidateQueries({ queryKey: ["wallet"] });
                void queryClient.invalidateQueries({ queryKey: ["withdrawals"] });
              } catch (err) {
                toast.error(errorMessage(err));
              }
            }}
          >
            Hold to cancel
          </HoldButton>
        )}
      </Card>
    </>
  );
}
