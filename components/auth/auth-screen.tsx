import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/format";

/** Mobile/tablet: filled pill inputs, no border until focused or invalid. */
export const AUTH_FIELD =
  "max-lg:h-14 max-lg:rounded-full max-lg:bg-cream-100 max-lg:pl-6 max-lg:ring-0 max-lg:focus:ring-2 max-lg:aria-[invalid=true]:ring-2";
/** Labels are visually hidden below lg (placeholders carry the meaning), kept for screen readers. */
export const AUTH_LABEL = "max-lg:sr-only";
/** Mobile/tablet: dark pill submit button. */
export const AUTH_BUTTON = "w-full max-lg:bg-navy-950 max-lg:text-cream-100 max-lg:hover:bg-navy-800 max-lg:active:bg-navy-950";

/**
 * Shared frame for auth pages.
 * - Phones: full screen. Coral header with the title, then a white sheet with rounded top corners rising over it.
 * - Tablets (sm–lg): the same thing as a floating rounded card, centred on a sand background.
 * - Desktop (lg+): plain content in the dark split layout.
 */
export function AuthScreen({ title, subtitle, footer, children }: { title?: ReactNode; subtitle?: ReactNode; footer?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-cream-50 sm:min-h-0 sm:overflow-hidden sm:rounded-[40px] sm:shadow-[0_30px_80px_-30px_rgb(12_21_40/0.45)] lg:overflow-visible lg:rounded-none lg:bg-transparent lg:shadow-none">
      <header className="relative overflow-hidden bg-coral-500 px-6 pb-[4.5rem] pt-[4.5rem] text-center text-navy-950 sm:pb-20 sm:pt-20 lg:hidden">
        <span aria-hidden="true" className="absolute -left-20 top-24 size-36 rounded-full bg-cream-200" />
        <span aria-hidden="true" className="absolute -bottom-10 -right-16 size-36 rounded-full bg-navy-800" />
        <span aria-hidden="true" className="absolute right-8 top-7 size-5 rounded-full bg-coral-300" />
        <Link
          href="/"
          aria-label="Back to home"
          className="absolute left-4 top-4 flex size-10 items-center justify-center rounded-full bg-navy-950/10 text-lg font-bold transition-colors hover:bg-navy-950/20"
        >
          <span aria-hidden="true">←</span>
        </Link>
        {title && <h1 className="relative mx-auto max-w-[13ch] text-[2rem] font-extrabold leading-[1.1] tracking-tight min-[380px]:text-4xl">{title}</h1>}
        {subtitle && <p className="relative mx-auto mt-2 max-w-[30ch] text-sm font-semibold text-navy-950/75">{subtitle}</p>}
      </header>

      <div className="relative -mt-9 flex-1 rounded-t-[36px] bg-cream-50 px-5 pb-10 pt-8 min-[380px]:px-6 sm:px-9 sm:pb-9 lg:mt-0 lg:rounded-none lg:bg-transparent lg:p-0">
        {title && <h1 className="hidden text-4xl font-extrabold tracking-tight lg:block">{title}</h1>}
        {subtitle && <p className="mb-8 mt-2 hidden text-cream-100/70 lg:block">{subtitle}</p>}
        {children}
        {footer && <p className="mt-7 text-center text-[15px] text-navy-900 lg:mt-8 lg:text-sm lg:text-cream-100/70">{footer}</p>}
      </div>
    </div>
  );
}

/** Footer link: underlined navy on the light mobile card, coral on desktop. */
export function AuthLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <Link
      href={href}
      className={cn("font-semibold text-navy-950 underline decoration-navy-950/40 underline-offset-4 hover:decoration-navy-950 lg:font-bold lg:text-coral-500 lg:no-underline lg:hover:underline", className)}
    >
      {children}
    </Link>
  );
}
