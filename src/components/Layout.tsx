"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { ApiKeySettings } from "@/components/ApiKeySettings";
import { Header } from "@/components/Header";
import { Sidebar } from "@/components/Sidebar";

export function Layout({ children }: { children: ReactNode }) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="lg:pl-72">
        <div className="mx-auto max-w-[1600px] px-4 py-4 md:px-6 md:py-6">
          <div className="space-y-6">
            <Header onOpenSettings={() => setSettingsOpen(true)} onOpenNav={() => setMobileOpen(true)} />
            <main>{children}</main>
          </div>
        </div>
      </div>
      {settingsOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-xl">
            <ApiKeySettings onClose={() => setSettingsOpen(false)} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
