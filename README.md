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
- Vitest for the workout timeline and the Coach's rules, Playwright for end-to-end tests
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
| `smoke:coach` | Sends one real Coach request through the running app with a throwaway account: one model call, to confirm the endpoint and the model after a configuration change |

## Development

### Locales

The interface is available in English and Czech. On the first visit the language is picked from the `i18n_locale` cookie, then from the browser's `Accept-Language` header, and defaults to English; the `EN` / `CS` switcher in the header calls `setLocale`, which stores the choice in that cookie. URLs never change (`strategy: 'no_prefix'`). The switcher calls `setLocale` from the header on tablet and desktop and from the account menu on phones. All strings live in `i18n/locales/en.json` and `i18n/locales/cs.json`, nested by feature — exercise names under `exercises.<key>.name`. To add a string, add the same key to both files and use `$t('group.key')` in templates or `const { t } = useI18n()` in scripts. Counted things use plural messages (`$t('workouts.rounds', n)`); Czech needs the `one | few | many | other` forms (rule in `i18n/plural.ts`). Zod schemas carry message *keys* (`errors.*`) that are translated where the message is displayed, because `shared/` and `server/` code has no locale.

## Free plan and Pro

New accounts start on the free plan: at most 3 saved workouts with 3 exercises and 3 rounds each. The API enforces the limits (constants in `shared/workout/schema.ts`) and the UI mirrors them with a note linking to `/upgrade`; a workout saved before the limit existed keeps its size but cannot grow. An account is Pro when its `plan` column is `pro` or its address is listed in `PRO_ACCOUNT_EMAILS`, which lifts all limits. Payments are not built yet — `/upgrade` describes Pro and shows the price as "Coming soon".

## Saved exercises

Besides the catalogue and one-off names, an account can keep its own exercises (a name plus a default mode, at most 50 per account, unique by name) in the `custom_exercise` table, managed through `/api/custom-exercises`. In the routine builder they form the "My exercises" group at the top of the exercise dropdown, marked with a user icon; a name typed into the one-off field can be saved with the star button next to it, and the "My exercises" disclosure next to the heading (in the side panel from 1024 px) lists them for deleting. A routine stores only the name (`exercise: { type: 'custom', name }`), so deleting a saved exercise never changes routines that already use it.

## Tags

A routine can carry up to five tags: free-form names that are unique per account regardless of case, so "Legs" and "legs" are one tag and the first spelling is kept. In the routine builder the "Tags" field takes a name on Enter and offers the account's other tags as one-tap chips. On the list every card shows its tags as badges, and a row of chips above the grid narrows the list to one tag; the chosen tag lives in the URL (`/?tag=legs`), so a reload or a bookmark keeps it. There is no tag management: saving a routine creates the tags it names and links them, and a tag that no routine uses any more is deleted at once. The API enforces the limits (constants in `shared/workout/schema.ts`): five tags per routine, and per account 10 on the free plan and 50 on Pro.

## Coach

The Coach button on the workout list opens `/coach`: a short form (goal, level, days per week, session length, equipment, limitation categories, and whether to create one routine or a program of up to three routines, or of one routine per training day on Pro) that returns routines ready to save. The form has checkboxes and choices only; nothing typed by a user is sent to the model. The model may use only the catalogue keys it was offered (nothing that needs equipment to someone without any) and the account's saved exercise names, each in its listed mode, and a free account gets at most 3 exercises and 3 rounds per routine. An answer that breaks a rule is handed back once with what is wrong; a second failure answers `502`. Routine names, tags and a short note come in the user's language (the `i18n_locale` cookie, else `Accept-Language`); keys are never translated. Each routine is shown as a card with "Save routine"; a program also has "Save all", and saving lands on the list narrowed to the program's shared tag. Without a model connection the page says so and offers the builder instead.

