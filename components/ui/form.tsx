"use client";

import { motion } from "motion/react";
import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/format";
import { koboToInput, toKobo } from "@/lib/money";
import { EyeIcon, EyeOffIcon } from "./icons";

const fieldBase =
  "w-full rounded-[18px] bg-cream-50 px-4 text-[15px] text-navy-900 placeholder:text-navy-500 ring-1 ring-navy-900/10 transition-shadow focus:outline-none focus:ring-2 focus:ring-coral-500 disabled:opacity-60 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-coral-700";

interface FieldProps {
  label: string;
  error?: string;
  hint?: ReactNode;
  children: (props: { id: string; "aria-invalid"?: boolean; "aria-describedby"?: string }) => ReactNode;
  className?: string;
  labelClassName?: string;
}

/** Label + control + hint/error wiring, so every input is accessible by default. */
export function Field({ label, error, hint, children, className, labelClassName }: FieldProps) {
  const id = useId();
  const descId = `${id}-desc`;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className={cn("text-sm font-bold", labelClassName)}>
        {label}
      </label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": error || hint ? descId : undefined })}
      {(error || hint) && (
        <p id={descId} className={cn("text-xs", error ? "font-semibold text-coral-700 [.text-cream-100_&]:text-coral-300" : "opacity-70")}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

/** Decorative leading icon inside a field. */
function FieldIcon({ icon }: { icon: ReactNode }) {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 flex -translate-y-1/2 text-navy-500">
      {icon}
    </span>
  );
}

export function Input({ className, icon, ...rest }: ComponentProps<"input"> & { icon?: ReactNode }) {
  if (!icon) return <input className={cn(fieldBase, "h-12", className)} {...rest} />;
  return (
    <div className="relative">
      <FieldIcon icon={icon} />
      <input className={cn(fieldBase, "h-12 pl-11", className)} {...rest} />
    </div>
  );
}

/** Password field with a show/hide toggle. The toggle keeps focus in the form and is announced to screen readers. */
export function PasswordInput({ className, icon, ...rest }: Omit<ComponentProps<"input">, "type"> & { icon?: ReactNode }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      {icon && <FieldIcon icon={icon} />}
      <input
        type={visible ? "text" : "password"}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={cn(fieldBase, "h-12 pr-12", icon ? "pl-11" : null, className)}
        {...rest}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        title={visible ? "Hide password" : "Show password"}
        disabled={rest.disabled}
        className="absolute right-1.5 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full text-navy-500 transition-colors hover:bg-navy-900/[0.06] hover:text-navy-900 disabled:opacity-50"
      >
        {visible ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
      </button>
    </div>
  );
}

export function Textarea({ className, ...rest }: ComponentProps<"textarea">) {
  return <textarea className={cn(fieldBase, "min-h-28 py-3", className)} {...rest} />;
}

export function Select({ className, children, ...rest }: ComponentProps<"select">) {
  return (
    <select className={cn(fieldBase, "h-12 appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%2314213d%22 stroke-width=%222%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[length:18px] bg-[right_14px_center] bg-no-repeat pr-10", className)} {...rest}>
      {children}
    </select>
  );
}

/**
 * Naira text input that reports integer kobo (or null when invalid). Typing stays free-form;
 * conversion uses string maths only (lib/money.ts).
 */
export function MoneyInput({
  valueKobo,
  onChangeKobo,
  className,
  ...rest
}: Omit<ComponentProps<"input">, "value" | "onChange" | "type"> & {
  valueKobo: number | null;
  onChangeKobo: (kobo: number | null) => void;
}) {
  const [text, setText] = useState(valueKobo != null ? koboToInput(valueKobo) : "");
  const [lastKobo, setLastKobo] = useState(valueKobo);
  // Follow outside changes (e.g. a slider) without fighting the user's typing.
  if (valueKobo !== lastKobo) {
    setLastKobo(valueKobo);
    if (valueKobo !== toKobo(text)) setText(valueKobo != null ? koboToInput(valueKobo) : "");
  }
  return (
    <div className="relative">
      <span aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-bold text-navy-900/60">
        ₦
      </span>
      <input
        inputMode="decimal"
        autoComplete="off"
        className={cn(fieldBase, "h-12 pl-9 font-semibold tabular", className)}
        value={text}
        onChange={(e) => {
          const next = e.target.value;
          setText(next);
          const kobo = next.trim() === "" ? null : toKobo(next);
          setLastKobo(kobo);
          onChangeKobo(kobo);
        }}
        {...rest}
      />
    </div>
  );
}

/** Switch with a springy knob (in-house stand-in for Bencho's Liquid toggle). */
export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn("relative h-8 w-14 shrink-0 rounded-full transition-colors duration-200 disabled:opacity-50", checked ? "bg-coral-500" : "bg-navy-900/20 [.text-cream-100_&]:bg-white/15")}
    >
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 600, damping: 30 }}
        className={cn("absolute top-1 size-6 rounded-full bg-cream-50 shadow", checked ? "right-1" : "left-1")}
      />
    </button>
  );
}

/**
 * Range slider with a value bubble; pairs with a text field (implement.md §5.4). Native input for
 * accessibility, styled to the brand.
 */
export function Slider({
  min,
  max,
  step,
  value,
  onChange,
  label,
  format,
}: {
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
  label: string;
  format: (v: number) => string;
}) {
  const pct = max > min ? ((Math.min(Math.max(value, min), max) - min) / (max - min)) * 100 : 0;
  return (
    <div className="relative pt-7">
      <span
        aria-hidden="true"
        className="absolute top-0 -translate-x-1/2 rounded-full bg-navy-900 px-2 py-0.5 text-xs font-bold text-cream-100 tabular"
        style={{ left: `calc(${pct}% + ${(50 - pct) * 0.24}px)` }}
      >
        {format(value)}
      </span>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={Math.min(Math.max(value, min), max)}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-3 w-full cursor-pointer appearance-none rounded-full bg-navy-900/10 accent-coral-500 [&::-webkit-slider-thumb]:size-6 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-coral-500 [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:ring-4 [&::-webkit-slider-thumb]:ring-cream-50 [&::-webkit-slider-thumb]:transition-transform active:[&::-webkit-slider-thumb]:scale-125"
        style={{ background: `linear-gradient(to right, var(--color-coral-500) ${pct}%, rgb(20 33 61 / 0.1) ${pct}%)` }}
      />
    </div>
  );
}

/** Live password checklist (the server is still the authority on the rules). */
export function PasswordChecklist({ password }: { password: string }) {
  // Mirrors the backend policy (app/core/security.py password_problems); "too common" is server-only.
  const rules = [
    { ok: password.length >= 10, label: "At least 10 characters" },
    { ok: /\p{L}/u.test(password), label: "A letter" },
    { ok: /\d/.test(password), label: "A number" },
  ];
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
      {rules.map((r) => (
        <li key={r.label} className={cn("flex items-center gap-1.5", r.ok ? "opacity-100" : "opacity-55")}>
          <span aria-hidden="true" className={cn("size-1.5 rounded-full", r.ok ? "bg-coral-500" : "bg-current")} />
          {r.label}
          <span className="sr-only">{r.ok ? " (done)" : " (not yet)"}</span>
        </li>
      ))}
    </ul>
  );
}
