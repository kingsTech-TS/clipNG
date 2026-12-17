"use client";

import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/format";
import { Spinner } from "./feedback";

type Variant = "primary" | "secondary" | "ghost" | "dark" | "danger";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  // Coral with Navy text (≈5.8:1). Never white on coral.
  primary: "bg-coral-500 text-navy-900 hover:bg-coral-300 active:bg-coral-500",
  secondary: "bg-cream-100 text-navy-900 hover:bg-cream-50",
  ghost: "bg-transparent text-current hover:bg-white/10",
  dark: "bg-navy-900 text-cream-100 hover:bg-navy-800",
  danger: "bg-transparent text-coral-300 ring-1 ring-coral-300/50 hover:bg-coral-500 hover:text-navy-900",
};

const SIZES: Record<Size, string> = {
  sm: "h-9 px-4 text-sm gap-1.5",
  md: "h-11 px-5 text-sm gap-2",
  lg: "h-14 px-7 text-base gap-2",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(
    "inline-flex select-none items-center justify-center rounded-full font-bold transition-[background-color,color,transform,box-shadow] duration-150 ease-[var(--ease-out-soft)] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50",
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

interface ButtonProps extends ComponentProps<"button"> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({ variant = "primary", size = "md", loading, icon, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      className={buttonClass(variant, size, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Spinner className="size-4" /> : icon}
      {children}
    </button>
  );
}

interface ButtonLinkProps extends ComponentProps<typeof Link> {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
}

export function ButtonLink({ variant = "primary", size = "md", icon, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={buttonClass(variant, size, className)} {...rest}>
      {icon}
      {children}
    </Link>
  );
}

interface IconButtonProps extends ComponentProps<"button"> {
  label: string;
  tone?: "dark" | "light" | "coral" | "glass";
  size?: "sm" | "md" | "lg";
}

/** Round icon button (the dark play/arrow circles in the reference). */
export function IconButton({ label, tone = "dark", size = "md", className, children, ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full transition-[background-color,transform] duration-150 active:scale-95 disabled:opacity-50",
        size === "sm" && "size-9",
        size === "md" && "size-11",
        size === "lg" && "size-14",
        tone === "dark" && "bg-navy-900 text-cream-100 hover:bg-navy-800",
        tone === "light" && "bg-cream-100 text-navy-900 hover:bg-cream-50",
        tone === "coral" && "bg-coral-500 text-navy-900 hover:bg-coral-300",
        tone === "glass" && "bg-white/10 text-cream-100 hover:bg-white/15",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
