#!/usr/bin/env node
const path = require("path");
const Database = require("better-sqlite3");
const { McpServer } = require("@modelcontextprotocol/sdk/server/mcp.js");
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
const { z } = require("zod");

const databasePath = path.join(__dirname, "..", "sentinel.db");
const serviceNames = ["auth-service", "data-service", "notify-service"];
const statuses = ["HEALTHY", "WARNING", "CRITICAL", "INVESTIGATING"];

function openDatabase() {
  const database = new Database(databasePath);
  database.exec(`
    CREATE TABLE IF NOT EXISTS service_status (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      service_name TEXT UNIQUE NOT NULL,
      status TEXT DEFAULT 'HEALTHY',
      last_checked TEXT,
      error_summary TEXT,
      resolved_by TEXT DEFAULT NULL,
      resolution_count INTEGER DEFAULT 0
    );
  `);

  const insertService = database.prepare(`
    INSERT INTO service_status (service_name, status, last_checked, error_summary)
    VALUES (?, 'HEALTHY', ?, NULL)
    ON CONFLICT(service_name) DO NOTHING
  `);
  const timestamp = new Date().toISOString();

  for (const serviceName of serviceNames) {
    insertService.run(serviceName, timestamp);
  }

  return database;
}

function getServiceRows() {
  const database = openDatabase();

  try {
    return database
      .prepare(
        `SELECT service_name AS serviceName,
                status,
                last_checked AS lastChecked,
                error_summary AS errorSummary,
                resolved_by AS resolvedBy,
                resolution_count AS resolutionCount
         FROM service_status
         ORDER BY service_name ASC`
      )
      .all();
  } finally {
    database.close();
  }
}

function textResult(payload) {
  return {
    content: [
      {
        type: "text",
        text: typeof payload === "string" ? payload : JSON.stringify(payload, null, 2)
      }
    ]
  };
}

const server = new McpServer({
  name: "sentinel-sqlite",
  version: "1.0.0"
});

server.registerResource(
  "sentinel-status",
  "sentinel://service-status",
  {
    title: "Sentinel Service Status",
    description: "Current status rows from sentinel.db",
    mimeType: "application/json"
  },
  async () => ({
    contents: [
      {
        uri: "sentinel://service-status",
        text: JSON.stringify(getServiceRows(), null, 2)
      }
    ]
  })
);

server.registerResource(
  "sentinel-incidents",
  "sentinel://active-incidents",
  {
    title: "Sentinel Active Incidents",
    description: "Services currently marked CRITICAL or INVESTIGATING",
    mimeType: "application/json"
  },
  async () => ({
    contents: [
      {
        uri: "sentinel://active-incidents",
        text: JSON.stringify(
          getServiceRows().filter((service) => service.status === "CRITICAL" || service.status === "INVESTIGATING"),
          null,
          2
        )
      }
    ]
  })
);

server.registerTool(
  "sentinel_list_statuses",
  {
    description: "Read all service_status rows from sentinel.db.",
    inputSchema: {}
  },
  async () => textResult({ services: getServiceRows(), lastUpdated: new Date().toISOString() })
);

server.registerTool(
  "sentinel_list_incidents",
  {
    description: "Read active CRITICAL and INVESTIGATING incidents from sentinel.db.",
    inputSchema: {}
  },
  async () =>
    textResult({
      incidents: getServiceRows().filter(
        (service) => service.status === "CRITICAL" || service.status === "INVESTIGATING"
      ),
      lastUpdated: new Date().toISOString()
    })
);

server.registerTool(
  "sentinel_update_status",
  {
    description: "Update a service status row in sentinel.db.",
    inputSchema: {
      serviceName: z.enum(serviceNames).describe("Service name to update."),
      status: z.enum(statuses).describe("New service status."),
      errorSummary: z.string().nullable().optional().describe("Current error summary, or null when healthy."),
      resolvedBy: z.string().nullable().optional().describe("Resolver name, such as Claude Agent."),
      incrementResolution: z.boolean().optional().describe("Increment resolution_count by 1.")
    }
  },
  async ({ serviceName, status, errorSummary = null, resolvedBy = null, incrementResolution = false }) => {
    const database = openDatabase();
    const timestamp = new Date().toISOString();

    try {
      database
        .prepare(
          `UPDATE service_status
           SET status = @status,
               last_checked = @timestamp,
               error_summary = @errorSummary,
               resolved_by = @resolvedBy,
               resolution_count = resolution_count + @resolutionIncrement
           WHERE service_name = @serviceName`
        )
        .run({
          serviceName,
          status,
          timestamp,
          errorSummary,
          resolvedBy,
          resolutionIncrement: incrementResolution ? 1 : 0
        });

      return textResult({
        updated: true,
        serviceName,
        status,
        lastChecked: timestamp
      });
    } finally {
      database.close();
    }
  }
);

server.registerTool(
  "sentinel_mark_investigating",
  {
    description: "Mark a service as INVESTIGATING in sentinel.db.",
    inputSchema: {
      serviceName: z.enum(serviceNames).describe("Service name to mark investigating."),
      errorSummary: z.string().optional().describe("Incident context for the dashboard.")
    }
  },
  async ({ serviceName, errorSummary = "Claude Agent investigating incident" }) => {
    const database = openDatabase();
    const timestamp = new Date().toISOString();

    try {
      database
        .prepare(
          `UPDATE service_status
           SET status = 'INVESTIGATING',
               last_checked = @timestamp,
               error_summary = @errorSummary,
               resolved_by = NULL
           WHERE service_name = @serviceName`
        )
        .run({ serviceName, timestamp, errorSummary });

      return textResult({ serviceName, status: "INVESTIGATING", lastChecked: timestamp });
    } finally {
      database.close();
    }
  }
);

server.registerTool(
  "sentinel_mark_resolved",
  {
    description: "Mark a service HEALTHY, resolved by Claude Agent, and increment resolution_count.",
    inputSchema: {
      serviceName: z.enum(serviceNames).describe("Resolved service name.")
    }
  },
  async ({ serviceName }) => {
    const database = openDatabase();
    const timestamp = new Date().toISOString();

    try {
      database
        .prepare(
          `UPDATE service_status
           SET status = 'HEALTHY',
               last_checked = @timestamp,
               error_summary = NULL,
               resolved_by = 'Claude Agent',
               resolution_count = resolution_count + 1
           WHERE service_name = @serviceName`
        )
        .run({ serviceName, timestamp });

      return textResult({ serviceName, status: "HEALTHY", resolvedBy: "Claude Agent", lastChecked: timestamp });
    } finally {
      database.close();
    }
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Sentinel SQLite MCP server running on stdio");
}

main().catch((error) => {
  console.error("Sentinel SQLite MCP server failed:", error);
  process.exit(1);
});

