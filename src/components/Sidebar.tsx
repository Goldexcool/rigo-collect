"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, ArrowRightLeft, Landmark, ReceiptText, WalletCards, X } from "lucide-react";
import clsx from "clsx";

const items = [
  { href: "/health", label: "Health", icon: Activity },
  { href: "/accounts", label: "Accounts", icon: WalletCards },
  { href: "/sub-accounts", label: "Sub-Accounts", icon: Landmark },
  { href: "/payout", label: "Payout", icon: ArrowRightLeft },
  { href: "/transactions", label: "Transactions", icon: ReceiptText },
];

export function Sidebar({
  mobileOpen,
  onClose,
}: {
  mobileOpen: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();

  return (
    <>
      <div
        className={clsx(
          "fixed inset-0 z-30 bg-slate-950/40 transition lg:hidden",
          mobileOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onClose}
      />
      <aside
        className={clsx(
          "fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-[#1E293B] bg-[#0F172A] px-5 py-6 text-white transition duration-200 lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="mb-8 flex items-start justify-between gap-3">
          <div>
            <p className="text-xl font-semibold">Rigo Collect</p>
            <p className="mt-1 text-sm text-slate-400">API Tester</p>
          </div>
          <button type="button" onClick={onClose} className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 text-slate-400 lg:hidden">
            <X className="h-4 w-4" />
          </button>
        </div>
        <nav className="space-y-1.5">
          {items.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={clsx(
                  "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition",
                  active
                    ? "bg-[#2563EB] text-white"
                    : "text-slate-300 hover:bg-[#1E293B] hover:text-white",
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto rounded-2xl border border-[#334155] bg-[#1E293B] p-4">
          <p className="text-sm font-medium text-slate-200">Internal operations workspace</p>
          <p className="mt-2 text-xs leading-5 text-slate-400">
            Test staging endpoints, review raw responses, and validate merchant flows from one place.
          </p>
        </div>
      </aside>
    </>
  );
}
