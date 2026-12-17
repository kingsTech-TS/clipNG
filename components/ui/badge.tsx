import type { ReactNode } from "react";
import { PLATFORM_LABEL, type Platform } from "@/lib/constants";
import { cn } from "@/lib/format";
import { statusMeta, type StatusKind, type Tone } from "@/lib/status";
import { FacebookIcon, InstagramIcon, TikTokIcon, XLogoIcon, YouTubeIcon } from "./icons";

const TONES: Record<Tone, string> = {
  neutral: "bg-current/10",
  info: "bg-navy-700 text-cream-100",
  success: "bg-[#d8efe0] text-[#14532d]",
  warning: "bg-[#fbe8c8] text-[#713f12]",
  danger: "bg-coral-500 text-navy-900",
  accent: "bg-coral-100 text-navy-900",
};

export function Badge({ tone = "neutral", children, className, dot = true }: { tone?: Tone; children: ReactNode; className?: string; dot?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold", TONES[tone], className)}>
      {dot && <span aria-hidden="true" className="size-1.5 rounded-full bg-current opacity-70" />}
      {children}
    </span>
  );
}

export function StatusBadge({ kind, value, className }: { kind: StatusKind; value: string | null | undefined; className?: string }) {
  const meta = statusMeta(kind, value);
  return (
    <Badge tone={meta.tone} className={className}>
      {meta.label}
    </Badge>
  );
}

const PLATFORM_ICONS: Record<Platform, (p: { size?: number }) => ReactNode> = {
  tiktok: TikTokIcon,
  instagram: InstagramIcon,
  youtube: YouTubeIcon,
  facebook: FacebookIcon,
  x: XLogoIcon,
};

export function PlatformIcon({ platform, size = 18, className }: { platform: string; size?: number; className?: string }) {
  const Comp = PLATFORM_ICONS[platform as Platform];
  if (!Comp) return null;
  return (
    <span className={className} title={PLATFORM_LABEL[platform as Platform]}>
      <Comp size={size} />
      <span className="sr-only">{PLATFORM_LABEL[platform as Platform]}</span>
    </span>
  );
}

export function PlatformStack({ platforms, size = 16, className }: { platforms: string[]; size?: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      {platforms.map((p) => (
        <span key={p} className="flex size-7 items-center justify-center rounded-full bg-current/10">
          <PlatformIcon platform={p} size={size} />
        </span>
      ))}
    </span>
  );
}

interface ChipProps {
  active?: boolean;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
  count?: number;
}

export function Chip({ active, onClick, children, className, count }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors duration-150",
        active ? "bg-coral-500 text-navy-900" : "bg-white/[0.07] text-cream-100 hover:bg-white/[0.12]",
        className,
      )}
    >
      {children}
      {count !== undefined && <span className={cn("tabular text-xs", active ? "opacity-70" : "opacity-50")}>{count}</span>}
    </button>
  );
}
