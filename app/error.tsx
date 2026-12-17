"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button, buttonClass } from "@/components/ui/button";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error ? String((error as { digest?: string }).digest ?? "") : "";
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main id="main" className="flex min-h-[60dvh] flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-3xl font-extrabold">Something went wrong</h1>
      <p className="max-w-sm opacity-70">An unexpected error stopped this page. Try again, and if it keeps happening, come back in a few minutes.</p>
      {digest && <p className="font-mono text-xs opacity-50">Ref: {digest}</p>}
      <div className="flex gap-2">
        <Button onClick={() => retry()}>Try again</Button>
        <Link href="/" className={buttonClass("secondary")}>Home</Link>
      </div>
    </main>
  );
}
