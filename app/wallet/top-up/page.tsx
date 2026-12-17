"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/app/app-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, MoneyInput } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/errors";
import { useAuth, homeFor } from "@/lib/auth/auth-provider";
import { formatNairaWhole } from "@/lib/money";
import { useRouter } from "next/navigation";

const QUICK = [1_000_000, 2_500_000, 5_000_000, 10_000_000]; // kobo: ₦10k, ₦25k, ₦50k, ₦100k

export default function TopUpPage() {
  const { user } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [amount, setAmount] = useState<number | null>(2_500_000);
  const [busy, setBusy] = useState(false);

  // Deposits are for brands only.
  useEffect(() => {
    if (user && user.role !== "advertiser") router.replace(homeFor(user.role));
  }, [user, router]);

  return (
    <>
      <PageHeader title="Add money" subtitle="Pay securely with Paystack. Your wallet is credited once the payment is confirmed." back={{ href: "/wallet", label: "Wallet" }} />
      <Card className="mx-auto max-w-lg">
        <form
          className="flex flex-col gap-5"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!amount) return;
            setBusy(true);
            try {
              const res = await api<{ reference: string; authorization_url: string | null }>("/payments/initialize", { method: "POST", body: { amount, currency: "NGN" } });
              if (!res.authorization_url) throw new Error("Payment couldn't be started. Try again.");
              const target = new URL(res.authorization_url);
              if (target.protocol !== "https:") throw new Error("Unexpected payment address");
              sessionStorage.setItem("clipng-last-deposit", res.reference);
              window.location.assign(target.toString());
            } catch (err) {
              toast.error(errorMessage(err));
              setBusy(false);
            }
          }}
        >
          <Field label="Amount">{(p) => <MoneyInput {...p} valueKobo={amount} onChangeKobo={setAmount} required />}</Field>
          <div className="flex flex-wrap gap-2">
            {QUICK.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setAmount(k)}
                aria-pressed={amount === k}
                className={`rounded-full px-4 py-2 text-sm font-bold transition-colors ${amount === k ? "bg-navy-900 text-cream-100" : "bg-navy-900/[0.07] hover:bg-navy-900/[0.12]"}`}
              >
                {formatNairaWhole(k)}
              </button>
            ))}
          </div>
          <Button type="submit" size="lg" loading={busy} disabled={!amount || amount <= 0}>
            Continue to Paystack
          </Button>
          <p className="text-center text-xs opacity-60">You&apos;ll come back here when the payment is done.</p>
        </form>
      </Card>
    </>
  );
}
