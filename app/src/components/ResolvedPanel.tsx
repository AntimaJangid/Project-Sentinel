import type { ServiceRecord } from "../app/page";

interface ResolvedPanelProps {
  resolved: ServiceRecord[];
}

function getDisplayTime(timestamp: string | null): string {
  if (!timestamp) {
    return "pending";
  }

  return new Date(timestamp).toLocaleString();
}

export function ResolvedPanel({ resolved }: ResolvedPanelProps): JSX.Element {
  return (
    <section className="min-h-[320px] rounded-lg border border-green-500/30 bg-green-950/20 p-4">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-normal text-green-100">Resolved by Claude</h2>
        <span className="rounded bg-green-500/20 px-2 py-1 font-mono text-xs text-green-100">{resolved.length}</span>
      </div>

      <div className="space-y-3">
        {resolved.length === 0 ? (
          <p className="text-sm text-green-100/70">No autonomous resolutions recorded yet.</p>
        ) : (
          resolved.map((service) => (
            <article key={service.serviceName} className="rounded-md border border-green-400/30 bg-black/25 p-3">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-mono text-sm font-semibold text-green-50">{service.serviceName}</h3>
                <span className="text-xs text-green-200">{service.resolutionCount} resolved</span>
              </div>
              <p className="mt-2 text-sm text-green-100/80">Last resolved {getDisplayTime(service.lastChecked)}</p>
            </article>
          ))
        )}
      </div>
    </section>
  );
}

