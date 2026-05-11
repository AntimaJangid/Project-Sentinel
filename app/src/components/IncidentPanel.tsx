import type { ServiceRecord } from "../app/page";

interface IncidentPanelProps {
  incidents: ServiceRecord[];
}

function getTimeSince(timestamp: string | null): string {
  if (!timestamp) {
    return "unknown";
  }

  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - new Date(timestamp).getTime()) / 1000));
  if (elapsedSeconds < 60) {
    return `${elapsedSeconds}s`;
  }

  const elapsedMinutes = Math.floor(elapsedSeconds / 60);
  if (elapsedMinutes < 60) {
    return `${elapsedMinutes}m`;
  }

  return `${Math.floor(elapsedMinutes / 60)}h`;
}

export function IncidentPanel({ incidents }: IncidentPanelProps): JSX.Element {
  return (
    <section className="min-h-[320px] rounded-lg border border-red-500/30 bg-red-950/20 p-4">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-normal text-red-100">Active Incidents</h2>
        <span className="rounded bg-red-500/20 px-2 py-1 font-mono text-xs text-red-100">{incidents.length}</span>
      </div>

      <div className="space-y-3">
        {incidents.length === 0 ? (
          <p className="text-sm text-red-100/70">No critical services detected.</p>
        ) : (
          incidents.map((incident) => (
            <article
              key={incident.serviceName}
              className="animate-pulse rounded-md border border-red-400/30 bg-black/25 p-3"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-mono text-sm font-semibold text-red-50">{incident.serviceName}</h3>
                <span className="text-xs text-red-200">{getTimeSince(incident.lastChecked)} ago</span>
              </div>
              <p className="mt-2 text-sm leading-6 text-red-100/80">
                {incident.errorSummary ?? "Critical error pending diagnosis."}
              </p>
            </article>
          ))
        )}
      </div>
    </section>
  );
}

