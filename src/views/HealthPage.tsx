"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, Server } from "lucide-react";
import { getHealth } from "@/api/healthApi";
import { useSessionStore } from "@/components/AppProviders";
import { ErrorPanel } from "@/components/ErrorPanel";
import { LoadingButton } from "@/components/LoadingButton";
import { ResponsePanel } from "@/components/ResponsePanel";
import { MetricCard, SectionHeading, SurfaceCard } from "@/components/SurfaceCard";
import { NestError, HealthResponse } from "@/types/api";
import { formatDateTime } from "@/utils/formatters";

export function HealthPage() {
  const { responses, setResponse } = useSessionStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<NestError | null>(null);
  const [lastChecked, setLastChecked] = useState<string | null>(null);
  const [hasAttemptedAutoload, setHasAttemptedAutoload] = useState(false);
  const health = responses.health as HealthResponse | undefined;

  const onCheckHealth = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await getHealth();
      setResponse("health", result);
      setLastChecked(new Date().toISOString());
    } catch (nextError) {
      setError(nextError as NestError);
    } finally {
      setIsLoading(false);
    }
  }, [setResponse]);

  useEffect(() => {
    if (health || isLoading || hasAttemptedAutoload) {
      return;
    }

    setHasAttemptedAutoload(true);
    void onCheckHealth();
  }, [hasAttemptedAutoload, health, isLoading, onCheckHealth]);

  return (
    <div className="space-y-4">
      <SurfaceCard>
        <SectionHeading
          title="Gateway Health Overview"
          description="Check the current health of the staging gateway without authentication."
          actions={<LoadingButton isLoading={isLoading} onClick={onCheckHealth}>Check Health</LoadingButton>}
        />
        <ErrorPanel error={error} />
        {health ? (
          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <MetricCard label="Service Status" value={health.status} />
            <MetricCard label="Service Name" value={health.service} />
            <MetricCard label="Last Checked" value={lastChecked ? formatDateTime(lastChecked) : "Now"} />
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Operational View</p>
              <div className="mt-4 flex items-center gap-3 text-slate-700">
                <div className="rounded-xl bg-white p-2 text-blue-600 ring-1 ring-slate-200">
                  <Activity className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900">Gateway responding</p>
                  <p className="text-xs text-slate-500">Ready for endpoint testing</p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-500 ring-1 ring-slate-200">
              <Server className="h-5 w-5" />
            </div>
            <p className="mt-4 text-sm font-medium text-slate-900">No health check run yet</p>
            <p className="mt-1 text-sm text-slate-500">Run the health check to see the service status and raw gateway response.</p>
          </div>
        )}
      </SurfaceCard>
      <ResponsePanel data={health} />
    </div>
  );
}
