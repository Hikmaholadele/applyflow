# ApplyFlow

Job application management: every application, the stage it has reached and how it got there, in one place.

> Status: early development. What works today is listed under Features; what comes next is in [ROADMAP.md](ROADMAP.md).

## Why

Job searches live in spreadsheets, inboxes and calendars. Follow-ups are missed, interview preparation is scattered, and nothing shows which sources or CV versions get answers. ApplyFlow is a personal CRM for a job search of 20 to 300 applications.

## Features

- **Accounts**: email and password, encrypted HTTP-only session cookies, and limits on password guessing.
- **Applications**: role, company, stage, source, listing link, location, work arrangement, yearly salary range, date applied and notes.
- **Stage history**: every move through the pipeline is recorded with its time.
- **Board**: a column for each stage. Drag a card, or use its Move button from the keyboard or with single taps.
- **List**: most recently changed first, filtered by stage.
- **Companies**: website, location and notes, with their applications and contacts together on one page.
- **Contacts**: the people you talk to, how to reach them, and the applications they are involved in.
- **Responsive**: works from 320 pixels wide, in light and dark themes that follow the system setting.

## Quick start

Requirements: Node.js 22 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000 and create an account. No database setup is needed for development: without `DATABASE_URL`, ApplyFlow runs an embedded Postgres (PGlite) stored in `.data/` and applies migrations automatically.

To develop against a real Postgres instead, copy `.env.example` to `.env.local`, set `DATABASE_URL`, and run `DATABASE_URL=... npm run db:migrate`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build (needs `DATABASE_URL` and `AUTH_SECRET`) |
| `npm test` | Unit and integration tests (Vitest, in-memory Postgres) |
| `npm run test:e2e` | Browser tests against a production build (Playwright, see below) |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, no emit |
| `npm run db:generate` | Generate a SQL migration after changing `src/server/db/schema.ts` |
| `npm run db:migrate` | Apply migrations to the database in `DATABASE_URL` |

### Browser tests

They need a Postgres that may be filled with test accounts, and Chromium (`npx playwright install chromium`):

```bash
docker run --rm -d -p 5432:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=applyflow_e2e postgres:17
npm run test:e2e
```

Set `E2E_DATABASE_URL` to use another database. `DATABASE_URL` is ignored on purpose, so the tests never touch a real deployment.

## Documentation

- [Architecture and technical decisions](docs/architecture.md)
- [Deployment](docs/deployment.md)
- [Roadmap](ROADMAP.md), [backlog](BACKLOG.md) and [changelog](CHANGELOG.md)
