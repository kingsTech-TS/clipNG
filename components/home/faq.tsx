"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { ChevronDownIcon } from "@/components/ui/icons";

const QUESTIONS = [
  {
    q: "When do I get paid?",
    a: "Verified views are settled into your pending balance as campaigns run. After a short holding period (7 days by default) they move to your available balance, and you can withdraw to your bank.",
  },
  {
    q: "How are views verified?",
    a: "Through each platform's official API where one exists, re-checked on a schedule. Where there is no API, our team verifies metrics manually. Sudden spikes or bot-like engagement are held for review.",
  },
  {
    q: "Is there a follower minimum?",
    a: "No. Each campaign sets a minimum number of views per post before it starts paying, so smaller creators can earn too.",
  },
  {
    q: "What does it cost brands?",
    a: "You set the payout per 1,000 views and the total budget. A platform fee is included in settlement, and any budget that isn't earned is refunded to your wallet when the campaign ends.",
  },
  {
    q: "Which banks can I withdraw to?",
    a: "Any Nigerian bank supported by Paystack. The account name must match the name on your clipNG profile.",
  },
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="mx-auto max-w-3xl scroll-mt-24 px-6 py-20" aria-labelledby="faq-title">
      <h2 id="faq-title" className="text-center text-4xl font-extrabold tracking-tight">
        Questions, answered
      </h2>
      <div className="mt-10 flex flex-col gap-3">
        {QUESTIONS.map((item, i) => {
          const isOpen = open === i;
          return (
            <div key={item.q} className="overflow-hidden rounded-[24px] bg-navy-800">
              <h3>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`faq-${i}`}
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-bold"
                >
                  {item.q}
                  <motion.span animate={{ rotate: isOpen ? 180 : 0 }} className="shrink-0">
                    <ChevronDownIcon />
                  </motion.span>
                </button>
              </h3>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    id={`faq-${i}`}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <p className="px-6 pb-6 text-sm text-cream-100/75">{item.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
