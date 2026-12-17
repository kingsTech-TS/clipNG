"use client";

import { motion } from "motion/react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/format";
import { CountUp } from "@/components/motion/count-up";

export type CardTone = "cream" | "coral" | "navy" | "sand" | "ink" | "glass";

/** Fills rotate through brand tints only (implement.md §2.2). Text colour follows the fill. */
export const CARD_TONES: Record<CardTone, string> = {
  cream: "bg-cream-100 text-navy-900",
  sand: "bg-cream-200 text-navy-900",
  coral: "bg-coral-100 text-navy-900",
  navy: "bg-navy-800 text-cream-100",
  ink: "bg-navy-950 text-cream-100",
  glass: "bg-white/[0.06] text-cream-100 ring-1 ring-white/10",
};

interface CardProps extends ComponentProps<"div"> {
  tone?: CardTone;
  padded?: boolean;
}

export function Card({ tone = "cream", padded = true, className, ...rest }: CardProps) {
  return <div className={cn("rounded-[28px]", CARD_TONES[tone], padded && "p-5 sm:p-6", className)} {...rest} />;
}

/** Fades up into place; used for page sections (8 px rise, staggered by `index`). */
export function RevealCard({ index = 0, tone = "cream", className, children }: { index?: number; tone?: CardTone; className?: string; children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }}
      className={cn("rounded-[28px] p-5 sm:p-6", CARD_TONES[tone], className)}
    >
      {children}
    </motion.div>
  );
}

interface StatCardProps {
  label: string;
  value: number;
  /** Format for the animated value, e.g. naira or compact count. */
  format?: "naira" | "count" | "int" | "percent";
  hint?: ReactNode;
  tone?: CardTone;
  icon?: ReactNode;
  action?: ReactNode;
  big?: boolean;
  className?: string;
  index?: number;
}

/** One huge number per card with a small label, like "78%" in the reference image. */
export function StatCard({ label, value, format = "int", hint, tone = "cream", icon, action, big, className, index = 0 }: StatCardProps) {
  return (
    <RevealCard index={index} tone={tone} className={cn("flex flex-col justify-between gap-4", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-semibold opacity-70">{label}</p>
        {icon && <span className="flex size-10 items-center justify-center rounded-full bg-current/10">{icon}</span>}
      </div>
      <div>
        <p className={cn("font-extrabold leading-none tracking-tight", big ? "text-5xl sm:text-6xl" : "text-4xl")}>
          <AnimatedValue value={value} format={format} />
        </p>
        {hint && <div className="mt-2 text-sm opacity-70">{hint}</div>}
      </div>
      {action}
    </RevealCard>
  );
}

export function AnimatedValue({ value, format = "int" }: { value: number; format?: StatCardProps["format"] }) {
  if (format === "naira") {
    return <CountUp to={value / 100} prefix="₦" separator="," format={value >= 100_000_000 ? "compact" : "standard"} decimals={value >= 100_000_000 ? 1 : 0} mode="roll" duration={1.2} />;
  }
  if (format === "count") return <CountUp to={value} format="compact" mode="roll" duration={1.2} />;
  if (format === "percent") return <CountUp to={Math.round(value * 100)} suffix="%" mode="roll" duration={1.2} />;
  return <CountUp to={value} separator="," mode="roll" duration={1.2} />;
}

export function SectionHeader({ title, action, className }: { title: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-3 flex items-center justify-between gap-3", className)}>
      <h2 className="text-lg font-extrabold">{title}</h2>
      {action}
    </div>
  );
}
