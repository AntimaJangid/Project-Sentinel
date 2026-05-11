import Database from "better-sqlite3";
import { NextResponse } from "next/server";
import path from "node:path";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type ServiceStatus = "HEALTHY" | "WARNING" | "CRITICAL" | "INVESTIGATING";

interface ServiceStatusRow {
  service_name: string;
  status: ServiceStatus;
  last_checked: string | null;
  error_summary: string | null;
  resolved_by: string | null;
  resolution_count: number;
}

interface ServiceRecord {
  serviceName: string;
  status: ServiceStatus;
  lastChecked: string | null;
  errorSummary: string | null;
  resolvedBy: string | null;
  resolutionCount: number;
}

interface StatusPayload {
  services: ServiceRecord[];
  incidents: ServiceRecord[];
  resolved: ServiceRecord[];
  lastUpdated: string;
}

function getDatabasePath(): string {
  const currentDirectory = process.cwd();
  return currentDirectory.endsWith(`${path.sep}app`)
    ? path.join(currentDirectory, "..", "sentinel.db")
    : path.join(currentDirectory, "sentinel.db");
}

function mapRow(row: ServiceStatusRow): ServiceRecord {
  return {
    serviceName: row.service_name,
    status: row.status,
    lastChecked: row.last_checked,
    errorSummary: row.error_summary,
    resolvedBy: row.resolved_by,
    resolutionCount: row.resolution_count
  };
}

export async function GET(): Promise<NextResponse<StatusPayload>> {
  const database = new Database(getDatabasePath(), { readonly: true, fileMustExist: true });

  try {
    const rows = database
      .prepare(
        `SELECT service_name, status, last_checked, error_summary, resolved_by, resolution_count
         FROM service_status
         ORDER BY service_name ASC`
      )
      .all() as ServiceStatusRow[];

    const services = rows.map(mapRow);
    const payload: StatusPayload = {
      services,
      incidents: services.filter((service) => service.status === "CRITICAL"),
      resolved: services.filter((service) => service.status === "HEALTHY" && service.resolvedBy === "Claude Agent"),
      lastUpdated: new Date().toISOString()
    };

    return NextResponse.json(payload);
  } finally {
    database.close();
  }
}

