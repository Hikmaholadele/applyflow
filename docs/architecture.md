# Architecture

ApplyFlow is a Next.js App Router application with a Postgres database.

```
src/app/            Pages, layouts and server actions
src/components/     Shared interface parts
src/lib/            Code without side effects, used on both sides: stages, validation, formatting
src/server/         Server only: data access and authentication
drizzle/            SQL migrations
e2e/                Browser tests
```

## How a change is saved

Forms call server actions. An action finds the signed-in account (`requireUser`), validates the form with a Zod schema from `src/lib/validation.ts`, and calls a function in `src/server/`. Those functions know nothing about forms or pages, which lets them be tested directly against a database.

Validation messages come from the server only. Forms work before the page's scripts have loaded; with scripts, they keep what was typed when something needs a correction or the server cannot be reached (`src/components/use-form-action.ts`).

## The board

- A move shows at once (`useOptimistic`) and is saved in the background. `moveCard` in the browser follows the same rules as `moveApplication` on the server; if saving fails, the card goes back and a message says why.
- Dragging uses dnd-kit, for mouse and touch only. Its keyboard mode is left out: every card has a Move button that opens a dialog with the stages, which takes fewer steps and also covers people who cannot drag.
- Cards are ordered by their last change, like the list, so there is no position to store. Each column shows at most 50 cards and links to the list for the rest.
- An application opened from the board carries `?from=board`, so saving, cancelling or deleting leads back there.

## Ownership of data

- Every function in `src/server/` that reads or writes records takes the owner's id and includes it in the query. Another account's id gives the same answer as one that does not exist.
- Tables refer to each other by `(user_id, id)`. The database therefore refuses, for example, an application that points at another account's company, even if the application code has a mistake.

## Data model

| Table | Holds |
| --- | --- |
| `users` | Accounts; email in lower case, password as a bcrypt hash |
| `companies` | One row for each company name of an account, ignoring case |
| `contacts` | People at companies |
| `application_contacts` | Which contacts belong to which applications |
| `applications` | One row per application, with its current stage |
| `stage_events` | One row each time an application enters a stage |
| `auth_rate_limits` | Counters for sign-in and sign-up attempts |

- **Stages** are text with a check constraint. The list is in `src/lib/stages.ts`; changing it needs a migration.
- **Stage changes** are written in the same transaction as the application, with the row locked, so the history has no gaps when two changes arrive at once.
- **Companies** are found or added when an application is saved. A company stays when its last application is renamed or deleted, and can then be deleted itself, together with its contacts. While it has applications, the foreign key refuses that; saving an application holds a lock on its company, so the two cannot cross.
- **Contacts** always have a company; a recruitment agency is one too. A contact can be linked to applications at any company.
- **Dates applied** are calendar days without a time zone. Times in the history are stored in UTC and shown in the reader's time zone.

## Authentication

[Auth.js](https://authjs.dev) v5 with email and password. Version 5 is still published as a beta; it is pinned to an exact version because it is the one that supports the App Router.

- Sessions are encrypted, HTTP-only cookies that last 30 days from signing in. Auth.js does not support database sessions for passwords. The account is read from the database on every request, so deleting it ends its sessions.
- The HTTP routes of Auth.js are not mounted. Signing in and out are server actions, which Next.js accepts from the same origin only. Sign-in with GitHub will need the routes.
- Every sign-in goes through `checkSignIn`, which applies the rate limits before it compares the password. An unknown email takes as long as a wrong password.
- Access is checked in pages and actions, next to the data, rather than in a proxy in front of them.

## Database access

Drizzle ORM with postgres.js. Without `DATABASE_URL`, development and tests use PGlite, a Postgres compiled to WebAssembly, with the same migrations.

## Tests

- `npm test`: validation, formatting, authentication and data access, against an in-memory Postgres.
- `npm run test:e2e`: the main journeys in Chromium against a production build and a real Postgres, including accessibility checks with axe in both themes.
