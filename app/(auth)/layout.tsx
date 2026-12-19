import Link from "next/link";
import { Logo } from "@/components/ui/brand";
import { Blob } from "@/components/ui/feedback";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh grid-cols-1 bg-cream-50 text-navy-900 sm:bg-cream-200 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:bg-transparent lg:text-cream-100">
      <div className="relative flex flex-col overflow-hidden lg:overflow-visible lg:px-10 lg:py-6">
        {/* Soft shapes behind the floating card on tablets. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden sm:block lg:hidden">
          <span className="absolute -right-40 -top-40 size-[520px] rounded-full bg-cream-100/80" />
          <span className="absolute -bottom-48 -left-48 size-[560px] rounded-full bg-cream-100/80" />
        </div>
        <Link href="/" className="hidden self-start lg:block">
          <Logo />
        </Link>
        <main id="main" className="relative flex flex-1 justify-center sm:items-center sm:px-6 sm:py-12 lg:px-0 lg:py-10">
          <div className="w-full sm:max-w-[460px] lg:max-w-md">{children}</div>
        </main>
      </div>
      <div aria-hidden="true" className="relative hidden overflow-hidden bg-coral-500 lg:block">
        <Blob className="absolute -left-24 top-10 size-[520px] text-coral-300" />
        <Blob className="absolute -bottom-32 -right-20 size-[480px] text-navy-900/25" />
        <div className="relative flex h-full flex-col justify-end gap-6 p-14 text-navy-900">
          <div className="w-72 rotate-[-4deg] rounded-[28px] bg-cream-100 p-6 shadow-2xl">
            <p className="text-sm font-semibold opacity-60">Available to withdraw</p>
            <p className="mt-2 text-5xl font-extrabold tracking-tight">₦48,500</p>
            <div className="mt-5 h-3 overflow-hidden rounded-full bg-navy-900/10">
              <div className="h-full w-3/4 rounded-full bg-navy-900" />
            </div>
          </div>
          <p className="max-w-md text-4xl font-extrabold leading-tight tracking-tight">Your views are worth money. Let&apos;s get you paid.</p>
        </div>
      </div>
    </div>
  );
}
