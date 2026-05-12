"use client";

import { Menu, Settings2 } from "lucide-react";
import { usePathname } from "next/navigation";
import { LoadingButton } from "@/components/LoadingButton";
import { StatusBadge } from "@/components/StatusBadge";
import { useSessionStore } from "@/components/AppProviders";

const TITLES: Record<string, { title: string; description: string }> = {
  "/health": { title: "Health", description: "Operational status for the staging gateway." },
  "/accounts": { title: "Accounts", description: "Inspect business accounts and funding destinations." },
  "/sub-accounts": { title: "Sub-Accounts", description: "Create, list, and validate sub-account records." },
  "/payout": { title: "Payout", description: "Run beneficiary validation and controlled payout testing." },
  "/transactions": { title: "Transactions", description: "Monitor transaction activity and lookup references." },
};

export function Header({
  onOpenSettings,
  onOpenNav,
}: {
  onOpenSettings: () => void;
  onOpenNav: () => void;
}) {
  const pathname = usePathname();
  const { authConfigured } = useSessionStore();
  const content = TITLES[pathname] ?? {
    title: "Dashboard",
    description: "Internal API testing workspace.",
  };

  return (
    <header className="section-card">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <button type="button" onClick={onOpenNav} className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 lg:hidden">
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Rigo Collect API Tester</p>
            <h1 className="mt-1 text-2xl font-semibold text-slate-950">{content.title}</h1>
            <p className="mt-1 text-sm text-slate-500">{content.description}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge value={authConfigured ? "direct auth connected" : "direct auth missing"} />
          <LoadingButton type="button" variant="outline" onClick={onOpenSettings} className="gap-2">
            <Settings2 className="h-4 w-4" />
            Settings
          </LoadingButton>
        </div>
      </div>
    </header>
  );
}
