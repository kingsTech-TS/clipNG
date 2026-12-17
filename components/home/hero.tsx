"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { BlurText } from "@/components/motion/blur-text";
import { CountUp } from "@/components/motion/count-up";
import { ButtonLink } from "@/components/ui/button";
import { Blob } from "@/components/ui/feedback";
import { PlayIcon, TrophyIcon } from "@/components/ui/icons";

// WebGL background: loaded after the headline paints, client-only (implement.md §3.1).
const Grainient = dynamic(() => import("@/components/motion/grainient").then((m) => m.Grainient), { ssr: false });

const ROTATING = ["TikTok", "Reels", "Shorts", "X"];

function useBackgroundAllowed() {
  const reduce = useReducedMotion();
  const [ok, setOk] = useState(false);
  useEffect(() => {
    // Skip WebGL on reduced motion, data saver, or weak devices; the CSS gradient stays instead.
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const weak = (navigator.hardwareConcurrency ?? 8) <= 2 || conn?.saveData;
    const t = setTimeout(() => setOk(!reduce && !weak), 400);
    return () => clearTimeout(t);
  }, [reduce]);
  return ok;
}

function RotatingWord() {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setI((n) => (n + 1) % ROTATING.length), 2200);
    return () => clearInterval(t);
  }, [reduce]);
  return (
    <span className="relative inline-flex overflow-hidden rounded-full bg-cream-100 align-middle">
      <motion.span
        key={ROTATING[i]}
        initial={{ y: "100%", opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="inline-block px-3 py-0.5 font-bold leading-normal text-navy-900"
      >
        {ROTATING[i]}
      </motion.span>
    </span>
  );
}

export function Hero() {
  const showBg = useBackgroundAllowed();
  const { scrollY } = useScroll();
  const y1 = useTransform(scrollY, [0, 600], [0, -60]);
  const y2 = useTransform(scrollY, [0, 600], [0, -20]);
  const y3 = useTransform(scrollY, [0, 600], [0, -100]);

  return (
    <section className="relative isolate overflow-hidden pb-20 pt-32 sm:pt-40">
      {/* Static gradient: the fallback and the first paint. */}
      <div aria-hidden="true" className="absolute inset-0 -z-20 bg-[radial-gradient(60%_50%_at_70%_20%,rgb(255_107_91/0.35),transparent),radial-gradient(50%_60%_at_10%_80%,rgb(42_61_104/0.9),transparent)]" />
      {showBg && (
        <motion.div aria-hidden="true" className="absolute inset-0 -z-10" initial={{ opacity: 0 }} animate={{ opacity: 0.9 }} transition={{ duration: 1.2 }}>
          <Grainient
            colors={["#0c1528", "#14213d", "#2a3d68", "#ff6b5b", "#f4eded"]}
            angle={35}
            speed={0.6}
            flow={0.9}
            silk={0.3}
            grainAmount={0.06}
            saturation={0.9}
            clickSwirl={false}
          />
        </motion.div>
      )}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-b from-transparent to-navy-900" />

      <div className="mx-auto grid grid-cols-1 max-w-6xl items-center gap-14 px-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div>
          {/* <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-navy-950/60 px-4 py-2 text-sm font-semibold ring-1 ring-white/10 backdrop-blur">
            <span className="size-2 rounded-full bg-coral-500" aria-hidden="true" /> Paid in naira, straight to your bank
          </p> */}
          <h1 className="text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
            <BlurText text="Post. Get views." trigger="load" animateBy="words" delay={90} className="justify-start" />
            <BlurText text="Get paid." trigger="load" animateBy="words" delay={90} className="justify-start text-coral-500" />
          </h1>
          <p className="mt-6 max-w-lg text-lg text-cream-100/75">
            Brands fund campaigns. You post about them on <RotatingWord /> and earn for every verified view. No follower minimum.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/signup?role=creator" size="lg">
              Start earning
            </ButtonLink>
            <ButtonLink href="/signup?role=advertiser" size="lg" variant="secondary">
              Launch a campaign
            </ButtonLink>
          </div>
        </div>

        {/* Stack of real-looking app cards, floating with gentle parallax. */}
        <div aria-hidden="true" className="relative mx-auto h-[440px] w-full max-w-[420px]">
          <Blob className="absolute -right-10 -top-10 size-72 text-coral-500/25" />
          <motion.div style={{ y: y1 }} className="absolute left-0 top-0 w-60 -rotate-6">
            <div className="animate-float rounded-[28px] bg-cream-100 p-5 text-navy-900 shadow-2xl">
              <p className="text-sm font-semibold opacity-60">Earned this month</p>
              <p className="mt-3 text-4xl font-extrabold tracking-tight">
                <CountUp to={184250} prefix="₦" separator="," mode="roll" duration={1.6} trigger="load" delay={0.4} />
              </p>
              <div className="mt-4 flex items-end gap-1.5">
                {[30, 52, 40, 68, 48, 82, 60].map((h, i) => (
                  <motion.span
                    key={i}
                    initial={{ height: 6 }}
                    animate={{ height: h }}
                    transition={{ delay: 0.6 + i * 0.06, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                    className={`w-full rounded-full ${i === 5 ?"bg-coral-700" : "bg-navy-900"}`}
                  />
                ))}
              </div>
            </div>
          </motion.div>
          <motion.div style={{ y: y2 }} className="absolute right-0 top-16 w-52 rotate-6">
            <div className="animate-float rounded-[28px] bg-coral-500 p-5 text-navy-900 shadow-2xl [animation-delay:1.2s]">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold">Verified views</p>
                <span className="flex size-9 items-center justify-center rounded-full bg-navy-900 text-cream-100">
                  <PlayIcon size={14} />
                </span>
              </div>
              <p className="mt-3 text-5xl font-extrabold tracking-tight">
                <CountUp to={78} suffix="%" mode="roll" duration={1.4} trigger="load" delay={0.7} />
              </p>
              <p className="text-xs font-semibold opacity-70">of campaign goal reached</p>
            </div>
          </motion.div>
          <motion.div style={{ y: y3 }} className="absolute -bottom-10 left-0 w-72">
            <div className="animate-float rounded-[28px] bg-navy-800 p-4 shadow-2xl ring-1 ring-white/10 [animation-delay:2.4s]">
              <p className="mb-3 flex items-center gap-2 px-1 text-sm font-bold">
                <TrophyIcon size={16} /> Top creators
              </p>
              {[
                ["#1", "Amaka O.", "412K"],
                ["#2", "Tunde B.", "288K"],
                ["#3", "Zainab K.", "201K"],
              ].map(([rank, name, views], i) => (
                <div key={rank} className="mb-1.5 flex items-center gap-3 rounded-full bg-white/[0.06] p-1.5 pr-4 last:mb-0">
                  <span className={`flex size-8 items-center justify-center rounded-full text-xs font-extrabold ${i === 0 ?"bg-coral-500 text-navy-900" : "bg-cream-100 text-navy-900"}`}>{rank}</span>
                  <span className="flex-1 text-sm font-semibold">{name}</span>
                  <span className="text-sm font-bold tabular opacity-80">{views}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
