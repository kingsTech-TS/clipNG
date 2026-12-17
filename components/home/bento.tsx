"use client";

import { motion } from "motion/react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { SlideToConfirm } from "@/components/motion/slide-to-confirm";
import { PlatformIcon } from "@/components/ui/badge";
import { CheckIcon, ShieldIcon } from "@/components/ui/icons";
import { PLATFORMS } from "@/lib/constants";

const Globe = dynamic(() => import("./globe").then((m) => m.Globe), { ssr: false });

const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const },
};

/** Feature bento (implement.md §3.2 item 6). Each tile demonstrates the thing it describes. */
export function Bento() {
  const [paid, setPaid] = useState(false);
  return (
    <section className="mx-auto max-w-6xl px-6 py-20" aria-labelledby="bento-title">
      <p className="text-sm font-bold uppercase tracking-widest text-coral-500">Why clipNG</p>
      <h2 id="bento-title" className="mt-2 max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl">
        Real views. Real naira. Nothing hidden.
      </h2>
      <div className="mt-10 grid grid-cols-1 auto-rows-[minmax(220px,auto)] gap-4 md:grid-cols-6">
        <motion.div {...reveal} className="relative overflow-hidden rounded-[28px] bg-cream-100 p-6 text-navy-900 md:col-span-4">
          <ShieldIcon size={28} />
          <h3 className="mt-4 text-2xl font-extrabold">Verified views only</h3>
          <p className="mt-2 max-w-md text-sm opacity-75">
            We read views from the official platform APIs, re-check them on a schedule, and hold back anything that looks like bots.
          </p>
          <div className="mt-6 flex items-end gap-1" aria-hidden="true">
            {Array.from({ length: 36 }).map((_, i) => (
              <motion.span
                key={i}
                initial={{ scaleY: 0 }}
                whileInView={{ scaleY: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.015, duration: 0.3 }}
                className={`h-8 flex-1 origin-bottom rounded-full ${i === 23 ?"bg-coral-700" : "bg-navy-900"}`}
              />
            ))}
          </div>
          <p className="mt-2 text-xs font-semibold opacity-60">Each bar is a verification check. Coral = flagged for review.</p>
        </motion.div>

        <motion.div {...reveal} className="flex flex-col justify-between rounded-[28px] bg-coral-500 p-6 text-navy-900 md:col-span-2">
          <div>
            <h3 className="text-2xl font-extrabold">Withdraw in a swipe</h3>
            <p className="mt-2 text-sm opacity-80">To any Nigerian bank, in naira. Try it.</p>
          </div>
          {paid ? (
            <motion.p initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex h-14 items-center justify-center gap-2 rounded-full bg-navy-900 text-sm font-bold text-cream-100">
              <CheckIcon size={18} /> ₦25,000 on its way
              <button type="button" className="ml-2 underline opacity-70" onClick={() => setPaid(false)}>
                again
              </button>
            </motion.p>
          ) : (
            <SlideToConfirm label="Slide to withdraw ₦25,000" onConfirm={() => setPaid(true)} />
          )}
        </motion.div>

        <motion.div {...reveal} className="relative overflow-hidden rounded-[28px] bg-navy-800 p-6 md:col-span-2 md:row-span-2">
          <h3 className="text-2xl font-extrabold">Creators across Nigeria</h3>
          <p className="mt-2 text-sm text-cream-100/70">From Lagos to Kano. Anyone with an audience can earn.</p>
          <div className="mx-auto mt-6 max-w-[320px]">
            <Globe />
          </div>
        </motion.div>

        <motion.div {...reveal} className="rounded-[28px] bg-cream-200 p-6 text-navy-900 md:col-span-2">
          <h3 className="text-2xl font-extrabold">Every kobo in a ledger</h3>
          <p className="mt-2 text-sm opacity-75">Deposits, escrow, earnings and payouts are double-entry and auditable.</p>
          <div className="mt-5 flex h-4 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
            <span className="w-[55%] bg-navy-900" />
            <span className="w-[30%] bg-coral-700" />
            <span className="w-[15%] bg-navy-500" />
          </div>
          <div className="mt-2 flex justify-between text-xs font-semibold opacity-70">
            <span>Creators</span>
            <span>Escrow</span>
            <span>Platform</span>
          </div>
        </motion.div>

        <motion.div {...reveal} className="rounded-[28px] bg-coral-100 p-6 text-navy-900 md:col-span-2">
          <h3 className="text-2xl font-extrabold">5 platforms</h3>
          <p className="mt-2 text-sm opacity-75">Short-form video wherever your audience is.</p>
          <div className="mt-5 flex gap-2">
            {PLATFORMS.map((p, i) => (
              <motion.span
                key={p}
                initial={{ y: 12, opacity: 0 }}
                whileInView={{ y: 0, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 + i * 0.07, type: "spring", stiffness: 400, damping: 20 }}
                className="flex size-12 items-center justify-center rounded-full bg-navy-900 text-cream-100"
              >
                <PlatformIcon platform={p} size={20} />
              </motion.span>
            ))}
          </div>
        </motion.div>

        <motion.div {...reveal} className="rounded-[28px] bg-navy-950 p-6 ring-1 ring-white/10 md:col-span-4">
          <h3 className="text-2xl font-extrabold">Brands pay for reach, not promises</h3>
          <p className="mt-2 max-w-lg text-sm text-cream-100/70">
            Set a payout per 1,000 views and a budget. Funds sit in escrow and are only released for verified views. Whatever isn&apos;t earned comes back to your wallet.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
