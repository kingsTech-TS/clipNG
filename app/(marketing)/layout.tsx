import Link from "next/link";
import { SiteNav } from "@/components/home/site-nav";
import { Logo } from "@/components/ui/brand";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-cream-100 focus:px-4 focus:py-2 focus:text-navy-900">
        Skip to content
      </a>
      <SiteNav />
      <main id="main">{children}</main>
      <footer className="mt-24 border-t border-white/[0.06]">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-12 sm:flex-row sm:justify-between">
          <div className="max-w-xs">
            <Logo />
            <p className="mt-3 text-sm text-cream-100/60">Get paid for the views you bring. Built for Nigerian creators and the brands that need them.</p>
          </div>
          <div className="grid grid-cols-2 gap-10 text-sm">
            <div className="flex flex-col gap-2">
              <p className="font-bold">Product</p>
              <Link href="/explore" className="text-cream-100/60 hover:text-cream-100">
                Explore campaigns
              </Link>
              <Link href="/signup?role=creator" className="text-cream-100/60 hover:text-cream-100">
                Start earning
              </Link>
              <Link href="/signup?role=advertiser" className="text-cream-100/60 hover:text-cream-100">
                Launch a campaign
              </Link>
            </div>
            <div className="flex flex-col gap-2">
              <p className="font-bold">Account</p>
              <Link href="/login" className="text-cream-100/60 hover:text-cream-100">
                Log in
              </Link>
              <Link href="/forgot-password" className="text-cream-100/60 hover:text-cream-100">
                Reset password
              </Link>
              <Link href="/#faq" className="text-cream-100/60 hover:text-cream-100">
                FAQ
              </Link>
            </div>
          </div>
        </div>
        <div className="flex flex-col items-center gap-2 pb-10 text-xs text-cream-100/40">
          <nav aria-label="Legal" className="flex gap-4">
            <Link href="/terms" className="hover:text-cream-100">Terms of Service</Link>
            <Link href="/privacy" className="hover:text-cream-100">Privacy Policy</Link>
          </nav>
          <p>© clipNG. Payments in naira via Paystack.</p>
        </div>
      </footer>
    </>
  );
}
