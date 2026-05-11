const path = require("path");
const Database = require("better-sqlite3");

const databasePath = path.join(__dirname, "..", "sentinel.db");
const serviceNames = ["auth-service", "data-service", "notify-service"];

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
  VALUES (@serviceName, 'HEALTHY', @lastChecked, NULL)
  ON CONFLICT(service_name) DO NOTHING
`);

const timestamp = new Date().toISOString();
const transaction = database.transaction(() => {
  for (const serviceName of serviceNames) {
    insertService.run({ serviceName, lastChecked: timestamp });
  }
});

transaction();
database.close();

console.log("✅ Database initialized with 3 services");

