"use client";

import { Command } from "cmdk";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import type { CampaignCard, Page } from "@/lib/api/types";
import { formatNairaWhole } from "@/lib/money";
import { Modal } from "./modal";
import { SearchIcon } from "./icons";
import type { NavItem } from "@/components/app/nav-items";

/** ⌘K / Ctrl+K: jump to a page or search campaigns (implement.md §2.5). */
export function CommandBar({ nav }: { nav: NavItem[] }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<CampaignCard[]>([]);
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      api<Page<CampaignCard>>("/campaigns/search", { query: { q: term, limit: 6 }, anonymous: true, signal: ctrl.signal })
        .then((r) => setResults(r.items))
        .catch(() => {});
    }, 300);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  const go = (href: string) => {
    setOpen(false);
    setQ("");
    router.push(href);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hidden h-11 items-center gap-2 rounded-full bg-white/[0.07] px-4 text-sm text-cream-100/70 transition-colors hover:bg-white/[0.12] md:flex"
      >
        <SearchIcon size={16} />
        Search
        <kbd className="ml-6 rounded-md bg-white/10 px-1.5 py-0.5 font-sans text-[11px]">Ctrl K</kbd>
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Search">
        <Command shouldFilter={false} label="Search clipNG" className="flex flex-col gap-3">
          <Command.Input
            value={q}
            onValueChange={setQ}
            placeholder="Campaigns, pages…"
            className="h-12 w-full rounded-[18px] bg-cream-50 px-4 text-navy-900 ring-1 ring-navy-900/10 focus:outline-none focus:ring-2 focus:ring-coral-500"
          />
          <Command.List className="max-h-80 overflow-y-auto">
            <Command.Empty className="py-6 text-center text-sm opacity-60">No matches.</Command.Empty>
            {q.trim().length >= 2 && results.length > 0 && (
              <Command.Group heading="Campaigns" className="mb-2 text-xs font-bold uppercase tracking-wide opacity-80 [&_[cmdk-group-items]]:mt-1">
                {results.map((c) => (
                  <Command.Item
                    key={c.id}
                    value={`campaign-${c.id}`}
                    onSelect={() => go(`/campaigns/${c.id}`)}
                    className="flex cursor-pointer items-center justify-between rounded-[14px] px-3 py-2.5 text-sm font-semibold normal-case tracking-normal data-[selected=true]:bg-navy-900 data-[selected=true]:text-cream-100"
                  >
                    <span className="truncate">{c.title}</span>
                    <span className="ml-3 shrink-0 tabular opacity-70">{formatNairaWhole(c.payout_per_1000_views)}/1k</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
            <Command.Group heading="Go to" className="text-xs font-bold uppercase tracking-wide opacity-80 [&_[cmdk-group-items]]:mt-1">
              {nav
                .filter((n) => !q || n.label.toLowerCase().includes(q.toLowerCase()))
                .map((n) => (
                  <Command.Item
                    key={n.href}
                    value={n.href}
                    onSelect={() => go(n.href)}
                    className="flex cursor-pointer items-center gap-3 rounded-[14px] px-3 py-2.5 text-sm font-semibold normal-case tracking-normal data-[selected=true]:bg-navy-900 data-[selected=true]:text-cream-100"
                  >
                    <n.icon size={16} />
                    {n.label}
                  </Command.Item>
                ))}
            </Command.Group>
          </Command.List>
        </Command>
      </Modal>
    </>
  );
}
