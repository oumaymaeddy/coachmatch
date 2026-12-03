# CoachMatch

CoachMatch automatically assigns a coach to a new member after their first payment.

**The problem:** assigning coaches by hand is slow, uneven and easy to get wrong. Some coaches get overloaded, members wait, and nobody checks whether the member has actually paid. CoachMatch applies one clear rule every time, and staff can run it from a simple web page.

**The rule:**
- The member must have paid.
- They get the coach with the fewest assigned members who still has room (`assigned < max_members`).
- Ties go to the coach whose name comes first alphabetically.
- A member who already has a coach keeps that coach.

## Stack

| Part      | Technology                         |
| --------- | ---------------------------------- |
| Front end | React + Vite + TypeScript (`web/`) |
| API       | Hono + TypeScript (`api/`)         |
| Database  | Supabase PostgreSQL                |
| Tests     | Vitest (`api/tests/`)              |

The browser only talks to the API through a Vite dev proxy (`/api` → `localhost:3000`). The Supabase key stays on the server.

## Run it locally

Requirements: Node.js 22+ and a Supabase project with these tables:

- `coaches`: `id`, `name`, `max_members`
- `members`: `id`, `name`, `email`, `paid_at`, `coach_id` (references `coaches.id`)

```sh
# 1. API (http://localhost:3000)
cd api
cp .env.example .env    # then fill in your own Supabase URL and secret key
npm install
npm run dev

# 2. Web app (http://localhost:5173), in a second terminal
cd web
npm install
npm run dev
```

Never commit `api/.env`. It is listed in `.gitignore`.

## Tests

```sh
cd api
npm test            # Vitest unit and route tests (no database needed)
npm run typecheck   # TypeScript check of src/ and tests/
```

The coach-selection logic lives in small pure functions (`api/src/assignCoach.ts`, `api/src/members.ts`), so the tests can cover it without a database. Route tests use a mocked Supabase client.

## Deploy

The API runs on **Render** and the web app on **Vercel**. The browser only calls `/api/*` on Vercel, which forwards those calls to Render. The Supabase key lives only in Render's environment variables.

### 1. API on Render (Node web service)

Create a **Web Service** from this repo with these settings:

| Setting           | Value                                      |
| ----------------- | ------------------------------------------ |
| Root Directory    | `api`                                      |
| Runtime           | Node (22+, set by `engines` in `package.json`) |
| Build Command     | `npm ci --include=dev && npm run build`    |
| Start Command     | `npm start`                                |
| Health Check Path | `/`                                        |

Add these environment variables in Render (Environment tab): `SUPABASE_URL` and `SUPABASE_SECRET_KEY`. Do not set `PORT`: Render provides it, and the API reads it (it falls back to 3000 locally).

`--include=dev` is needed because the TypeScript compiler is a dev dependency. After the deploy, note the service URL, for example `https://coachmatch-api.onrender.com`.

### 2. Web app on Vercel

1. In [`web/vercel.json`](web/vercel.json), replace `REPLACE-WITH-YOUR-RENDER-SERVICE.onrender.com` with your Render URL, then commit the change.
2. Import the repo in Vercel and set **Root Directory** to `web`. The framework (Vite), build command and output directory come from `vercel.json`.
3. Deploy. Do not add any Supabase variable to Vercel; the front end doesn't need one.

### 3. Check it

- `https://<render-url>/` returns `Hello Hono!`.
- `https://<vercel-url>/api/members` returns the members as JSON.
- The Vercel page lists members and can assign a coach.

> **Demo data:** the deployed demo uses fictitious data only. No real members, names or emails.
>
> **No authentication yet:** anyone who finds the URL can list members and assign coaches. That's acceptable for fictitious demo data, but staff authentication ([#9](https://github.com/oumaymaeddy/coachmatch/issues/9)) must be added before any real member data goes live.

## API endpoints

| Method | Path                         | Description                                                    |
| ------ | ---------------------------- | -------------------------------------------------------------- |
| GET    | `/members`                   | All members, ordered by name, with `coach_id` and `coach_name` |
| POST   | `/members/:id/assign-coach`  | Assigns a coach to the member (see responses below)            |

Responses from `POST /members/:id/assign-coach`:

- `201`: a coach was assigned. Body: `{ member_id, coach_id, already_assigned: false }`.
- `200`: the member already had a coach, which is left unchanged. Body: `{ ..., already_assigned: true }`.
- `400`: the member has not paid (`paid_at` is empty).
- `404`: the member does not exist.
- `409`: every coach is full.

Errors return `{ "error": "<message>" }`.

## How this was built

- **GitHub issues** define each feature, with rules and a "Done when" checklist ([#1](https://github.com/oumaymaeddy/coachmatch/issues/1), [#3](https://github.com/oumaymaeddy/coachmatch/issues/3)).
- **[`CLAUDE.md`](CLAUDE.md)** sets the working rules:
  - branch per issue, tests first, small changes, PR linked to its issue
  - never touch secrets, and never change the schema without asking
  - business logic goes in pure functions
- **An AI coding agent** (Claude Code) worked on each issue on its own. It read the issue, wrote failing tests, implemented the change, ran the tests until they passed, and opened a PR explaining what changed, how it was verified and any open questions. It stopped to ask whenever a decision belonged to a human.
- **Tests are the verification step:** a PR is only opened when `npm test` passes, and the type check is clean.
- **Manual checks against the real Supabase database** covered what tests can't:
  - Assigned coaches through the API with curl and confirmed the tie-break, least-loaded and already-assigned rules.
  - Assigned a coach from the page.
  - Checked the join with coaches and the error responses through the proxy.
  - Reviewed the coach assignment code in PR #2 before merging.

## Known limitation

**Two simultaneous assignments can overfill a coach.** If two *different* members are assigned at the same moment, both requests can see the same free slot and take it, pushing that coach over `max_members`. A member can never be assigned twice, because the update only applies while `coach_id` is still empty.

**Suggested fix:** make the pick-and-assign step atomic in the database. For example, a Postgres function `assign_coach(member_id)` called with `supabase.rpc`, which locks the coach rows (`SELECT … FOR UPDATE`), recounts, picks and updates in one transaction. Another option is a trigger that rejects any update pushing a coach past `max_members`. Both need a schema change, so they are planned as a follow-up.

## License

[MIT](LICENSE) © 2026 Oumayma Oumouhou
