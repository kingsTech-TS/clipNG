import type { ComponentType } from "react";
import { BellIcon, ChartIcon, CompassIcon, FileIcon, FlagIcon, HomeIcon, LayersIcon, PlusIcon, SettingsIcon, ShieldIcon, UsersIcon, WalletIcon } from "@/components/ui/icons";

export interface NavItem {
  href: string;
  label: string;
  icon: ComponentType<{ size?: number }>;
  /** Shown in the mobile dock (max 5). */
  dock?: boolean;
  /** Shorter label for the mobile dock, where each tab is narrow. */
  dockLabel?: string;
  exact?: boolean;
}

export const NAV: Record<"creator" | "advertiser" | "admin", NavItem[]> = {
  creator: [
    { href: "/creator", label: "Home", icon: HomeIcon, dock: true, exact: true },
    { href: "/explore", label: "Explore", icon: CompassIcon, dock: true },
    { href: "/creator/campaigns", label: "My campaigns", dockLabel: "Campaigns", icon: LayersIcon, dock: true },
    { href: "/creator/submissions", label: "Submissions", icon: FileIcon },
    { href: "/creator/analytics", label: "Analytics", icon: ChartIcon },
    { href: "/wallet", label: "Wallet", icon: WalletIcon, dock: true },
    { href: "/settings", label: "Settings", icon: SettingsIcon, dock: true },
  ],
  advertiser: [
    { href: "/advertiser", label: "Home", icon: HomeIcon, dock: true, exact: true },
    { href: "/advertiser/campaigns", label: "Campaigns", icon: LayersIcon, dock: true },
    { href: "/advertiser/campaigns/new", label: "New campaign", dockLabel: "New", icon: PlusIcon, dock: true, exact: true },
    { href: "/advertiser/analytics", label: "Analytics", icon: ChartIcon },
    { href: "/wallet", label: "Wallet", icon: WalletIcon, dock: true },
    { href: "/settings", label: "Settings", icon: SettingsIcon, dock: true },
  ],
  admin: [
    { href: "/admin", label: "Overview", icon: HomeIcon, dock: true, exact: true },
    { href: "/admin/campaigns", label: "Campaigns", icon: LayersIcon, dock: true },
    { href: "/admin/submissions", label: "Submissions", dockLabel: "Review", icon: FlagIcon, dock: true },
    { href: "/admin/withdrawals", label: "Withdrawals", dockLabel: "Payouts", icon: WalletIcon, dock: true },
    { href: "/admin/users", label: "Users", icon: UsersIcon, dock: true },
    { href: "/admin/finance", label: "Finance", icon: ChartIcon },
    { href: "/admin/audit-logs", label: "Audit log", icon: ShieldIcon },
    { href: "/notifications", label: "Notifications", icon: BellIcon },
  ],
};

function matches(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/** Active when it matches and no more specific item in the same nav also matches. */
export function isActive(pathname: string, item: NavItem, items: NavItem[]): boolean {
  if (!matches(pathname, item)) return false;
  return !items.some((other) => other !== item && other.href.length > item.href.length && matches(pathname, other));
}
