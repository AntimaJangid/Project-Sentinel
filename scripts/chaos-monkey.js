const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");

const rootDirectory = path.join(__dirname, "..");
const databasePath = path.join(rootDirectory, "sentinel.db");
const logDirectory = path.join(rootDirectory, "services", "logs");
const chaosLogPath = path.join(logDirectory, "chaos.log");
const services = [
  {
    name: "auth-service",
    functions: ["validateToken", "getUserById", "ping"]
  },
  {
    name: "data-service",
    functions: ["fetchRecords", "processData", "ping"]
  },
  {
    name: "notify-service",
    functions: ["sendAlert", "formatMessage", "ping"]
  }
];
const bugTypes = [
  { id: "BUG_TYPE_1", label: "SYNTAX" },
  { id: "BUG_TYPE_2", label: "RENAME" },
  { id: "BUG_TYPE_3", label: "DEPENDENCY" },
  { id: "BUG_TYPE_4", label: "JSON" },
  { id: "BUG_TYPE_5", label: "LOGIC" }
];

function parseArgs(argv) {
  const options = {};

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === "--help" || arg === "-h") {
      options.help = true;
    } else if (arg === "--service") {
      options.serviceName = argv[index + 1];
      index += 1;
    } else if (arg === "--bug") {
      options.bug = argv[index + 1];
      index += 1;
    }
  }

  return options;
}

function printHelp() {
  console.log(`Usage: node scripts/chaos-monkey.js [--service <service-name>] [--bug <bug-type>]

Services:
  ${services.map((service) => service.name).join(", ")}

Bug types:
  ${bugTypes.map((bugType) => `${bugType.id} (${bugType.label})`).join(", ")}

Examples:
  node scripts/chaos-monkey.js
  node scripts/chaos-monkey.js --service notify-service --bug BUG_TYPE_4
  node scripts/chaos-monkey.js --service data-service --bug LOGIC`);
}

function selectRandom(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function selectService(serviceName) {
  if (!serviceName) {
    return selectRandom(services);
  }

  const service = services.find((candidate) => candidate.name === serviceName);

  if (!service) {
    throw new Error(`Unknown service "${serviceName}". Expected one of: ${services.map((item) => item.name).join(", ")}`);
  }

  return service;
}

function selectBugType(bug) {
  if (!bug) {
    return selectRandom(bugTypes);
  }

  const normalizedBug = bug.toUpperCase();
  const bugType = bugTypes.find((candidate) => candidate.id === normalizedBug || candidate.label === normalizedBug);

  if (!bugType) {
    throw new Error(
      `Unknown bug "${bug}". Expected one of: ${bugTypes
        .map((candidate) => `${candidate.id} or ${candidate.label}`)
        .join(", ")}`
    );
  }

  return bugType;
}

function getServicePaths(serviceName) {
  const serviceDirectory = path.join(rootDirectory, "services", serviceName);
  return {
    indexPath: path.join(serviceDirectory, "index.js"),
    configPath: path.join(serviceDirectory, "config.json")
  };
}

function applySyntaxBug(indexPath) {
  const lines = fs.readFileSync(indexPath, "utf8").split("\n");
  const insertAt = Math.floor(Math.random() * Math.max(lines.length, 1));
  lines.splice(insertAt, 0, "}{");
  fs.writeFileSync(indexPath, lines.join("\n"), "utf8");
}

function applyRenameBug(indexPath, service) {
  const source = fs.readFileSync(indexPath, "utf8");
  const functionName = selectRandom(service.functions.filter((name) => name !== "ping"));
  const pattern = new RegExp(`function\\s+${functionName}\\s*\\(`);

  if (!pattern.test(source)) {
    throw new Error(`Could not find exported function ${functionName} to rename`);
  }

  fs.writeFileSync(indexPath, source.replace(pattern, "function brokenFunction("), "utf8");
}

function applyDependencyBug(indexPath) {
  const lines = fs.readFileSync(indexPath, "utf8").split("\n");
  const requireLineIndexes = lines
    .map((line, index) => ({ line, index }))
    .filter((entry) => entry.line.includes("require("))
    .map((entry) => entry.index);

  if (requireLineIndexes.length === 0) {
    throw new Error("No require line found to delete");
  }

  lines.splice(selectRandom(requireLineIndexes), 1);
  fs.writeFileSync(indexPath, lines.join("\n"), "utf8");
}

function applyJsonBug(configPath) {
  const source = fs.readFileSync(configPath, "utf8");
  const trimmedSource = source.trimEnd();

  if (!trimmedSource.endsWith("}")) {
    throw new Error("Config JSON does not end with an object");
  }

  const corruptedSource = `${trimmedSource.slice(0, -1)},\n}\n`;
  fs.writeFileSync(configPath, corruptedSource, "utf8");
}

function applyLogicBug(indexPath) {
  const source = fs.readFileSync(indexPath, "utf8");

  if (source.includes("true")) {
    fs.writeFileSync(indexPath, source.replace("true", "false"), "utf8");
    return;
  }

  if (source.includes("false")) {
    fs.writeFileSync(indexPath, source.replace("false", "true"), "utf8");
    return;
  }

  throw new Error("No boolean literal found to invert");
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

function updateDatabase(serviceName, errorSummary) {
  const database = ensureDatabase();

  database
    .prepare(
      `UPDATE service_status
       SET status = 'CRITICAL',
           last_checked = @timestamp,
           error_summary = @errorSummary
       WHERE service_name = @serviceName`
    )
    .run({
      timestamp: new Date().toISOString(),
      errorSummary,
      serviceName
    });

  database.close();
}

fs.mkdirSync(logDirectory, { recursive: true });

const options = parseArgs(process.argv.slice(2));

if (options.help) {
  printHelp();
  process.exit(0);
}

const service = selectService(options.serviceName);
const bugType = selectBugType(options.bug);
const paths = getServicePaths(service.name);
const bugName = `${bugType.id} ${bugType.label}`;

if (bugType.id === "BUG_TYPE_1") {
  applySyntaxBug(paths.indexPath);
} else if (bugType.id === "BUG_TYPE_2") {
  applyRenameBug(paths.indexPath, service);
} else if (bugType.id === "BUG_TYPE_3") {
  applyDependencyBug(paths.indexPath);
} else if (bugType.id === "BUG_TYPE_4") {
  applyJsonBug(paths.configPath);
} else {
  applyLogicBug(paths.indexPath);
}

const timestamp = new Date().toISOString();
const affectedPath = bugType.id === "BUG_TYPE_4" ? `${service.name}/config.json` : `${service.name}/index.js`;
const errorSummary = `${bugName} applied to ${affectedPath}`;

fs.appendFileSync(chaosLogPath, `[${timestamp}] CHAOS: Applied ${bugName} to ${affectedPath}\n`, "utf8");
updateDatabase(service.name, errorSummary);

console.log(`💥 Chaos applied: ${bugName} to ${service.name}`);
