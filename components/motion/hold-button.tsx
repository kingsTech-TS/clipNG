"use client";

import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/format";

/**
 * Press-and-hold to confirm a destructive action (implement.md §2.5). A ring fills while held;
 * releasing early cancels. Keyboard: hold Enter/Space the same way.
 */
export function HoldButton({
  children,
  onConfirm,
  duration = 1.1,
  disabled,
  className,
}: {
  children: ReactNode;
  onConfirm: () => void;
  duration?: number;
  disabled?: boolean;
  className?: string;
}) {
  const progress = useMotionValue(0);
  const width = useTransform(progress, (p) => `${p * 100}%`);
  const control = useRef<ReturnType<typeof animate> | null>(null);

  const start = () => {
    if (disabled) return;
    control.current?.stop();
    control.current = animate(progress, 1, {
      duration: duration * (1 - progress.get()),
      ease: "linear",
      onComplete: () => {
        onConfirm();
        progress.set(0);
      },
    });
  };
  const cancel = () => {
    control.current?.stop();
    animate(progress, 0, { duration: 0.2 });
  };

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={start}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={(e) => (e.key === "Enter" || e.key === " ") && cancel()}
      className={cn(
        "relative inline-flex h-11 select-none items-center justify-center overflow-hidden rounded-full px-5 text-sm font-bold text-coral-300 ring-1 ring-coral-300/50 transition-colors disabled:opacity-50",
        className,
      )}
    >
      <motion.span aria-hidden="true" className="absolute inset-y-0 left-0 bg-coral-500" style={{ width }} />
      <span className="relative mix-blend-difference">{children}</span>
      <span className="sr-only"> (press and hold to confirm)</span>
    </button>
  );
}
