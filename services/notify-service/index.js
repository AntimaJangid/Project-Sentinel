const fs = require("fs");
const path = require("path");
const config = require("./config.json");

function assertConfig() {
  if (config.enabled !== true || !config.logFile || !config.templates) {
    throw new Error("notify-service config is invalid");
  }
}

function ensureLogDirectory() {
  const logPath = path.resolve(__dirname, config.logFile);
  fs.mkdirSync(path.dirname(logPath), { recursive: true });
  return logPath;
}

function formatMessage(template, vars) {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    const value = vars[key];
    return value === undefined || value === null ? match : String(value);
  });
}

function sendAlert(message, level) {
  assertConfig();
  const selectedLevel = level || config.defaultLevel;
  const formattedMessage = formatMessage(config.templates.incident, {
    level: selectedLevel.toUpperCase(),
    service: "notify-service",
    message
  });
  const logPath = ensureLogDirectory();

  fs.appendFileSync(logPath, `${new Date().toISOString()} ${formattedMessage}\n`, "utf8");
  return {
    delivered: true,
    level: selectedLevel,
    message: formattedMessage
  };
}

function ping() {
  assertConfig();
  ensureLogDirectory();

  return { status: "ok", service: "notify" };
}

module.exports = {
  sendAlert,
  formatMessage,
  ping
};
