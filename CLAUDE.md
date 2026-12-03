# CoachMatch

Small app that assigns a coach to a new member after their first payment.

## Stack
- `web/`: React + Vite + TypeScript (front end)
- `api/`: Hono + TypeScript (API), Supabase PostgreSQL (database)
- Tests: Vitest in `api/tests/`

## Commands (run from `api/`)
- `npm run dev`: start the API on http://localhost:3000
- `npm test`: run all tests

## How to work on an issue
1. Read the issue with `gh issue view <number>`.
2. Create a branch: `git checkout -b issue-<number>-short-name`.
3. Write or update tests first, then the code.
4. Run `npm test` in `api/`. Do not finish until all tests pass.
5. Keep the change small. Commit with a clear message.
6. Push and open a pull request with `gh pr create`, linking the issue ("Closes #<number>").
   In the PR description, explain what changed, how you verified it, and any open question.

## Rules
- Never read, print, copy or commit `.env` or any secret key.
- Never change the database schema without asking first.
- Put business logic in small pure functions in `api/src/` so it can be tested without the database.
- If something is unclear or blocked, stop and write what you tried, what is missing, and what can move forward in the meantime.
