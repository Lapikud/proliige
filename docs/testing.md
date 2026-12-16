# Testing

| What you changed                                      | Test                                              |
| ----------------------------------------------------- | ------------------------------------------------- |
| A rule or a calculation in `domain` or `lib`          | `tests/domain` or `tests/lib`, without a database |
| A query, a constraint, points or who may do something | `tests/integration`, against a real PostgreSQL    |
| Something people click through                        | `tests/browser`, in a real browser                |

## Do not add a test that

1. only fails when a library breaks
2. repeats what another test already proves
3. checks CSS classes or raw HTML

Delete one when you find it, and say in the pull request which of the three it was.

## Do add one for

- every bug you fix. See it fail before you fix it.
- every service: one check that its permissions are really applied. The rules themselves are covered in `tests/domain/rules.test.ts`.
- anything that gives, takes back or counts points.

## Browser tests

`pnpm test:browser` starts its own server on port 3200 with its own seeded database, so it never touches your data. Run `pnpm exec playwright install chromium` once before the first run.

Find things the way people do, by role and name (`getByRole("button", { name: "Approve" })`). If that is hard, the screen is hard to use with a screen reader too, so fix the screen.
