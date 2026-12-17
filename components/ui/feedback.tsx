"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/format";
import { errorMessage, ApiError } from "@/lib/api/errors";

export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={cn("animate-spin", className ?? "size-5")} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Three bouncing dots, for inline "working" states. */
export function DotLoader({ className, label = "Loading" }: { className?: string; label?: string }) {
  return (
    <span role="status" aria-label={label} className={cn("inline-flex items-center gap-1", className)}>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="size-1.5 animate-bounce rounded-full bg-current motion-reduce:animate-none"
          style={{ animationDelay: `${i * 120}ms` }}
        />
      ))}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("shimmer rounded-[20px] bg-white/5", className)} />;
}

/** Soft organic blob used behind empty states and in the hero. */
export function Blob({ className, color = "currentColor" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" className={className}>
      <path
        fill={color}
        d="M43.1,-58.5C55.6,-49.6,65.2,-36.7,70.4,-21.9C75.7,-7.1,76.6,9.6,70.7,23.5C64.9,37.3,52.3,48.3,38.3,56.6C24.3,64.9,8.8,70.5,-7.5,70.9C-23.8,71.3,-41,66.5,-53.4,55.6C-65.8,44.7,-73.5,27.7,-74.5,10.6C-75.6,-6.6,-70,-23.9,-59.6,-36.8C-49.2,-49.7,-34.1,-58.2,-19.4,-65.6C-4.6,-73,9.7,-79.3,22.8,-76.4C35.9,-73.5,30.6,-67.4,43.1,-58.5Z"
        transform="translate(100 100)"
      />
    </svg>
  );
}

export function EmptyState({
  title,
  body,
  action,
  className,
}: {
  title: string;
  body?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative flex flex-col items-center overflow-hidden rounded-[28px] px-6 py-12 text-center", className)}>
      <Blob className="absolute -top-24 left-1/2 size-40 -translate-x-1/2 text-coral-500/10" />
      <div className="relative">
        <p className="text-lg font-bold">{title}</p>
        {body && <p className="mx-auto mt-1 max-w-sm text-sm opacity-70">{body}</p>}
        {action && <div className="mt-5 flex justify-center">{action}</div>}
      </div>
    </div>
  );
}

export function ErrorState({ error, onRetry, className }: { error: unknown; onRetry?: () => void; className?: string }) {
  const requestId = error instanceof ApiError ? error.requestId : null;
  return (
    <div role="alert" className={cn("rounded-[28px] bg-navy-800 p-6 text-center", className)}>
      <p className="font-bold">We couldn&apos;t load this</p>
      <p className="mt-1 text-sm opacity-70">{errorMessage(error)}</p>
      {requestId && <p className="mt-2 font-mono text-xs opacity-50">Ref: {requestId}</p>}
      {onRetry && (
        <button type="button" onClick={onRetry} className="mt-4 rounded-full bg-cream-100 px-5 py-2 text-sm font-bold text-navy-900">
          Try again
        </button>
      )}
    </div>
  );
}
