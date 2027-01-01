# Deploying ApplyFlow

ApplyFlow is a standard Next.js app with a Postgres database (version 14 or later). These steps use Vercel.

## 1. Create a Postgres database

Any hosted Postgres works, such as Neon or Supabase. Use the **pooled** connection string on serverless hosts. Prepared statements are turned off, so transaction-mode poolers are supported.

## 2. Import the repository

Vercel dashboard → Add New → Project → import the repository, and leave the build settings as detected:

| Setting | Value |
| --- | --- |
| Framework preset | Next.js |
| Install command | `npm install` |
| Build command | `npm run vercel-build` (applies migrations in production, then builds) |
| Output directory | `.next` |
| Node.js version | 22.x |

## 3. Environment variables

| Name | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Postgres connection string (pooled on serverless hosts). |
| `AUTH_SECRET` | Yes | Random string of at least 32 characters that protects session cookies. Generate it with `openssl rand -base64 48`. Changing it signs everyone out. |

## 4. Database migrations

The `vercel-build` script applies pending migrations before every **production** build. Preview builds skip them, so a preview of a change that adds a migration needs its own, migrated database.

On other hosts, run this before the first deploy and whenever a release adds a file under `drizzle/`:

```bash
DATABASE_URL="postgres://..." npm run db:migrate
```

Only migrations that have not been applied yet are run, so repeating it is safe.

## 5. Check the deployment

Open `https://<your-domain>/api/health`. It should return `{"status":"ok"}`. Otherwise it answers `503`, and the function logs have the details:

| Answer contains | Meaning |
| --- | --- |
| `"database":"unreachable"` | `DATABASE_URL` is missing or wrong, or the database is down. |
| `"database":"not migrated"` | The database lacks migrations this release needs. |
| `"auth":"not configured"` | `AUTH_SECRET` is missing or shorter than 32 characters. |

## Other hosts

`npm ci && npm run build`, then `npm start`. Run it behind a proxy that serves HTTPS and sets `X-Forwarded-Proto`, `X-Forwarded-Host` and `X-Forwarded-For` itself, replacing whatever the client sent. ApplyFlow trusts these headers, for cookies and for rate limiting.

## Known limitations

- **Sign-up is open.** Anyone who can open the site can create an account.
- **No email verification, password change or password reset** yet. A forgotten password has to be replaced in the database.
- **Sign-up tells whether an email address has an account.** Attempts are limited per address.
- **A copied session cookie stays valid** until it expires, also after signing out. Changing `AUTH_SECRET` ends all sessions.
- **Tested in Chromium only.**
