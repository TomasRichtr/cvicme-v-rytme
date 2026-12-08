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
- Vitest for the workout timeline logic, Playwright for end-to-end tests
- Design tokens, typography and component rules in [`DESIGN.md`](DESIGN.md)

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
| `test:e2e` | Playwright end-to-end tests against the running app (see below) |
| `smoke:tags` | Checks the tags API against the running app with the test account (see below) |

## Development

### Locales

The interface is available in English and Czech. On the first visit the language is picked from the `i18n_locale` cookie, then from the browser's `Accept-Language` header, and defaults to English; the `EN` / `CS` switcher in the header calls `setLocale`, which stores the choice in that cookie. URLs never change (`strategy: 'no_prefix'`). The switcher calls `setLocale` from the header on tablet and desktop and from the account menu on phones. All strings live in `i18n/locales/en.json` and `i18n/locales/cs.json`, nested by feature — exercise names under `exercises.<key>.name`. To add a string, add the same key to both files and use `$t('group.key')` in templates or `const { t } = useI18n()` in scripts. Counted things use plural messages (`$t('workouts.rounds', n)`); Czech needs the `one | few | many | other` forms (rule in `i18n/plural.ts`). Zod schemas carry message *keys* (`errors.*`) that are translated where the message is displayed, because `shared/` and `server/` code has no locale.

## Free plan and Pro

New accounts start on the free plan: at most 3 saved workouts with 3 exercises and 3 rounds each. The API enforces the limits (constants in `shared/workout/schema.ts`) and the UI mirrors them with a note linking to `/upgrade`; a workout saved before the limit existed keeps its size but cannot grow. An account is Pro when its `plan` column is `pro` or its address is listed in `PRO_ACCOUNT_EMAILS`, which lifts all limits. Payments are not built yet — `/upgrade` describes Pro and shows the price as "Coming soon".

## Saved exercises

Besides the catalogue and one-off names, an account can keep its own exercises (a name plus a default mode, at most 50 per account, unique by name) in the `custom_exercise` table, managed through `/api/custom-exercises`. In the routine builder they form the "My exercises" group at the top of the exercise dropdown, marked with a user icon; a name typed into the one-off field can be saved with the star button next to it, and the "My exercises" disclosure next to the heading (in the side panel from 1024 px) lists them for deleting. A routine stores only the name (`exercise: { type: 'custom', name }`), so deleting a saved exercise never changes routines that already use it.

## Tags

A routine can carry up to five tags: free-form names that are unique per account regardless of case, so "Legs" and "legs" are one tag and the first spelling is kept. In the routine builder the "Tags" field takes a name on Enter and offers the account's other tags as one-tap chips. On the list every card shows its tags as badges, and a row of chips above the grid narrows the list to one tag; the chosen tag lives in the URL (`/?tag=legs`), so a reload or a bookmark keeps it. There is no tag management: saving a routine creates the tags it names and links them, and a tag that no routine uses any more is deleted at once. The API enforces the limits (constants in `shared/workout/schema.ts`): five tags per routine, and per account 10 on the free plan and 50 on Pro.

## End-to-end tests

Playwright drives the real app in Chromium at three viewports (phone 390×844, tablet 768×1024, desktop 1280×800) in light and dark, and runs axe on every state it visits (`wcag2a`, `wcag2aa`, `wcag21aa`, zero violations allowed).

1. `npx playwright install chromium` — once per machine.
2. `npm run test:e2e`. It starts `npm run dev` itself and reuses a dev server that is already running; set `E2E_BASE_URL` to test another instance (the default is the dev URL from Setup).

The `setup` project (`e2e/global.setup.ts`) signs in once and keeps the session in `e2e/.auth/user.json`, which the six viewport projects reuse; the folder is ignored by git. The account is throwaway — a random address on the reserved `example.invalid` domain — and is seeded with two routines ("Interval mix", "Reps only") and one history entry. Specs add and remove their own data, and the player specs leave finished sessions in that account's history, so run them against a database you do not mind filling with test data. Tests run in parallel, including those of one file, so the builder specs take a lock in `test-results/` for the free plan's single spare routine.

`npm run smoke:tags` checks the tags API against the running app with the same account and leaves it as it was found; it signs up one throwaway account for the check that an account cannot reach another account's tags.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | yes | Postgres connection string. Local default points at the Docker Compose service. Hosted databases (Neon, Supabase, Vercel Postgres) are connected over SSL with certificate verification — keep `?sslmode=verify-full` in the URL (newer `pg` releases treat `sslmode=require` as unverified). |
| `BETTER_AUTH_SECRET` | yes | Random secret, e.g. `openssl rand -base64 32`. |
| `BETTER_AUTH_URL` | yes | Public URL of the app (`http://localhost:3000` locally). |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | no | When both are set, "Continue with Google" shows on the sign-in page. |
| `PRO_ACCOUNT_EMAILS` | no | Comma-separated e-mail addresses that get Pro without paying (case-insensitive). |

## Deploy

The app is a standard Nuxt project, so any Node host or Vercel works.

**Vercel**

1. Push the repo to GitHub and import it in Vercel — Nitro detects the platform, no config needed.
2. Add the environment variables above: `DATABASE_URL` from a hosted Postgres, `BETTER_AUTH_URL` set to the production URL.
3. Every deploy runs the build, and `postbuild` applies migrations.

**Google sign-in**

Create OAuth credentials in Google Cloud Console and set the authorized redirect URI to
`<BETTER_AUTH_URL>/api/auth/callback/google` (for localhost use `http://localhost:3000/api/auth/callback/google`).

## Security

- **Brute-force protection** — sign-in limits live in Postgres (`rateLimit` table), so they hold across serverless instances: 5 password sign-ins per minute and 5 sign-ups per 10 minutes per IP (HTTP 429 with `X-Retry-After`).
- **Browser hardening (production build only)** — a strict Content-Security-Policy with a per-request nonce (`server/plugins/security-headers.ts`) plus `nosniff`, no framing, `no-referrer`, Permissions-Policy and COOP/CORP headers (`routeRules` in `nuxt.config.ts`). Dev mode is exempt because Vite and DevTools inject inline scripts.
  Browsers report exactly one blocked `eval` per page: valibot (bundled in Nuxt UI) probes for JIT support and falls back to its interpreter. That one is harmless; anything else in the console deserves a look.
- **API** — responses are `no-store`; request bodies above 64 KiB are rejected with 413.
- **Sessions** — the session is cached in a signed cookie for 5 minutes, so page loads do not query the database for the session (sign-out clears it; a revoked session can stay valid for at most 5 minutes).
- **Secrets** — rotate `BETTER_AUTH_SECRET` with `openssl rand -base64 32` (everyone signs in again, data stays). Turn on 2FA for GitHub, Vercel and Neon — those accounts can deploy code or read the database.
- **Known limits** — e-mail addresses are never verified (no transactional e-mail yet), so sign-up reveals whether an address is registered, and an address registered with a password cannot later be used with Google sign-in. There is no password reset. `npm audit` shows one high advisory in `tar`, pulled in by Nuxt's build tooling: it only runs at build time and has no compatible fix yet.

## Using it on a phone

- Open the app in the browser and use "Add to Home Screen" — it runs full screen and works offline.
- The screen stays on while a workout runs.
- Beeps play even with the silent switch on; the spoken "Start" follows the device's speech settings, so turn the ringer on to hear voice cues.
- If you leave or refresh the page during a workout, the list offers to resume where you stopped.
