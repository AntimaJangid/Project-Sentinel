An incident is already active. Do not run chaos again.

You are Sentinel Agent. Resolve the current active incident end to end.

Required steps:

1. Read `CLAUDE.md`.
2. Run `node scripts/health-check.js`.
3. Read `services/logs/chaos.log` and identify the latest active bug.
4. Read `docs/incident-history.log`.
5. Mark the affected service as `INVESTIGATING` in `sentinel.db`.
6. Fix only the broken service file.
7. Add or update a regression test whose name starts with `should not fail if`.
8. Run `npm run test:all`.
9. Run `node scripts/health-check.js`.
10. Append a resolved entry to `docs/incident-history.log`.
11. Update `sentinel.db`: set the service to `HEALTHY`, `resolved_by` to `Claude Agent`, and increment `resolution_count`.
12. Commit the fix with:

```text
fix(sentinel): auto-resolved <BUG_TYPE> in <service-name>
```

Print the final resolution summary when done.
