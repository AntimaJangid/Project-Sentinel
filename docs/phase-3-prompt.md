# Phase 3 Prompt — Run Chaos + Trigger Agentic Loop

Paste this into Claude Code after running `npm run chaos` and seeing an active incident in the dashboard.

```text
Sentinel Agent, initiate Phase 3: Autonomous Incident Resolution.

IMPORTANT:
- Use the project MCP server named `sentinel-sqlite` to read and update sentinel.db whenever possible.
- If an incident is already active, do NOT run chaos again. Start at STEP 2.
- Follow CLAUDE.md before every fix.

STEP 1 — Introduce chaos only if no incident is active:
Run `node scripts/chaos-monkey.js` and read the output. Note which service was broken and which bug type was applied.

STEP 2 — Verify the incident:
Run `node scripts/health-check.js`. Use the `sentinel-sqlite` MCP server to confirm the broken service shows CRITICAL in the database.

STEP 3 — You are now the Main Agent. Do the following simultaneously:
  a) Use MCP to update the dashboard status for the affected service to "INVESTIGATING" in sentinel.db.
  b) Log the incident start time.

STEP 4 — Spawn Subagent Alpha (The Debugger):
You are now Subagent Alpha. Your only job is to fix the bug. Follow this exact protocol:

  Alpha Protocol:
  1. Read `services/logs/chaos.log` — identify the bug type and affected file.
  2. Read `/docs/incident-history.log` — check if this service + bug type has been seen before.
     - If YES: Enter extended thinking. Find an alternative fix strategy.
     - If NO: Proceed with standard fix.
  3. Read the broken file. Identify the exact error.
  4. Apply the minimal fix to restore the file to working condition.
  5. Run `node scripts/health-check.js` — confirm the service is back to HEALTHY.
  6. If health check fails: undo your fix, re-read the file, try again.

STEP 5 — Spawn Subagent Beta (The QA Engineer):
You are now Subagent Beta. Your only job is to write a regression test. Follow this protocol:

  Beta Protocol:
  1. Read the fix that Alpha just applied.
  2. Identify what specifically broke (function renamed? JSON corrupted? Logic inverted?).
  3. Write a new test case in the affected service's tests/ folder that would CATCH this exact bug if it ever appeared again.
  4. The test name must follow this format: `"should not fail if <bug description>"`
  5. Run `npm test` in the affected service — confirm the new test passes.

STEP 6 — Return to Main Agent:
  1. Run `npm run test:all`. Confirm all service tests pass.
  2. Commit all changes: `git add -A && git commit -m "fix(sentinel): auto-resolved <BUG_TYPE> in <service-name>"`
  3. Append to `/docs/incident-history.log`:
     `[TIMESTAMP] SERVICE: <name> | BUG: <type> | FIX: <description> | STATUS: RESOLVED`
  4. Use MCP to update sentinel.db: set status to HEALTHY, resolved_by to "Claude Agent", increment resolution_count.
  5. Update the dashboard to show this incident in the "Resolved by Claude" panel.

STEP 7 — Print resolution summary:
  Print a formatted summary:
  ═══════════════════════════════════
  🛡️  SENTINEL RESOLUTION COMPLETE
  ═══════════════════════════════════
  Service:     <name>
  Bug Type:    <type>
  Fix Applied: <description>
  Tests Added: <count>
  Duration:    <time>
  Agent:       Claude Sentinel v1
  ═══════════════════════════════════
```
