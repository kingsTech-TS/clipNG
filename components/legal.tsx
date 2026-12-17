import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Who publishes the legal pages. Fill these in before launch: they are shown on /terms and /privacy.
 */
export const LEGAL = {
  /** Registered business name, e.g. "clipNG Technologies Ltd". */
  entity: "clipNG",
  /** Inbox for privacy requests and legal notices. Set NEXT_PUBLIC_LEGAL_EMAIL; the fallback is a placeholder. */
  email: process.env.NEXT_PUBLIC_LEGAL_EMAIL || "legal@clipng.example",
  /** Date of the current version of both documents. */
  updated: "17 December 2026",
};

export interface LegalSection {
  id: string;
  title: string;
  body: ReactNode;
}

/** Shared layout for /terms and /privacy: title, date, table of contents, numbered sections. */
export function LegalDoc({ title, intro, sections, other }: { title: string; intro: ReactNode; sections: LegalSection[]; other: { href: string; label: string } }) {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-28 sm:px-6">
      <header className="max-w-3xl">
        <p className="text-sm font-semibold text-cream-100/60">Last updated {LEGAL.updated}</p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">{title}</h1>
        <div className="mt-4 text-cream-100/80">{intro}</div>
      </header>

      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav aria-label="On this page" className="lg:sticky lg:top-28 lg:self-start">
          <ol className="flex flex-col gap-1 text-sm">
            {sections.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="block rounded-full px-3 py-1.5 text-cream-100/60 hover:bg-white/[0.06] hover:text-cream-100">
                  {i + 1}. {s.title}
                </a>
              </li>
            ))}
          </ol>
          <Link href={other.href} className="mt-4 block px-3 text-sm font-bold text-coral-300 hover:underline">
            {other.label} →
          </Link>
        </nav>

        <article className="flex max-w-3xl flex-col gap-4">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="scroll-mt-28 rounded-[28px] bg-cream-100 p-6 text-navy-900 sm:p-8">
              <h2 className="text-xl font-extrabold">
                {i + 1}. {s.title}
              </h2>
              <div className="legal-prose mt-3 flex flex-col gap-3 text-sm leading-relaxed [&_a]:font-semibold [&_a]:underline [&_li]:ml-5 [&_li]:list-disc [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5">
                {s.body}
              </div>
            </section>
          ))}
        </article>
      </div>
    </div>
  );
}

export const MailTo = () => <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>;
