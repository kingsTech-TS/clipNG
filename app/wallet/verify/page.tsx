import { Suspense } from "react";
import { DotLoader } from "@/components/ui/feedback";
import { VerifyPayment } from "./verify-payment";

export default function VerifyPaymentPage() {
  return (
    <Suspense fallback={<DotLoader label="Checking your payment" />}>
      <VerifyPayment />
    </Suspense>
  );
}
