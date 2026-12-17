"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useDeferredValue, useState } from "react";
import { PageHeader } from "@/components/app/app-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/feedback";
import { Field, Input, Select } from "@/components/ui/form";
import { CheckIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api/client";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { keys, useBanks, useRecipient } from "@/lib/api/hooks";
import type { Recipient } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/auth-provider";

export default function BankAccountPage() {
  const { user } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const queryClient = useQueryClient();
  const banks = useBanks();
  const current = useRecipient();
  const [bankCode, setBankCode] = useState("");
  const [account, setAccount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Look the account up as soon as it's complete, so the creator sees whose account it is before saving.
  const lookup = useDeferredValue(`${bankCode}:${account}`);
  const [lookupBank, lookupAccount] = lookup.split(":");
  const ready = /^\d{10}$/.test(lookupAccount) && Boolean(lookupBank);
  const resolved = useQuery({
    queryKey: ["resolve-account", lookupBank, lookupAccount],
    enabled: ready,
    retry: false,
    staleTime: 10 * 60_000,
    queryFn: () => api<{ account_name: string | null }>("/payments/resolve-account", { method: "POST", body: { account_number: lookupAccount, bank_code: lookupBank } }),
  });

  if (user && user.role !== "creator") {
    return <PageHeader title="Bank account" subtitle="Payouts are for creators only." back={{ href: "/wallet", label: "Wallet" }} />;
  }

  const bankName = banks.data?.find((b) => b.code === bankCode)?.name;

  return (
    <>
      <PageHeader title="Payout account" subtitle="We pay withdrawals into this account. The account name must match the name on your clipNG profile." back={{ href: "/wallet", label: "Wallet" }} />
      <Card className="mx-auto max-w-lg">
        {current.data && (
          <p className="mb-5 rounded-[18px] bg-navy-900/[0.06] p-4 text-sm">
            Current: <strong>{current.data.account_name}</strong> · {current.data.bank_name} {current.data.account_number_masked}
          </p>
        )}
        <form
          className="flex flex-col gap-5"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError(null);
            try {
              const r = await api<Recipient>("/withdrawals/recipient", { method: "POST", body: { account_number: account, bank_code: bankCode, bank_name: bankName ?? null } });
              queryClient.setQueryData(keys.recipient, r);
              toast.success("Bank account saved");
              router.push("/wallet/withdraw");
            } catch (err) {
              setError(err instanceof ApiError && err.fieldErrors.account_number ? err.fieldErrors.account_number : errorMessage(err));
              setBusy(false);
            }
          }}
        >
          {error && <p role="alert" className="rounded-[18px] bg-coral-500 px-4 py-3 text-sm font-semibold text-navy-900">{error}</p>}
          <Field label="Bank">
            {(p) => (
              <Select {...p} required value={bankCode} onChange={(e) => setBankCode(e.target.value)} disabled={banks.isPending}>
                <option value="" disabled>
                  {banks.isPending ? "Loading banks…" : banks.error ? "Couldn't load banks" : "Choose your bank"}
                </option>
                {banks.data?.map((b) => (
                  <option key={`${b.code}-${b.name}`} value={b.code}>
                    {b.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Account number" hint="10-digit NUBAN">
            {(p) => (
              <Input
                {...p}
                required
                inputMode="numeric"
                autoComplete="off"
                maxLength={10}
                pattern="\d{10}"
                value={account}
                onChange={(e) => setAccount(e.target.value.replace(/\D/g, "").slice(0, 10))}
                className="tabular tracking-widest"
              />
            )}
          </Field>
          <div aria-live="polite" className="min-h-12">
            {ready && resolved.isFetching && (
              <p className="flex items-center gap-2 text-sm opacity-70">
                <Spinner className="size-4" /> Looking up account…
              </p>
            )}
            {ready && !resolved.isFetching && resolved.data?.account_name && (
              <p className="flex items-center gap-2 rounded-[18px] bg-navy-900 px-4 py-3 font-bold text-cream-100">
                <CheckIcon size={18} /> {resolved.data.account_name}
              </p>
            )}
            {ready && !resolved.isFetching && resolved.error && <p className="text-sm font-semibold text-coral-700">{errorMessage(resolved.error)}</p>}
          </div>
          <Button type="submit" size="lg" loading={busy} disabled={!ready || !resolved.data?.account_name || lookup !== `${bankCode}:${account}`}>
            Save account
          </Button>
        </form>
      </Card>
    </>
  );
}
