import type { ServiceRecord, ServiceStatus } from "../app/page";

interface HealthGridProps {
  services: ServiceRecord[];
}

const statusStyles: Record<ServiceStatus, string> = {
  HEALTHY: "border-green-400/40 bg-green-500/20 text-green-100",
  WARNING: "border-yellow-400/40 bg-yellow-500/20 text-yellow-100",
  CRITICAL: "border-red-400/40 bg-red-500/20 text-red-100",
  INVESTIGATING: "border-yellow-400/40 bg-yellow-500/20 text-yellow-100"
};

function formatTime(timestamp: string | null): string {
  if (!timestamp) {
    return "never";
  }

  return new Date(timestamp).toLocaleTimeString();
}

export function HealthGrid({ services }: HealthGridProps): JSX.Element {
  return (
    <section className="min-h-[320px] rounded-lg border border-blue-500/30 bg-blue-950/20 p-4">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-normal text-blue-100">System Health</h2>
        <span className="rounded bg-blue-500/20 px-2 py-1 font-mono text-xs text-blue-100">{services.length}/3</span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1">
        {services.map((service) => (
          <article
            key={service.serviceName}
            className={`min-h-[112px] rounded-md border p-3 ${statusStyles[service.status]}`}
          >
            <div className="flex h-full flex-col justify-between">
              <div>
                <h3 className="break-words font-mono text-sm font-semibold">{service.serviceName}</h3>
                <p className="mt-1 text-xs uppercase tracking-normal opacity-80">{service.status}</p>
              </div>
              <p className="mt-4 text-xs opacity-75">Checked {formatTime(service.lastChecked)}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

