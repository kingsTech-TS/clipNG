"use client";

import Link from "next/link";
import { PageHeader } from "@/components/app/app-shell";
import { ListCard, LoadMore, TransactionRow } from "@/components/app/rows";
import { StatusBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, SectionHeader, StatCard } from "@/components/ui/card";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/feedback";
import { ArrowRightIcon, BankIcon, PlusIcon, WalletIcon } from "@/components/ui/icons";
import { keys, useCursorList, useRecipient, useWallet, useWithdrawals } from "@/lib/api/hooks";
import type { Transaction } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/auth-provider";
import { formatDateTime } from "@/lib/format";
import { formatNaira } from "@/lib/money";

export default function WalletPage() {
  const { user } = useAuth();
  const creator = user?.role === "creator";
  const wallet = useWallet();
  const tx = useCursorList<Transaction>(keys.transactions("wallet"), "/wallets/me/transactions");

  return (
    <>
      <PageHeader
        title="Wallet"
        subtitle={creator ? "Your earnings and payouts. Every movement is recorded in the ledger." : "Fund your wallet, then move money into campaign budgets."}
        action={
          creator ? (
            <ButtonLink href="/wallet/withdraw" icon={<ArrowRightIcon size={16} />}>Withdraw</ButtonLink>
          ) : (
            <ButtonLink href="/wallet/top-up" icon={<PlusIcon size={16} />}>Add money</ButtonLink>
          )
        }
      />
      {wallet.isPending ? (
        <Skeleton className="h-48 rounded-[28px]" />
      ) : wallet.error ? (
        <ErrorState error={wallet.error} onRetry={() => wallet.refetch()} />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <StatCard big tone="coral" className="md:col-span-1 md:row-span-2" label="Available" value={wallet.data.available_balance} format="naira" icon={<WalletIcon size={18} />} />
          {creator ? (
            <>
              <StatCard index={1} label="Pending (holding period)" value={wallet.data.pending_balance} format="naira" />
              <StatCard index={2} label="Locked in withdrawals" value={wallet.data.locked_balance} format="naira" />
              <StatCard index={3} tone="sand" label="Total earned" value={wallet.data.total_earned} format="naira" />
              <StatCard index={4} tone="sand" label="Total withdrawn" value={wallet.data.total_withdrawn} format="naira" />
            </>
          ) : (
            <>
              <StatCard index={1} label="Total deposited" value={wallet.data.total_deposited} format="naira" />
              <StatCard index={2} tone="sand" label="Locked" value={wallet.data.locked_balance} format="naira" />
            </>
          )}
        </div>
      )}

      {creator && <CreatorPayouts />}

      <SectionHeader title="Transactions" className="mt-8" />
      {tx.isPending ? (
        <Skeleton className="h-72 rounded-[28px]" />
      ) : tx.error ? (
        <ErrorState error={tx.error} onRetry={() => tx.refetch()} />
      ) : tx.data.pages[0].items.length === 0 ? (
        <EmptyState className="bg-navy-800" title="No transactions yet" />
      ) : (
        <>
          <ListCard>
            {tx.data.pages.flatMap((p) => p.items).map((t) => (
              <TransactionRow key={t.id} t={t} />
            ))}
          </ListCard>
          <LoadMore hasNext={tx.hasNextPage} loading={tx.isFetchingNextPage} onClick={() => tx.fetchNextPage()} />
        </>
      )}
    </>
  );
}

function CreatorPayouts() {
  const recipient = useRecipient();
  const withdrawals = useWithdrawals();
  return (
    <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
      <Card tone="sand" className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold opacity-70">Payout account</p>
          <BankIcon size={20} />
        </div>
        {recipient.isPending ? (
          <Skeleton className="h-12" />
        ) : recipient.data ? (
          <div>
            <p className="text-xl font-extrabold">{recipient.data.account_name}</p>
            <p className="text-sm opacity-70">
              {recipient.data.bank_name ?? recipient.data.bank_code} · {recipient.data.account_number_masked}
            </p>
          </div>
        ) : (
          <p className="text-sm">Add the bank account you want to be paid into. The name must match your clipNG name.</p>
        )}
        <ButtonLink href="/wallet/bank-account" variant="dark" size="sm" className="self-start">
          {recipient.data ? "Change account" : "Add bank account"}
        </ButtonLink>
      </Card>
      <Card>
        <SectionHeader title="Withdrawals" />
        {withdrawals.isPending ? (
          <Skeleton className="h-24" />
        ) : !withdrawals.data?.items.length ? (
          <p className="text-sm opacity-70">No withdrawals yet.</p>
        ) : (
          <ul className="divide-y divide-navy-900/[0.08]">
            {withdrawals.data.items.slice(0, 5).map((w) => (
              <li key={w.id}>
                <Link href={`/wallet/withdrawals/${w.id}`} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="tabular font-extrabold">{formatNaira(w.amount)}</p>
                    <p className="text-xs opacity-60">{formatDateTime(w.requested_at)}</p>
                  </div>
                  <StatusBadge kind="withdrawal" value={w.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
