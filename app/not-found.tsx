import Link from "next/link";
import { Logo } from "@/components/ui/brand";
import { ButtonLink } from "@/components/ui/button";
import { Blob } from "@/components/ui/feedback";

export default function NotFound() {
  return (
    <main id="main" className="relative flex min-h-dvh flex-col items-center justify-center gap-6 overflow-hidden p-6 text-center">
      <Blob className="absolute left-1/2 top-1/2 size-[520px] -translate-x-1/2 -translate-y-1/2 text-coral-500/10" />
      <Link href="/" className="relative">
        <Logo />
      </Link>
      <p className="relative text-[120px] font-extrabold leading-none tracking-tight text-coral-500">404</p>
      <div className="relative">
        <h1 className="text-2xl font-extrabold">This page went viral somewhere else</h1>
        <p className="mt-2 opacity-70">We couldn&apos;t find what you were looking for.</p>
      </div>
      <div className="relative flex gap-2">
        <ButtonLink href="/">Go home</ButtonLink>
        <ButtonLink href="/explore" variant="secondary">Explore campaigns</ButtonLink>
      </div>
    </main>
  );
}
