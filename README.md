# Project Sentinel

Autonomous Incident Resolution Engine demo.

Sentinel has three parts:

- `app/`: Next.js dashboard
- `services/`: mock Node.js microservices
- `scripts/`: chaos, health check, database, MCP, and polling tools

## 1. Setup The Project

```bash
cd sentinel
npm install
npm run init-db
```

## 2. Start The Dashboard

```bash
npm run dashboard
```

Open this in your browser:

```text
http://127.0.0.1:3000
```

You should see:

- Active Incidents
- Resolved by Claude
- System Health

If the dashboard shows a Next.js server error like `Cannot find module './942.js'`, clear the generated Next cache and restart:

```bash
npm run dashboard:clean
```

## 3. Check The System Is Healthy



In a second terminal:

```bash
cd sentinel
npm run health
```

Expected:

```text
auth-service     HEALTHY
data-service     HEALTHY
notify-service   HEALTHY
```

## 4. Verify MCP Is Connected

```bash
claude mcp list
```

Expected:

```text
sentinel-sqlite: node scripts/sentinel-sqlite-mcp.js - ✓ Connected
```

## 5. Break A Service

Random chaos:

```bash
npm run chaos
npm run health
```

Refresh the dashboard. One service should appear under Active Incidents.

For a predictable demo, use this:

```bash
node scripts/chaos-monkey.js --service notify-service --bug BUG_TYPE_4
npm run health
```

## 6. Resolve The Incident With Claude + Ollama

Start Claude Code through the free local Ollama model:

```bash
ollama launch claude --model qwen2.5-coder:1.5b -- --agents "$(cat docs/claude-agents.json)"
```

Then paste the prompt from:

```text
docs/phase-3-prompt.md
```

If an incident is already active, start your message with:

```text
An incident is already active. Do not run chaos again. Start from verifying the incident.
```

Claude should:

1. Read the logs.
2. Identify the broken service.
3. Update the DB status to investigating.
4. Fix the broken service.
5. Add or update a regression test.
6. Run tests.
7. Mark the incident resolved in `sentinel.db`.
8. Append to `docs/incident-history.log`.
9. Commit the fix.

Refresh the dashboard. The service should move from Active Incidents to Resolved by Claude.

### If The Local Ollama Model Does Not Fix It

Small local models can struggle with Claude Code tool use. If the model only prints JSON like a tool call but does not edit files, call MCP tools, or run tests, the model is talking instead of acting.

Try the short active-incident prompt first:

```bash
ollama launch claude --model qwen2.5-coder:1.5b --yes -- --permission-mode acceptEdits --agents "$(cat docs/claude-agents.json)" -p "$(cat docs/fix-active-incident-prompt.md)" 2>&1 | tee agent-logs.txt
```

Then try a stronger local coder model:

```bash
ollama pull qwen2.5-coder:7b
ollama launch claude --model qwen2.5-coder:7b --yes -- --permission-mode acceptEdits --agents "$(cat docs/claude-agents.json)" -p "$(cat docs/fix-active-incident-prompt.md)" 2>&1 | tee agent-logs.txt
```

If the stronger model still only prints fake tool calls, the local model is not compatible enough for the autonomous fixing demo. Use real Claude Code with an Anthropic model for the official capstone recording, or use Ollama only for simple text prompts.

## 7. Capture Agent Logs For Submission

Run a fresh incident:

```bash
npm run chaos
npm run health
```

Then capture the Claude session:

```bash
ollama launch claude --model qwen2.5-coder:1.5b --yes -- --agents "$(cat docs/claude-agents.json)" -p "$(cat docs/phase-3-prompt.md)" 2>&1 | tee agent-logs.txt
```

Submit `agent-logs.txt`.

## 8. Run Final Checks

```bash
npm run test:all
npm run health
npm --workspace @sentinel/app run build
```

All should pass.

## 9. Record The Loom Video

Show this flow:

1. Dashboard open at `http://127.0.0.1:3000`
2. Run chaos:

   ```bash
   node scripts/chaos-monkey.js --service notify-service --bug BUG_TYPE_4
   npm run health
   ```

3. Dashboard shows Active Incident.
4. Start Claude with Ollama:

   ```bash
   ollama launch claude --model qwen2.5-coder:1.5b -- --agents "$(cat docs/claude-agents.json)"
   ```

5. Paste `docs/phase-3-prompt.md`.
6. Do not manually fix code.
7. Show tests passing.
8. Show dashboard moves incident to Resolved by Claude.
9. Show:

   ```bash
   git log --oneline
   cat docs/incident-history.log
   ```

## 10. Push To GitHub

Create a GitHub repo, then run:

```bash
git remote add origin <YOUR_GITHUB_REPO_URL>
git push -u origin main
```

## Useful Commands

```bash
npm run init-db      # initialize sentinel.db
npm run health       # check all service health
npm run poll         # continuously poll health
npm run chaos        # randomly break one service
npm run test:all     # run all service tests
claude mcp list      # verify SQLite MCP
```

## Important Files

```text
CLAUDE.md                         Agent rules and resolution protocol
docs/phase-3-prompt.md            Main autonomous fixing prompt
docs/capstone-runbook.md          Detailed demo runbook
docs/incident-history.log         Resolved incident log
docs/post-mortem-2026-05-11.md    Post-mortem report
docs/claude-agents.json           Subagent definitions
scripts/chaos-monkey.js           Breaks services
scripts/health-check.js           Detects failures
scripts/sentinel-sqlite-mcp.js    SQLite MCP server
sentinel.db                       Service status database
```
