"use client";

import { Eye, EyeOff, KeyRound, ShieldCheck, ShieldOff } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { clearCredentials, getStoredCredentials, saveCredentials } from "@/api/client";
import { useSessionStore } from "@/components/AppProviders";
import { LoadingButton } from "@/components/LoadingButton";
import { StatusBadge } from "@/components/StatusBadge";

export function ApiKeySettings({
  onClose,
}: {
  onClose?: () => void;
}) {
  const { authConfigured, refreshAuthConfigured } = useSessionStore();
  const [showSecret, setShowSecret] = useState(false);
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    const stored = getStoredCredentials();
    setClientId(stored?.clientId ?? "");
    setClientSecret(stored?.clientSecret ?? "");
  }, []);

  const canSave = useMemo(() => clientId.trim().length > 0 && clientSecret.trim().length > 0, [clientId, clientSecret]);

  function handleSave() {
    saveCredentials({
      clientId,
      clientSecret,
    });
    refreshAuthConfigured();
    setSaveMessage("Credentials saved in this browser. The app will request bearer tokens directly from Rigo.");
  }

  function handleClear() {
    clearCredentials();
    refreshAuthConfigured();
    setClientId("");
    setClientSecret("");
    setSaveMessage("Stored credentials cleared from this browser.");
  }

  return (
    <div className="section-card w-full max-w-2xl">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <p className="text-lg font-semibold text-slate-950">Direct Authentication</p>
          <p className="mt-1 text-sm text-slate-500">
            Enter your Rigo client credentials here. The tester will request bearer tokens directly from <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">/v1/auth/token</code> in the browser.
          </p>
        </div>
        <StatusBadge value={authConfigured ? "connected" : "missing"} />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-white p-2 text-blue-600 ring-1 ring-slate-200">
            <KeyRound className="h-5 w-5" />
          </div>
          <div className="w-full space-y-4">
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Client ID</label>
              <input
                type="text"
                value={clientId}
                onChange={(event) => setClientId(event.target.value)}
                placeholder="Enter your Rigo client ID"
                className="h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Client Secret</label>
              <div className="flex gap-2">
                <input
                  type={showSecret ? "text" : "password"}
                  value={clientSecret}
                  onChange={(event) => setClientSecret(event.target.value)}
                  placeholder="Enter your Rigo client secret"
                  className="h-12 flex-1 rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />
                <button
                  type="button"
                  onClick={() => setShowSecret((current) => !current)}
                  className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:text-slate-900"
                  aria-label={showSecret ? "Hide client secret" : "Show client secret"}
                >
                  {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <p className="text-sm text-slate-600">
              Stored locally in this browser for convenience. Because you asked for direct calls, these credentials stay client-side in local storage instead of going through a local proxy.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2 text-sm">
        {authConfigured ? <ShieldCheck className="h-4 w-4 text-emerald-600" /> : <ShieldOff className="h-4 w-4 text-amber-600" />}
        <span className="text-slate-600">{authConfigured ? "Direct credentials are configured." : "Direct credentials are not configured yet."}</span>
      </div>

      {saveMessage ? (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
          {saveMessage}
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-3">
        <LoadingButton type="button" onClick={handleSave} disabled={!canSave}>
          Save Credentials
        </LoadingButton>
        <LoadingButton type="button" variant="outline" onClick={handleClear}>
          Clear Credentials
        </LoadingButton>
        {onClose ? (
          <LoadingButton type="button" variant="ghost" onClick={onClose}>
            Close
          </LoadingButton>
        ) : null}
      </div>
    </div>
  );
}
