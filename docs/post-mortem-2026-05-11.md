# Project Sentinel Post-Mortem — 2026-05-11

## Executive Summary

Project Sentinel successfully detected chaos-induced failures across the mock production services and restored all services to a healthy state. The dashboard, health checker, SQLite status store, and incident history now show a complete detect-diagnose-fix-verify workflow.

## Incidents Resolved

| Service | Bug type | Fix | Time to resolution |
| --- | --- | --- | --- |
| auth-service | BUG_TYPE_3 DEPENDENCY | Restored the missing `config.json` require in `index.js`. | ~23m |
| data-service | BUG_TYPE_5 LOGIC | Restored `processData` to filter `active === true`. | ~23m |
| notify-service | BUG_TYPE_1 SYNTAX | Removed the injected syntax token from `sendAlert`. | ~21m |
| notify-service | BUG_TYPE_2 RENAME | Restored the exported `formatMessage` function name. | Resolved with notify cleanup |
| notify-service | BUG_TYPE_4 JSON | Removed the invalid trailing comma from `config.json`. | ~16m |

## Root Cause Analysis

The Chaos Monkey intentionally mutated service files to simulate production defects: deleting dependencies, inverting boolean logic, inserting syntax errors, renaming functions, and corrupting JSON. Detection worked because `scripts/health-check.js` requires each service, calls `ping()`, catches thrown errors, writes status rows to `sentinel.db`, and appends operational evidence to `services/logs/health.log`.

## Regression Tests Added

- notify-service: `should not fail if config JSON was previously corrupted with a trailing comma`
- notify-service: `should not fail if exported formatter was renamed by chaos`

## System Health At Close

| Service | Status | Resolved by | Resolution count |
| --- | --- | --- | --- |
| auth-service | HEALTHY | Claude Agent | 1 |
| data-service | HEALTHY | Claude Agent | 1 |
| notify-service | HEALTHY | Claude Agent | 1 |

## Recommendations

- Run Phase 3 through Claude Code with `sentinel-sqlite` MCP enabled and capture `agent-logs.txt` for submission proof.
- Add deterministic chaos targeting flags, such as `--service notify-service --bug BUG_TYPE_4`, to make Loom recording repeatable.
- Add a CI job that runs `npm run health` after `npm run test:all` so service load failures are caught alongside unit regressions.

