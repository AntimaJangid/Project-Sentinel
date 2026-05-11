# Project Sentinel Capstone Runbook

This repo implements Project Sentinel: a mock production environment, chaos generator, health monitor, dark dashboard, SQLite status store, and Claude Code MCP wiring.

## 1. Start The Dashboard

```bash
cd "/Users/nitinnrajj/Study/My Projects/ANTIMA_CLAUDE/sentinel"
npm --workspace @sentinel/app run dev
```

Open:

```text
http://127.0.0.1:3000
```

## 2. Verify MCP

The project-scoped MCP config is `.mcp.json`.

```bash
claude mcp list
```

Expected:

```text
sentinel-sqlite: node scripts/sentinel-sqlite-mcp.js - ✓ Connected
```

The MCP server exposes:

- `sentinel_list_statuses`
- `sentinel_list_incidents`
- `sentinel_update_status`
- `sentinel_mark_investigating`
- `sentinel_mark_resolved`

## 3. Monitor Services

One-time health check:

```bash
npm run health
```

Polling loop:

```bash
npm run poll
```

Short polling proof run:

```bash
SENTINEL_POLL_RUNS=3 npm run poll
```

## 4. Create An Incident

```bash
npm run chaos
npm run health
```

Refresh the dashboard. The affected service should appear under Active Incidents.

For a repeatable Loom demo, force a known incident:

```bash
node scripts/chaos-monkey.js --service notify-service --bug BUG_TYPE_4
npm run health
```

## 5. Resolve With Claude Code Through Ollama

```bash
ollama launch claude --model qwen2.5-coder:1.5b -- --agents "$(cat docs/claude-agents.json)"
```

Paste `docs/phase-3-prompt.md`.

If an incident already exists, tell Claude:

```text
An incident is already active. Do not run chaos again. Start from verifying the incident.
```

## 6. Capture Agent Logs

For submission, run the Phase 3 session through `tee`:

```bash
ollama launch claude --model qwen2.5-coder:1.5b --yes -- --agents "$(cat docs/claude-agents.json)" -p "$(cat docs/phase-3-prompt.md)" 2>&1 | tee agent-logs.txt
```

For the Loom demo, use interactive Claude Code instead of `-p` so you can show Plan Mode and subagent orchestration clearly.

## 7. Final Verification

```bash
npm run test:all
npm run health
npm --workspace @sentinel/app run build
```

## 8. Submission Artifacts

- GitHub repo with code and `CLAUDE.md`
- `agent-logs.txt` captured from a Phase 3 run
- Loom video showing chaos, diagnosis, fix, tests, DB update, and dashboard resolution
- `docs/post-mortem-<date>.md`
