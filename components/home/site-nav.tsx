"use client";

import { motion, useMotionValueEvent, useScroll } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { homeFor, useAuth } from "@/lib/auth/auth-provider";
import { cn } from "@/lib/format";
import { Logo } from "@/components/ui/brand";
import { ButtonLink } from "@/components/ui/button";

/** Marketing nav: transparent at the top, a floating Navy pill once scrolled (implement.md §3.2). */
export function SiteNav() {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 24));
  const { user } = useAuth();

  return (
    <div className="fixed inset-x-0 top-3 z-40 flex justify-center px-3">
      <motion.nav
        aria-label="Site"
        animate={{ maxWidth: scrolled ? 920 : 1200 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "flex w-full items-center gap-6 rounded-full px-4 py-2.5 transition-[background-color,box-shadow] duration-300",
          scrolled ? "bg-navy-950/90 shadow-[0_16px_40px_-14px_rgb(0_0_0/0.7)] ring-1 ring-white/10 backdrop-blur-md" : "bg-transparent",
        )}
      >
        <Link href="/" className="shrink-0 pl-2">
          <Logo />
        </Link>
        <div className="hidden items-center gap-1 text-sm font-semibold text-cream-100/75 md:flex">
          <Link href="/explore" className="rounded-full px-3 py-2 hover:text-cream-100">
            Explore
          </Link>
          <Link href="/#creators" className="rounded-full px-3 py-2 hover:text-cream-100">
            For creators
          </Link>
          <Link href="/#brands" className="rounded-full px-3 py-2 hover:text-cream-100">
            For brands
          </Link>
          <Link href="/#faq" className="rounded-full px-3 py-2 hover:text-cream-100">
            FAQ
          </Link>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <ButtonLink href={homeFor(user.role)} size="sm">
              Open dashboard
            </ButtonLink>
          ) : (
            <>
              <Link href="/login" className="hidden rounded-full px-4 py-2 text-sm font-bold hover:bg-white/10 sm:block">
                Log in
              </Link>
              <ButtonLink href="/signup" size="sm">
                Get started
              </ButtonLink>
            </>
          )}
        </div>
      </motion.nav>
    </div>
  );
}
