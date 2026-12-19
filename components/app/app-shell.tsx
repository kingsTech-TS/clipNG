"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { homeFor, useAuth } from "@/lib/auth/auth-provider";
import { hasSessionHint } from "@/lib/auth/token-store";
import { cn, firstName } from "@/lib/format";
import { Avatar, Logo } from "@/components/ui/brand";
import { Button, ButtonLink, IconButton } from "@/components/ui/button";
import { CommandBar } from "@/components/ui/command-bar";
import { Skeleton } from "@/components/ui/feedback";
import { LogoutIcon } from "@/components/ui/icons";
import { NAV, isActive, type NavItem } from "./nav-items";
import { NotificationBell } from "./notification-bell";

type Area = "creator" | "advertiser" | "admin";

function areaFor(role: string | undefined): Area {
  if (role === "advertiser") return "advertiser";
  if (role === "admin" || role === "super_admin") return "admin";
  return "creator";
}

/**
 * Authenticated frame: left rail ≥ lg, notched bottom bar on mobile, greeting header with search
 * and notifications (implement.md §2.1, §4.1).
 */
export function AppShell({ children, allow }: { children: ReactNode; allow: string[] }) {
  const { status, user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  // No session at all → sign in. (If a session hint exists but refresh failed, show a retry instead of looping.)
  useEffect(() => {
    if (status === "anonymous" && !hasSessionHint()) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [status, pathname, router]);

  // Signed in, wrong area → own home.
  useEffect(() => {
    if (user && !allow.includes(user.role)) router.replace(homeFor(user.role));
  }, [user, allow, router]);

  if (status === "loading" || (status === "authenticated" && user && !allow.includes(user.role))) {
    return <ShellSkeleton />;
  }
  if (status === "anonymous" || !user) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
        <Logo />
        <p className="max-w-sm text-sm opacity-75">We couldn&apos;t restore your session. It may have expired, or clipNG may be unreachable.</p>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => window.location.reload()}>
            Try again
          </Button>
          <Button onClick={() => logout()}>Sign in again</Button>
        </div>
      </div>
    );
  }

  const nav = NAV[areaFor(user.role)];
  const dock = nav.filter((n) => n.dock).slice(0, 5);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      {/* Desktop rail */}
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-r border-white/[0.06] px-4 py-6 lg:flex">
        <Link href={homeFor(user.role)} className="px-3">
          <Logo />
        </Link>
        <nav aria-label="Main" className="flex flex-1 flex-col gap-1">
          {nav.map((item) => (
            <RailLink key={item.href} item={item} active={isActive(pathname, item, nav)} />
          ))}
        </nav>
        <button
          type="button"
          onClick={() => logout()}
          className="flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-semibold text-cream-100/70 transition-colors hover:bg-white/[0.06] hover:text-cream-100"
        >
          <LogoutIcon size={18} /> Log out
        </button>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center gap-3 bg-navy-900/85 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-8">
          <Link href="/settings" className="flex min-w-0 items-center gap-3">
            <Avatar name={user.full_name} src={user.avatar} size={44} />
            <span className="min-w-0">
              <span className="block text-xs font-semibold text-cream-100/60">Hello,</span>
              <span className="block truncate text-base font-extrabold">{firstName(user.full_name)}</span>
            </span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <CommandBar nav={nav} />
            <NotificationBell />
            {/* The rail's log-out button is desktop-only; on mobile it lives here. */}
            <IconButton label="Log out" tone="glass" className="lg:hidden" onClick={() => logout()}>
              <LogoutIcon />
            </IconButton>
          </div>
        </header>

        {!user.email_verified && <VerifyEmailBanner email={user.email} />}

        <main id="main" className="mx-auto w-full max-w-6xl px-4 pb-28 pt-2 sm:px-6 lg:px-8 lg:pb-12">
          {children}
        </main>
      </div>

      <MobileDock items={dock} active={dock.findIndex((item) => isActive(pathname, item, nav))} />
    </div>
  );
}

/**
 * Notch cut into the dock's top edge: a circle (r 28) with rounded shoulders (r 8), 96 × 32.
 * Used as a mask layer so the page shows through around the raised active button.
 */
const NOTCH_W = 96;
const NOTCH = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="32" viewBox="0 0 96 32"><path d="M13.42 0A8 8 0 0 1 21.1 5.78A28 28 0 0 0 74.9 5.78A8 8 0 0 1 82.58 0Z"/></svg>',
)}")`;
const DOCK_EASE = "350ms cubic-bezier(0.22, 1, 0.36, 1)";

