const { spawnSync } = require("child_process");

const intervalMs = Number.parseInt(process.env.SENTINEL_POLL_INTERVAL_MS || "5000", 10);
const maxRuns = Number.parseInt(process.env.SENTINEL_POLL_RUNS || "0", 10);
let runs = 0;

function poll() {
  runs += 1;
  console.log(`\n[Sentinel Poll ${runs}] ${new Date().toISOString()}`);
  const result = spawnSync(process.execPath, ["scripts/health-check.js"], {
    cwd: process.cwd(),
    stdio: "inherit"
  });

  if (result.status !== 0) {
    process.exit(result.status || 1);
  }

  if (maxRuns > 0 && runs >= maxRuns) {
    process.exit(0);
  }
}

poll();
setInterval(poll, intervalMs);

