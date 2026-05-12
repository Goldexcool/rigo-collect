"use client";

import type { ReactNode } from "react";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { hasStoredCredentials, RIGO_AUTH_CHANGED_EVENT } from "@/api/client";
import { PayoutDestination } from "@/types/api";

interface SessionState {
  authConfigured: boolean;
  refreshAuthConfigured: () => void;
  responses: Record<string, unknown>;
  setResponse: (key: string, value: unknown) => void;
  resolvedDestination: PayoutDestination | null;
  setResolvedDestination: (value: PayoutDestination | null) => void;
}

const SessionContext = createContext<SessionState | undefined>(undefined);

export function AppProviders({ children }: { children: ReactNode }) {
  const [authConfigured, setAuthConfigured] = useState(false);
  const [responses, setResponses] = useState<Record<string, unknown>>({});
  const [resolvedDestination, setResolvedDestination] = useState<PayoutDestination | null>(null);

  useEffect(() => {
    const syncAuthState = () => {
      setAuthConfigured(hasStoredCredentials());
    };

    syncAuthState();
    window.addEventListener("storage", syncAuthState);
    window.addEventListener(RIGO_AUTH_CHANGED_EVENT, syncAuthState);

    return () => {
      window.removeEventListener("storage", syncAuthState);
      window.removeEventListener(RIGO_AUTH_CHANGED_EVENT, syncAuthState);
    };
  }, []);

  const value = useMemo<SessionState>(
    () => ({
      authConfigured,
      refreshAuthConfigured: () => setAuthConfigured(hasStoredCredentials()),
      responses,
      setResponse: (key, nextValue) => {
        setResponses((current) => ({ ...current, [key]: nextValue }));
      },
      resolvedDestination,
      setResolvedDestination,
    }),
    [authConfigured, resolvedDestination, responses],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSessionStore() {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error("useSessionStore must be used within AppProviders");
  }

  return context;
}