/** Mobile bottom bar: icon + label tabs; the active tab's icon rises into a round button sitting in a notch. */
function MobileDock({ items, active }: { items: NavItem[]; active: number }) {
  const n = items.length;
  // Centre of the active tab as a fraction of the bar width.
  const f = active >= 0 ? (active + 0.5) / n : 0;
  const ActiveIcon = active >= 0 ? items[active].icon : null;
  return (
    <nav aria-label="Main" className="fixed inset-x-4 bottom-2.5 z-40 lg:hidden">
      <div className="relative">
        {/* Bar surface; with an active tab, the notch is masked out of it. */}
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-[20px] bg-coral-500 shadow-[0_16px_40px_-12px_rgb(0_0_0/0.6)] motion-reduce:transition-none"
          style={
            active >= 0
              ? {
                  maskImage: `${NOTCH}, linear-gradient(#000, #000)`,
                  maskSize: `${NOTCH_W}px 32px, 100% 100%`,
                  maskRepeat: "no-repeat",
                  maskPosition: `calc(${f * 100}% + ${f * NOTCH_W - NOTCH_W / 2}px) 0, 0 0`,
                  maskComposite: "exclude",
                  WebkitMaskComposite: "xor",
                  transition: `mask-position ${DOCK_EASE}, -webkit-mask-position ${DOCK_EASE}`,
                }
              : undefined
          }
        />
        {ActiveIcon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-[25px] flex size-[46px] -translate-x-1/2 items-center justify-center rounded-full bg-cream-50 text-coral-700 shadow-[0_8px_20px_-8px_rgb(0_0_0/0.5)] motion-reduce:transition-none"
            style={{ left: `${f * 100}%`, transition: `left ${DOCK_EASE}` }}
          >
            <motion.span key={active} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 500, damping: 26 }}>
              <ActiveIcon size={21} />
            </motion.span>
          </span>
        )}
        <ul className="relative grid pb-[max(0.25rem,env(safe-area-inset-bottom))]" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
          {items.map((item, i) => {
            const on = i === active;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "flex h-[54px] flex-col items-center justify-end gap-1 pb-1.5 pt-1.5 text-[10px] leading-none transition-colors",
                    on ? "font-extrabold text-navy-950" : "font-semibold text-navy-900/80 hover:text-navy-950",
                  )}
                >
                  <span className={cn("transition-opacity duration-200", on && "opacity-0")}>
                    <item.icon size={18} />
                  </span>
                  <span className="max-w-full truncate px-0.5">{item.dockLabel ?? item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}

function RailLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn("relative flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors", active ? "text-navy-900" : "text-cream-100/70 hover:bg-white/[0.06] hover:text-cream-100")}
    >
      {active && <motion.span layoutId="rail-pill" className="absolute inset-0 rounded-full bg-cream-100" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
      <span className="relative flex items-center gap-3">
        <item.icon size={18} />
        {item.label}
      </span>
    </Link>
  );
}

function VerifyEmailBanner({ email }: { email: string }) {
  return (
    <div className="mx-4 mb-2 flex flex-wrap items-center justify-between gap-3 rounded-[20px] bg-coral-100 px-4 py-3 text-sm text-navy-900 sm:mx-6 lg:mx-8">
      <p>
        <strong>Verify your email</strong> to join campaigns and withdraw. We sent a link to {email}.
      </p>
      <ButtonLink href={`/verify-email?email=${encodeURIComponent(email)}`} variant="dark" size="sm">
        Resend link
      </ButtonLink>
    </div>
  );
}

export function ShellSkeleton() {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <div className="hidden lg:block" />
      <div className="mx-auto w-full max-w-6xl space-y-4 px-4 py-6 sm:px-6 lg:px-8" aria-busy="true" aria-label="Loading">
        <Skeleton className="h-12 w-48 rounded-full" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
        </div>
        <Skeleton className="h-64" />
      </div>
    </div>
  );
}

/** Page title row used by every app page. */
export function PageHeader({ title, subtitle, action, back }: { title: string; subtitle?: ReactNode; action?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-6 mt-4 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="mb-2 inline-block text-sm font-semibold text-cream-100/60 hover:text-cream-100">
            ← {back.label}
          </Link>
        )}
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
        {subtitle && <div className="mt-1 text-sm text-cream-100/70">{subtitle}</div>}
      </div>
      {action}
    </div>
  );
}
