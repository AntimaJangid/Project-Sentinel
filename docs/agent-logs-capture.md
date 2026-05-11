# Agent Logs Capture

The capstone requires a real `agent-logs.txt` export from Claude Code showing Plan Mode and subagent orchestration.

Run a fresh incident:

```bash
npm run chaos
npm run health
```

Then capture Claude Code output:

```bash
ollama launch claude --model qwen2.5-coder:1.5b --yes -- --agents "$(cat docs/claude-agents.json)" -p "$(cat docs/phase-3-prompt.md)" 2>&1 | tee agent-logs.txt
```

For the strongest submission, use the interactive Claude Code terminal instead:

```bash
ollama launch claude --model qwen2.5-coder:1.5b -- --agents "$(cat docs/claude-agents.json)"
```

Then press Shift+Tab twice for Plan Mode, paste `docs/phase-3-prompt.md`, and record the terminal with Loom.
