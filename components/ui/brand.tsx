import Image from "next/image";
import { cn, initials } from "@/lib/format";

/** Wordmark until a logo exists: "clip" in Cream + "NG" in Coral (implement.md §7). */
export function Logo({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  return (
    <span className={cn("inline-flex items-baseline text-2xl font-extrabold tracking-tight", className)} aria-label="clipNG">
      <span aria-hidden="true" className={tone === "light" ? "text-cream-100" : "text-navy-900"}>
        clip
      </span>
      <span aria-hidden="true" className="text-coral-500">
        NG
      </span>
    </span>
  );
}

const AVATAR_FILLS = ["bg-coral-300 text-navy-900", "bg-cream-200 text-navy-900", "bg-navy-500 text-cream-100", "bg-coral-100 text-navy-900"];

export function Avatar({ name, src, size = 40, className }: { name: string; src?: string | null; size?: number; className?: string }) {
  const fill = AVATAR_FILLS[(name.charCodeAt(0) || 0) % AVATAR_FILLS.length];
  return (
    <span
      className={cn("relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold", fill, className)}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {src ? <Image src={src} alt="" fill sizes={`${size}px`} className="object-cover" /> : <span aria-hidden="true">{initials(name)}</span>}
      <span className="sr-only">{name}</span>
    </span>
  );
}

/** Budget-spent ring (implement.md §2.6). */
export function ProgressRing({ value, size = 96, stroke = 10, label, className }: { value: number; size?: number; stroke?: number; label?: string; className?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.min(1, Math.max(0, value));
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className={cn("-rotate-90", className)} role="img" aria-label={label ?? `${Math.round(v * 100)}%`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity={0.12} strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--color-coral-500)"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - v)}
        style={{ transition: "stroke-dashoffset 0.8s var(--ease-out-soft)" }}
      />
    </svg>
  );
}