- **Provider.** Any OpenAI-compatible endpoint, called through [AI SDK](https://ai-sdk.dev) (`ai`, `@ai-sdk/openai-compatible`) with strict JSON output. Switching provider or model is configuration only (`shared/coach/plan.ts` turns the same Zod schema into the JSON schema the model must follow).
- **Weekly cap.** Free accounts get 3 plans in 7 days (`FREE_COACH_PROMPTS_PER_WEEK` in `shared/coach/schema.ts`); Pro has no limit. Every delivered plan is a row in `coach_prompt`. The count is checked before the model runs, under the account's row lock, and the row is only kept when a plan was delivered, so a failed call costs nothing and parallel requests cannot overshoot. A free account without a routine slot is refused before the model runs (`403 workouts_limit`), and a plan never holds more routines than the account can still save.
- **Plan size.** A plan holds at most 3 routines on a free account (`MAX_COACH_ROUTINES_FREE`) and one per training day, at most 7, on Pro (`MAX_COACH_ROUTINES_PRO`), both in `shared/coach/plan.ts`. The schema the model fills in always takes up to 7; the cap of the account is enforced where the answer is validated, so a larger answer is handed back once like any other rule break.
- **Knowledge base.** Markdown files in `server/assets/coach/knowledge/`, read on every request through Nitro's server assets (`useStorage('assets:server')`): an edit applies to the next request in development and ships with the build. The first line of a file is `<!-- applies: goal=…, level=… | source: … | updated: … -->`; a file is sent when every dimension it names holds one of its values (`goal`, `level`, `equipment`, `scope`, `limitation`; `*` stands for any), and a file without the header is always sent. The prompt is ordered rules → notes → offered catalogue → saved exercises → limits and form answers, so the part every request shares comes first. The sources are named in each header; keep the claims conservative and update the `updated` date when editing.
- **API.** `GET /api/coach/status` answers `{ "enabled": boolean, "remaining": number | null }` (`null` on Pro). `POST /api/coach/plan` takes the form and answers `{ "routines": […], "note": "…" }`, where each routine is what `POST /api/workouts` takes; errors are `400` (invalid form), `403 workouts_limit` (no routine slot left), `403 coach_limit` (the free week is used up) and `502 coach_unavailable` (no valid answer after two attempts; `503` when no model is configured).
- **Tests.** The end-to-end specs never call a real model: `e2e/coach.spec.ts` answers both Coach routes itself, and the weekly-cap spec sends the header `x-coach-mock: 1`, which only the dev server honours (a production build compiles the branch away), to get a deterministic fake that passes through the same validation, quota and cap. `npm run smoke:coach` is the one real request: after changing the endpoint or the model, run it to see a plan arrive and how long it takes.
- **OpenAI in the European Union.** `eu.api.openai.com` answers `401 "This endpoint is only accessible by projects with geography restrictions enabled"` until the project of the key has its data residency set to the European Union (project settings, Data controls). A key of any other project must use the global endpoint.

## End-to-end tests

Playwright drives the real app in Chromium at three viewports (phone 390×844, tablet 768×1024, desktop 1280×800) in light and dark, and runs axe on every state it visits (`wcag2a`, `wcag2aa`, `wcag21aa`, zero violations allowed).

1. `npx playwright install chromium` — once per machine.
2. `npm run test:e2e`. It starts `npm run dev` itself and reuses a dev server that is already running; set `E2E_BASE_URL` to test another instance (the default is the dev URL from Setup).

The `setup` project (`e2e/global.setup.ts`) signs in once and keeps the session in `e2e/.auth/user.json`, which the six viewport projects reuse; the folder is ignored by git. The account is throwaway — a random address on the reserved `example.invalid` domain — and is seeded with two routines ("Interval mix", "Reps only") and one history entry. Specs add and remove their own data, and the player specs leave finished sessions in that account's history, so run them against a database you do not mind filling with test data. Tests run in parallel, including those of one file, so the builder specs take a lock in `test-results/` for the free plan's single spare routine. The Coach specs never call a real model (see [Coach](#coach)); the one that checks the weekly cap signs up a fresh account in a single project, which counts towards the sign-up limit of 5 per 10 minutes.

`npm run smoke:tags` checks the tags API against the running app with the same account and leaves it as it was found; it signs up one throwaway account for the check that an account cannot reach another account's tags.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | yes | Postgres connection string. Local default points at the Docker Compose service. Hosted databases (Neon, Supabase, Vercel Postgres) are connected over SSL with certificate verification — keep `?sslmode=verify-full` in the URL (newer `pg` releases treat `sslmode=require` as unverified). |
| `BETTER_AUTH_SECRET` | yes | Random secret, e.g. `openssl rand -base64 32`. |
| `BETTER_AUTH_URL` | yes | Public URL of the app (`http://localhost:3000` locally). |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | no | When both are set, "Continue with Google" shows on the sign-in page. |
| `PRO_ACCOUNT_EMAILS` | no | Comma-separated e-mail addresses that get Pro without paying (case-insensitive). |
| `COACH_API_KEY` | for the Coach | Key of an OpenAI-compatible endpoint. With `COACH_MODEL` set, the Coach page shows its form; without either it says the Coach is not set up. |
| `COACH_BASE_URL` | no | The endpoint, default `https://api.openai.com/v1`. For the European Union set `https://eu.api.openai.com/v1`. |
| `COACH_MODEL` | for the Coach | Model id at that endpoint, for example a small fast model such as `gpt-5-mini`. |
| `COACH_REASONING_EFFORT` | no | `none`, `minimal`, `low`, `medium` or `high`: caps the thinking of a reasoning model so a plan arrives in seconds. Leave it empty for a model that rejects the parameter. |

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
