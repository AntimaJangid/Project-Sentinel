const fs = require("fs");
const path = require("path");

const notifyLog = path.resolve(__dirname, "../../logs/notify.log");
const configPath = path.resolve(__dirname, "../config.json");

function loadService() {
  jest.resetModules();
  return require("../index");
}

beforeEach(() => {
  if (fs.existsSync(notifyLog)) {
    fs.unlinkSync(notifyLog);
  }
});

describe("notify-service config", () => {
  test("should not fail if config JSON was previously corrupted with a trailing comma", () => {
    expect(() => JSON.parse(fs.readFileSync(configPath, "utf8"))).not.toThrow();
  });

  test("should not fail if config dependency wiring is required", () => {
    const { ping, sendAlert } = loadService();

    expect(() => ping()).not.toThrow();
    expect(sendAlert("Dependency check", "info").delivered).toBe(true);
  });

  test("contains the incident template required by sendAlert", () => {
    const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
    expect(config.templates.incident).toBe("[{{level}}] {{service}}: {{message}}");
  });
});

describe("notify-service formatMessage", () => {
  test("replaces template variables", () => {
    const { formatMessage } = loadService();
    expect(formatMessage("Hello {{name}}", { name: "Ada" })).toBe("Hello Ada");
  });

  test("leaves unknown variables untouched", () => {
    const { formatMessage } = loadService();
    expect(formatMessage("Hello {{name}}", {})).toBe("Hello {{name}}");
  });

  test("should not fail if exported formatter was renamed by chaos", () => {
    const service = loadService();
    expect(typeof service.formatMessage).toBe("function");
    expect(service).not.toHaveProperty("brokenFunction");
  });
});

describe("notify-service sendAlert", () => {
  test("writes an alert to the notify log", () => {
    const { sendAlert } = loadService();
    const result = sendAlert("Disk pressure", "warn");
    const logText = fs.readFileSync(notifyLog, "utf8");

    expect(result.delivered).toBe(true);
    expect(logText).toContain("[WARN] notify-service: Disk pressure");
  });

  test("uses the default level when none is supplied", () => {
    const { sendAlert } = loadService();
    expect(sendAlert("Heartbeat").level).toBe("info");
  });
});

describe("notify-service ping", () => {
  test("returns a notify health payload", () => {
    const { ping } = loadService();
    expect(ping()).toEqual({ status: "ok", service: "notify" });
  });

  test("creates the log directory during health checks", () => {
    const { ping } = loadService();
    ping();
    expect(fs.existsSync(path.dirname(notifyLog))).toBe(true);
  });
});
