"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { HealthGrid } from "../components/HealthGrid";
import { IncidentPanel } from "../components/IncidentPanel";
import { ResolvedPanel } from "../components/ResolvedPanel";

export type ServiceStatus = "HEALTHY" | "WARNING" | "CRITICAL" | "INVESTIGATING";

export interface ServiceRecord {
  serviceName: string;
  status: ServiceStatus;
  lastChecked: string | null;
  errorSummary: string | null;
  resolvedBy: string | null;
  resolutionCount: number;
}

export interface StatusResponse {
  services: ServiceRecord[];
  incidents: ServiceRecord[];
  resolved: ServiceRecord[];
  lastUpdated: string;
}

const emptyStatus: StatusResponse = {
  services: [],
  incidents: [],
  resolved: [],
  lastUpdated: new Date(0).toISOString()
};

export default function Page(): JSX.Element {
  const [status, setStatus] = useState<StatusResponse>(emptyStatus);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadStatus = useCallback(async (): Promise<void> => {
    try {
      const response = await fetch("/api/status", { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`Status request failed with ${response.status}`);
      }

      const payload = (await response.json()) as StatusResponse;
      setStatus(payload);
      setErrorMessage(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown dashboard polling error";
      setErrorMessage(message);
    }
  }, []);

  useEffect((): (() => void) => {
    void loadStatus();
    const intervalId = window.setInterval((): void => {
      void loadStatus();
    }, 5000);

    return (): void => {
      window.clearInterval(intervalId);
    };
  }, [loadStatus]);

  const allHealthy = useMemo((): boolean => {
    return status.services.length === 3 && status.services.every((service) => service.status === "HEALTHY");
  }, [status.services]);

  return (
    <main className="min-h-screen bg-[#0a0a0a] px-4 py-6 text-neutral-100 sm:px-6 lg:px-8">
      <section className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <header className="flex flex-col gap-4 border-b border-neutral-800 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-center gap-4">
            <span
              className={`h-3 w-3 rounded-full ${allHealthy ? "animate-pulse bg-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.8)]" : "bg-red-500"}`}
              aria-label={allHealthy ? "All services healthy" : "Incidents active"}
            />
            <div>
              <h1 className="font-mono text-4xl font-semibold tracking-normal text-white sm:text-5xl">SENTINEL</h1>
              <p className="mt-1 text-sm text-neutral-400">
                Last updated {new Date(status.lastUpdated).toLocaleTimeString()}
              </p>
            </div>
          </div>
          {errorMessage ? (
            <p className="rounded border border-yellow-500/30 bg-yellow-950/20 px-3 py-2 text-sm text-yellow-200">
              {errorMessage}
            </p>
          ) : null}
        </header>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <IncidentPanel incidents={status.incidents} />
          <ResolvedPanel resolved={status.resolved} />
          <HealthGrid services={status.services} />
        </div>
      </section>
    </main>
  );
}

