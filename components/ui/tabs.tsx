"use client";

import { motion } from "motion/react";
import { useId } from "react";
import { cn } from "@/lib/format";

/**
 * Pill tabs with a sliding active pill (shared layoutId), like "Weekly / Monthly" in the reference.
 * Renders a radio-like tablist; content switching is up to the caller.
 */
export function Tabs<T extends string>({
  value,
  onChange,
  items,
  tone = "dark",
  className,
  size = "md",
}: {
  value: T;
  onChange: (value: T) => void;
  items: readonly { value: T; label: string; count?: number }[];
  tone?: "dark" | "light";
  className?: string;
  size?: "sm" | "md";
}) {
  const id = useId();
  return (
    <div
      role="tablist"
      className={cn(
        "scrollbar-none inline-flex max-w-full gap-1 overflow-x-auto rounded-full p-1",
        tone === "dark" ? "bg-white/[0.07]" : "bg-navy-900/[0.07]",
        className,
      )}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              "relative shrink-0 rounded-full font-bold transition-colors duration-150",
              size === "md" ? "h-9 px-4 text-sm" : "h-8 px-3 text-xs",
              active ? "text-navy-900" : tone === "dark" ? "text-cream-100/70 hover:text-cream-100" : "text-navy-900/60 hover:text-navy-900",
            )}
          >
            {active && (
              <motion.span
                layoutId={`tab-pill-${id}`}
                className={cn("absolute inset-0 rounded-full", tone === "dark" ? "bg-cream-100" : "bg-coral-500")}
                transition={{ type: "spring", stiffness: 500, damping: 40 }}
              />
            )}
            <span className="relative">
              {item.label}
              {item.count !== undefined && <span className="ml-1.5 tabular opacity-60">{item.count}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
