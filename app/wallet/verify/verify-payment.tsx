"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { celebrate } from "@/components/motion/confetti";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DotLoader, ErrorState } from "@/components/ui/feedback";
import { api } from "@/lib/api/client";
import { formatNaira } from "@/lib/money";

interface Verified {
  reference: string;
  status: string;
  amount: number | null;
  credited: boolean;
}

const MAX_POLLS = 10;

/** Paystack sends the user back with ?reference=…; the server re-verifies with Paystack (never trust the redirect). */
export function VerifyPayment() {
  const search = useSearchParams();
  const reference = (search.get("reference") ?? search.get("trxref") ?? "").slice(0, 64);
  const queryClient = useQueryClient();
  const cheered = useRef(false);
  const [slow, setSlow] = useState(false);

  // After ~30s of "pending", tell the user they can leave: the webhook will credit the wallet.
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), MAX_POLLS * 3000);
    return () => clearTimeout(t);
  }, []);

  const q = useQuery({
    queryKey: ["payment-verify", reference],
    enabled: Boolean(reference),
    queryFn: () => api<Verified>(`/payments/verify/${encodeURIComponent(reference)}`),
    refetchInterval: (query) => {
      const d = query.state.data;
      return d && d.status !== "successful" && d.status !== "failed" && query.state.dataUpdateCount < MAX_POLLS ? 3000 : false;
    },
  });

  useEffect(() => {
    if (q.data?.status === "successful" && !cheered.current) {
      cheered.current = true;
      celebrate();
      sessionStorage.removeItem("clipng-last-deposit");
      void queryClient.invalidateQueries({ queryKey: ["wallet"] });
      void queryClient.invalidateQueries({ queryKey: ["transactions"] });
      void queryClient.invalidateQueries({ queryKey: ["advertiser"] });
    }
  }, [q.data, queryClient]);

  if (!reference) {
    return (
      <Card className="mx-auto max-w-md">
        <p className="text-lg font-extrabold">No payment to check</p>
        <ButtonLink href="/wallet" variant="dark" className="mt-5">Back to wallet</ButtonLink>
      </Card>
    );
  }
  if (q.isPending) return <DotLoader label="Checking your payment" />;
  if (q.error) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;

  const d = q.data;
  const success = d.status === "successful";
  const failed = d.status === "failed" || d.status === "abandoned";
  return (
    <Card tone={success ? "coral" : "cream"} className="mx-auto max-w-md text-center">
      <p className="text-sm font-semibold opacity-70">{success ? "Payment confirmed" : failed ? "Payment didn't go through" : "Still waiting for Paystack"}</p>
      {d.amount != null && <p className="mt-2 text-4xl font-extrabold sm:text-5xl tracking-tight">{formatNaira(d.amount)}</p>}
      <p className="mt-3 text-sm opacity-75">
        {success
          ? "Your wallet has been credited."
          : failed
            ? "You weren't charged. You can try again."
            : slow
              ? "This is taking longer than usual. We'll credit your wallet automatically when Paystack confirms; you can leave this page."
              : "Hold on, we're confirming with Paystack."}
      </p>
      <p className="mt-2 font-mono text-xs opacity-50">Ref: {d.reference}</p>
      <div className="mt-6 flex justify-center gap-2">
        <ButtonLink href="/wallet" variant="dark">Go to wallet</ButtonLink>
        {failed && <ButtonLink href="/wallet/top-up" variant="secondary">Try again</ButtonLink>}
        {success && <ButtonLink href="/advertiser/campaigns" variant="secondary">Fund a campaign</ButtonLink>}
      </div>
    </Card>
  );
}
