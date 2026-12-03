# Cvičme v rytmu

Interval workout timer you install on your phone as a PWA. Build routines from a
catalogue of bodyweight exercises (timed or rep-based, with rest after each one and a
longer break between rounds), run them with countdown beeps and a voice saying "Start",
and keep every session in your history.

## Stack

- [Nuxt 4](https://nuxt.com) (Vue 3, SSR) + [Nuxt UI 4](https://ui.nuxt.com) + Tailwind 4
- Nitro server routes, [Drizzle ORM](https://orm.drizzle.team) + PostgreSQL
- [better-auth](https://better-auth.com) — email & password, optional Google sign-in
- PWA via [@vite-pwa/nuxt](https://vite-pwa.dev.nuxtjs.org)
- Vitest for the workout timeline logic

## Setup

1. Node 24 (pinned with Volta) and npm.
2. `npm install`
3. Copy `.env.example` to `.env` and fill in the values.
4. Start Postgres: `docker compose up -d`
5. Apply migrations: `npm run db:migrate`
6. `npm run dev` → http://localhost:3000

## Scripts

| Script | What it does |
| --- | --- |
| `dev` | Dev server |
| `build` / `preview` | Production build (runs migrations via `postbuild`) / serve it |
| `db:generate` | Create a migration from `server/database/schema.ts` |
| `db:migrate` | Apply migrations |
| `lint` / `lint:fix` | ESLint |
| `typecheck` | `nuxt typecheck` |
| `test` | Vitest |

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | yes | Postgres connection string. Local default points at the Docker Compose service; hosted databases (Neon, Supabase, Vercel Postgres) are connected over SSL automatically. |
| `BETTER_AUTH_SECRET` | yes | Random secret, e.g. `openssl rand -base64 32`. |
| `BETTER_AUTH_URL` | yes | Public URL of the app (`http://localhost:3000` locally). |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | no | When both are set, "Continue with Google" shows on the sign-in page. |

## Deploy

The app is a standard Nuxt project, so any Node host or Vercel works.

**Vercel**

1. Push the repo to GitHub and import it in Vercel — Nitro detects the platform, no config needed.
2. Add the environment variables above: `DATABASE_URL` from a hosted Postgres, `BETTER_AUTH_URL` set to the production URL.
3. Every deploy runs the build, and `postbuild` applies migrations.

**Google sign-in**

Create OAuth credentials in Google Cloud Console and set the authorized redirect URI to
`<BETTER_AUTH_URL>/api/auth/callback/google` (for localhost use `http://localhost:3000/api/auth/callback/google`).

## Using it on a phone

- Open the app in the browser and use "Add to Home Screen" — it runs full screen and works offline.
- The screen stays on while a workout runs.
- Beeps play even with the silent switch on; the spoken "Start" follows the device's speech settings, so turn the ringer on to hear voice cues.
- If you leave or refresh the page during a workout, the list offers to resume where you stopped.
