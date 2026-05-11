const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");

const rootDirectory = path.join(__dirname, "..");
const databasePath = path.join(rootDirectory, "sentinel.db");
const logDirectory = path.join(rootDirectory, "services", "logs");
const healthLogPath = path.join(logDirectory, "health.log");
const services = [
  { name: "auth-service", modulePath: path.join(rootDirectory, "services", "auth-service", "index.js") },
  { name: "data-service", modulePath: path.join(rootDirectory, "services", "data-service", "index.js") },
  { name: "notify-service", modulePath: path.join(rootDirectory, "services", "notify-service", "index.js") }
];

function ensureLogDirectory() {
  fs.mkdirSync(logDirectory, { recursive: true });
}

function ensureDatabase() {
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

  for (const service of services) {
    insertService.run(service.name, timestamp);
  }

  return database;
}

function clearServiceFromCache(modulePath) {
  const resolvedPath = require.resolve(modulePath);
  delete require.cache[resolvedPath];
}

function checkService(service) {
  const timestamp = new Date().toISOString();

  try {
    clearServiceFromCache(service.modulePath);
    const serviceModule = require(service.modulePath);

    if (!serviceModule || typeof serviceModule.ping !== "function") {
      throw new Error("ping function is missing");
    }

    serviceModule.ping();
    return {
      serviceName: service.name,
      status: "HEALTHY",
      lastChecked: timestamp,
      errorSummary: null
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      serviceName: service.name,
      status: "CRITICAL",
      lastChecked: timestamp,
      errorSummary: message
    };
  }
}

function writeResult(database, result) {
  database
    .prepare(
      `UPDATE service_status
       SET status = @status,
           last_checked = @lastChecked,
           error_summary = @errorSummary
       WHERE service_name = @serviceName`
    )
    .run(result);
}

function appendHealthLog(results) {
  const lines = results.map((result) => {
    const summary = result.errorSummary ? ` | ${result.errorSummary}` : "";
    return `[${result.lastChecked}] HEALTH: ${result.serviceName} ${result.status}${summary}`;
  });

  fs.appendFileSync(healthLogPath, `${lines.join("\n")}\n`, "utf8");
}

ensureLogDirectory();
const database = ensureDatabase();
const results = services.map(checkService);

for (const result of results) {
  writeResult(database, result);
}

database.close();
appendHealthLog(results);

console.table(
  results.map((result) => ({
    service: result.serviceName,
    status: result.status,
    error_summary: result.errorSummary || ""
  }))
);

