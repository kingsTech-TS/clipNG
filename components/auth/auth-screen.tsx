import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui/brand";
import { Blob } from "@/components/ui/feedback";
import { ArrowLeftIcon } from "@/components/ui/icons";
import { cn } from "@/lib/format";

/** Extra classes for auth form fields: filled, borderless-looking inputs on the light mobile screen. */
export const AUTH_FIELD = "max-lg:bg-cream-100";
/** Labels are visually hidden on mobile (placeholders + icons carry the meaning), kept for screen readers. */
export const AUTH_LABEL = "max-lg:sr-only";

/**
 * Shared frame for auth pages. On mobile it is a light, centred screen with either a dark wavy hero
 * holding the logo (`hero`) or a back button (`back`); on desktop it keeps the dark split layout.
 */
export function AuthScreen({
  variant = "back",
  title,
  subtitle,
  footer,
  children,
}: {
  variant?: "hero" | "back";
  title?: ReactNode;
  subtitle?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      {variant === "hero" ? <MobileHero /> : <MobileTopBar />}
      <div className="px-6 lg:px-0">
        {title && <h1 className="text-center text-3xl font-extrabold tracking-tight lg:text-left lg:text-4xl">{title}</h1>}
        {subtitle && <p className="mb-8 mt-2 text-center text-navy-500 lg:text-left lg:text-cream-100/70">{subtitle}</p>}
        {children}
        {footer && <p className="mt-8 text-center text-sm text-navy-500 lg:text-cream-100/70">{footer}</p>}
      </div>
    </>
  );
}

/** Footer link styled for both themes. */
export function AuthLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn("font-bold text-coral-700 underline-offset-2 hover:underline lg:text-coral-500", className)}>
      {children}
    </Link>
  );
}

function MobileHero() {
  return (
    <div className="relative mb-8 h-64 overflow-hidden bg-navy-900 sm:mt-6 sm:rounded-[32px] lg:hidden">
      <Blob className="absolute -left-20 -top-16 size-72 text-coral-500/80" />
      <Blob className="absolute -right-24 top-6 size-72 text-navy-700" />
      <Blob className="absolute left-1/3 top-24 size-40 text-coral-300/50" />
      <div className="relative flex h-full items-start justify-center pt-20">
        <Link href="/" aria-label="Home">
          <Logo className="text-4xl" />
        </Link>
      </div>
      <svg aria-hidden="true" viewBox="0 0 400 80" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-20 w-full text-cream-50">
        <path d="M0 72 C 130 96, 250 8, 400 0 V 80 H 0 Z" fill="currentColor" />
      </svg>
    </div>
  );
}

function MobileTopBar() {
  return (
    <div className="flex items-center justify-between px-5 pb-8 pt-5 lg:hidden">
      <Link
        href="/"
        aria-label="Back to home"
        className="flex size-10 items-center justify-center rounded-full bg-cream-100 text-navy-900 transition-colors hover:bg-cream-200"
      >
        <ArrowLeftIcon size={18} />
      </Link>
      <Link href="/" aria-label="Home">
        <Logo tone="dark" className="text-xl" />
      </Link>
      <span className="size-10" aria-hidden="true" />
    </div>
  );
}
