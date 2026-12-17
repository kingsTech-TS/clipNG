"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/app/app-shell";
import { SlideToConfirm } from "@/components/motion/slide-to-confirm";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { Field, MoneyInput } from "@/components/ui/form";
import { BankIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/errors";
import { useRecipient, useWallet } from "@/lib/api/hooks";
import type { Withdrawal } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/auth-provider";
import { formatNaira } from "@/lib/money";

export default function WithdrawPage() {
  const { user } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const wallet = useWallet();
  const recipient = useRecipient();
  const [amount, setAmount] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  if (user && user.role !== "creator") {
    return <PageHeader title="Withdraw" subtitle="Withdrawals are for creators only." back={{ href: "/wallet", label: "Wallet" }} />;
  }
  if (wallet.isPending || recipient.isPending) return <Skeleton className="mx-auto h-96 max-w-lg rounded-[28px]" />;
  if (wallet.error) return <ErrorState error={wallet.error} onRetry={() => wallet.refetch()} />;

  const available = wallet.data.available_balance;
  const tooMuch = amount != null && amount > available;

  return (
    <>
      <PageHeader title="Withdraw" subtitle="A small transfer fee is taken from the amount. Large or unusual withdrawals may be reviewed first." back={{ href: "/wallet", label: "Wallet" }} />
      {!user?.email_verified && (
        <p className="mx-auto mb-4 max-w-lg rounded-[18px] bg-coral-500 px-4 py-3 text-sm font-semibold text-navy-900">Verify your email before withdrawing.</p>
      )}
      {!recipient.data ? (
        <EmptyState className="mx-auto max-w-lg bg-navy-800" title="Add a payout account first" body="Tell us where to send your money." action={<ButtonLink href="/wallet/bank-account">Add bank account</ButtonLink>} />
      ) : (
        <Card className="mx-auto flex max-w-lg flex-col gap-5">
          <div>
            <p className="text-sm font-semibold opacity-70">Available</p>
            <p className="text-4xl font-extrabold sm:text-5xl tracking-tight">{formatNaira(available)}</p>
          </div>
          <Field label="Amount to withdraw" error={tooMuch ? "That's more than your available balance." : undefined}>
            {(p) => <MoneyInput {...p} valueKobo={amount} onChangeKobo={setAmount} />}
          </Field>
          <div className="flex gap-2">
            {[0.25, 0.5, 1].map((f) => (
              <button key={f} type="button" onClick={() => setAmount(Math.floor(available * f))} className="rounded-full bg-navy-900/[0.07] px-4 py-2 text-sm font-bold hover:bg-navy-900/[0.12]">
                {f === 1 ? "All" : `${f * 100}%`}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 rounded-[20px] bg-navy-900/[0.06] p-4">
            <span className="flex size-10 items-center justify-center rounded-full bg-navy-900 text-cream-100">
              <BankIcon size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{recipient.data.account_name}</p>
              <p className="text-xs opacity-60">
                {recipient.data.bank_name} · {recipient.data.account_number_masked}
              </p>
            </div>
            <ButtonLink href="/wallet/bank-account" variant="ghost" size="sm">
              Change
            </ButtonLink>
          </div>
          <SlideToConfirm
            label={amount ? `Slide to withdraw ${formatNaira(amount)}` : "Enter an amount"}
            disabled={!amount || amount <= 0 || tooMuch || !user?.email_verified}
            loading={busy}
            onConfirm={async () => {
              if (!amount) return;
              setBusy(true);
              try {
                const w = await api<Withdrawal>("/withdrawals/request", { method: "POST", body: { amount, currency: "NGN" } });
                void queryClient.invalidateQueries({ queryKey: ["wallet"] });
                void queryClient.invalidateQueries({ queryKey: ["withdrawals"] });
                router.push(`/wallet/withdrawals/${w.id}`);
              } catch (err) {
                toast.error(errorMessage(err));
                setBusy(false);
              }
            }}
          />
        </Card>
      )}
    </>
  );
}
