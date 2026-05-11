# Sentinel CLAUDE.md — Agent Operating Standards

## TypeScript Rules
- Strict mode enabled. No `any` types permitted.
- All functions must have explicit return types.
- Use camelCase for variables and functions.
- Use PascalCase for components and classes.
- No implicit returns in async functions.

## Code Standards
- All services use CommonJS (`require/module.exports`).
- Dashboard uses ES Modules with TypeScript.
- Never hardcode credentials. Use environment variables.
- All API routes must return typed JSON responses.

## Resolution Protocol (MANDATORY — Read Before Every Fix)
1. Before applying any fix, read `/docs/incident-history.log`.
2. If the same service + error type appears in the log, this fix has been attempted before.
3. If a previous fix attempt exists: STOP. Enter Thinking Mode. Find an alternative approach.
4. After a successful fix: append a log entry to `/docs/incident-history.log` in this format:
   `[TIMESTAMP] SERVICE: <name> | BUG: <type> | FIX: <description> | STATUS: RESOLVED`
5. All fixes must pass `npm test` in the affected service before committing.
6. Commit message format: `fix(sentinel): auto-resolved <bug-type> in <service-name>`

## Agent Roles
- Main Agent: Manages dashboard UI state and incident reporting.
- Subagent Alpha (Debugger): Reads logs, locates broken code, implements fix.
- Subagent Beta (QA): Writes regression test after fix is applied.

