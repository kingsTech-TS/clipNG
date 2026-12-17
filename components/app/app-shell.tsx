"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { homeFor, useAuth } from "@/lib/auth/auth-provider";
import { hasSessionHint } from "@/lib/auth/token-store";
import { cn, firstName } from "@/lib/format";
import { Avatar, Logo } from "@/components/ui/brand";
import { Button, ButtonLink } from "@/components/ui/button";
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
 * Authenticated frame: left rail ≥ lg, floating dark dock on mobile, greeting header with search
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
          </div>
        </header>

        {!user.email_verified && <VerifyEmailBanner email={user.email} />}

        <main id="main" className="mx-auto w-full max-w-6xl px-4 pb-32 pt-2 sm:px-6 lg:px-8 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile dock: a floating dark pill, like the reference image's bottom bar. */}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 lg:hidden">
        <div className="flex items-center gap-1 rounded-full bg-navy-950 p-1.5 shadow-[0_16px_40px_-10px_rgb(0_0_0/0.6)] ring-1 ring-white/10">
          {dock.map((item) => {
            const active = isActive(pathname, item, nav);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                className={cn("relative flex size-12 items-center justify-center rounded-full transition-colors", active ? "text-navy-900" : "text-cream-100/70")}
              >
                {active && <motion.span layoutId="dock-pill" className="absolute inset-0 rounded-full bg-coral-500" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
                <span className="relative">
                  <item.icon size={20} />
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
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
