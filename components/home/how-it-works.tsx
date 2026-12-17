"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Tabs } from "@/components/ui/tabs";

const STEPS = {
  creators: [
    { title: "Link your socials", body: "Connect TikTok, Instagram, YouTube, Facebook or X so we can verify your views through the official APIs." },
    { title: "Join a campaign", body: "Pick a brand you like. Every campaign shows the payout per 1,000 views up front." },
    { title: "Post and submit", body: "Make your video, post it, and paste the link. We track verified views automatically." },
    { title: "Withdraw to your bank", body: "Earnings clear after a short holding period. Withdraw to any Nigerian bank account." },
  ],
  brands: [
    { title: "Fund your wallet", body: "Top up in naira with Paystack. Every kobo is tracked in a double-entry ledger." },
    { title: "Create a campaign", body: "Set your budget, payout per 1,000 views, platforms and rules. We review it before it goes live." },
    { title: "Approve creators", body: "Let anyone join, or hand-pick the creators who apply." },
    { title: "Pay for verified views only", body: "Views are checked through platform APIs, anomalies are flagged, and unspent budget is refunded." },
  ],
} as const;

type Audience = keyof typeof STEPS;

export function HowItWorks() {
  const [audience, setAudience] = useState<Audience>("creators");
  return (
    <section className="mx-auto max-w-6xl px-6 py-20" aria-labelledby="how-title">
      <span id="creators" className="relative -top-24 block" aria-hidden="true" />
      <span id="brands" className="relative -top-24 block" aria-hidden="true" />
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-coral-500">How it works</p>
          <h2 id="how-title" className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">
            Four steps. No guesswork.
          </h2>
        </div>
        <Tabs
          value={audience}
          onChange={setAudience}
          items={[
            { value: "creators", label: "For creators" },
            { value: "brands", label: "For brands" },
          ]}
        />
      </div>
      <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AnimatePresence mode="popLayout">
          {STEPS[audience].map((step, i) => (
            <motion.div
              key={`${audience}-${i}`}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
              className={`flex flex-col gap-6 rounded-[28px] p-6 ${i === 3 ?"bg-coral-500 text-navy-900" : i % 2 ? "bg-cream-200 text-navy-900" : "bg-cream-100 text-navy-900"}`}
            >
              <span className="flex size-12 items-center justify-center rounded-full bg-navy-900 text-lg font-extrabold text-cream-100">{i + 1}</span>
              <div>
                <h3 className="text-xl font-extrabold">{step.title}</h3>
                <p className="mt-2 text-sm opacity-75">{step.body}</p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </section>
  );
}
