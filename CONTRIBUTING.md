# Contributing

Contributions are welcome. For substantial changes, open an issue or discussion first so the intended behavior can be agreed before implementation. For small fixes, a pull request with a clear explanation is welcome.

## Before you start

- Read [README.md](README.md) for local setup, architecture, conventions, and commands.
- Read [SPEC.md](SPEC.md) for product behavior. If it conflicts with observed behavior, raise the discrepancy rather than silently redefining it.
- Follow the shared agent guidance in [AGENTS.md](AGENTS.md) when using a coding agent. In particular, agents must not read or expose `.env` files; use `.env.example` for configuration guidance.
- Agent guidance is optional context for contributors' tools, not a requirement to use a particular agent. If your agent does not automatically load repo instructions, you can start a session with: “Read `AGENTS.md` and the relevant parts of `README.md` and `SPEC.md` before making changes. Never read any `.env` file.”
- Do not include credentials, production data, or unrelated generated/local files in a contribution.

## Changes

- Keep pull requests focused and explain the problem and intended outcome.
- Add or update tests for behavior changes. Follow the existing domain/integration test patterns.
- Schema changes require a Drizzle migration. Use `pnpm db:generate <name>` and verify with `pnpm db:check`; do not edit migration history casually.
- Update documentation when setup, commands, architecture, or user-visible behavior changes.
- Preserve existing authorization rules and migration compatibility. See [docs/deploy.md](docs/deploy.md) before changing deployment or migration behavior.

## Verify your changes

Run the relevant checks before opening a pull request. The normal local checks are:

```sh
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
```

For database changes, also run `pnpm db:check`. CI additionally runs a production build, deploy-script tests, and a smoke test. Report the checks you ran and any known limitations.

## Pull requests

Use the pull request template. Include:

- What changed and why.
- Tests/checks run and their results.
- Screenshots for user-interface changes where useful.
- The related issue, or state that there is none.

Be respectful in review and discussion. Maintainers may request changes or decline a contribution when it does not fit the project's needs or safety requirements.
