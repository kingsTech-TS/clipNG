"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useRef, useState } from "react";
import { cn } from "@/lib/format";
import { Spinner } from "@/components/ui/feedback";

/**
 * Slide to confirm (implement.md §2.5): a deliberate gesture before money moves.
 * Keyboard users press Enter/Space on the handle; screen readers get a plain button.
 */
export function SlideToConfirm({
  label,
  onConfirm,
  disabled,
  loading,
  className,
}: {
  label: string;
  onConfirm: () => void;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
}) {
  const track = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const [max, setMax] = useState(0);
  const fill = useTransform(x, (v) => v + 52);
  const textOpacity = useTransform(x, [0, 120], [1, 0]);

  const measure = () => {
    const w = track.current?.offsetWidth ?? 0;
    setMax(Math.max(0, w - 56));
  };

  const reset = () => animate(x, 0, { type: "spring", stiffness: 400, damping: 32 });

  const finish = () => {
    animate(x, max, { duration: 0.15 });
    onConfirm();
  };

  return (
    <div
      ref={track}
      onPointerEnter={measure}
      onFocus={measure}
      className={cn(
        "relative h-14 select-none overflow-hidden rounded-full bg-navy-950 ring-1 ring-white/10",
        (disabled || loading) && "opacity-60",
        className,
      )}
    >
      <motion.div aria-hidden="true" className="absolute inset-y-0 left-0 rounded-full bg-coral-500/25" style={{ width: fill }} />
      <motion.span
        style={{ opacity: textOpacity }}
        className="pointer-events-none absolute inset-0 flex items-center justify-center pl-10 text-sm font-bold text-cream-100"
      >
        {loading ? "Working…" : label}
      </motion.span>
      <motion.button
        type="button"
        aria-label={label}
        disabled={disabled || loading}
        drag={disabled || loading ? false : "x"}
        dragConstraints={{ left: 0, right: max }}
        dragElastic={0.04}
        dragMomentum={false}
        style={{ x }}
        onDragStart={measure}
        onDragEnd={() => (x.get() >= max * 0.9 && max > 0 ? finish() : reset())}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            measure();
            onConfirm();
          }
        }}
        className="absolute left-1 top-1 flex size-12 cursor-grab items-center justify-center rounded-full bg-coral-500 text-navy-900 shadow-lg active:cursor-grabbing disabled:cursor-not-allowed"
      >
        {loading ? (
          <Spinner className="size-5" />
        ) : (
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        )}
      </motion.button>
    </div>
  );
}
