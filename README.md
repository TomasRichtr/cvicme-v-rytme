# Gradus

Interval workout timer you install on your phone as a PWA. Build routines from a
catalogue of bodyweight exercises (timed or rep-based, with rest after each one and a
longer break between rounds), run them with countdown beeps and a voice saying "Start",
and keep every session in your history.

## Stack

- [Nuxt 4](https://nuxt.com) (Vue 3, SSR) + [Nuxt UI 4](https://ui.nuxt.com) + Tailwind 4
- Nitro server routes, [Drizzle ORM](https://orm.drizzle.team) + PostgreSQL
- [better-auth](https://better-auth.com) — email & password, optional Google sign-in
- PWA via [@vite-pwa/nuxt](https://vite-pwa.dev.nuxtjs.org)
- Vitest for the workout timeline, the Coach's rules and the Paddle webhook, Playwright for end-to-end tests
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

The interface is available in English and Czech. On the first visit the language is picked from the `i18n_locale` cookie, then from the browser's `Accept-Language` header, and defaults to English. Each language has its own URL: English pages are unprefixed, Czech pages live under `/cs`. An unprefixed URL redirects to the visitor's language, a prefixed one never does, so every page serves the same content to everyone else — search engines included, since they send neither a cookie nor `Accept-Language`. The `EN` / `CS` switcher links to the same page in the other language and stores the choice in the cookie; it sits in the header on tablet and desktop and in the account menu on phones. All strings live in `i18n/locales/en.json` and `i18n/locales/cs.json`, nested by feature — exercise names under `exercises.<key>.name`. To add a string, add the same key to both files and use `$t('group.key')` in templates or `const { t } = useI18n()` in scripts. Counted things use plural messages (`$t('workouts.rounds', n)`); Czech needs the `one | few | many | other` forms (rule in `i18n/plural.ts`). Zod schemas carry message *keys* (`errors.*`) that are translated where the message is displayed, because `shared/` and `server/` code has no locale.

## Free plan and Pro

New accounts start on the free plan: at most 3 saved workouts with 3 exercises and 3 rounds each. The API enforces the limits (constants in `shared/workout/schema.ts`) and the UI mirrors them with a note linking to `/upgrade`; a workout saved before the limit existed keeps its size but cannot grow. An account is Pro when its `plan` column is `pro` or its address is listed in `PRO_ACCOUNT_EMAILS`, which lifts the workout limits. Open the account menu and choose **Upgrade to Pro** to make a one-time purchase on `/upgrade` (see [Payments](#payments)). Until Paddle is configured, the page shows "Coming soon". Pro members see **Your Pro plan** in the same menu and can check their status and benefits there.

## Saved exercises

Besides the catalogue and one-off names, an account can keep its own exercises (a name plus a default mode, at most 50 per account, unique by name) in the `custom_exercise` table, managed through `/api/custom-exercises`. In the routine builder they form the "My exercises" group at the top of the exercise dropdown, marked with a user icon; a name typed into the one-off field can be saved with the star button next to it, and the "My exercises" disclosure next to the heading (in the side panel from 1024 px) lists them for deleting. A routine stores only the name (`exercise: { type: 'custom', name }`), so deleting a saved exercise never changes routines that already use it.

## Tags

A routine can carry up to five tags: free-form names that are unique per account regardless of case, so "Legs" and "legs" are one tag and the first spelling is kept. In the routine builder the "Tags" field takes a name on Enter and offers the account's other tags as one-tap chips. On the list every card shows its tags as badges, and a row of chips above the grid narrows the list to one tag; the chosen tag lives in the URL (`/?tag=legs`), so a reload or a bookmark keeps it. There is no tag management: saving a routine creates the tags it names and links them, and a tag that no routine uses any more is deleted at once. The API enforces the limits (constants in `shared/workout/schema.ts`): five tags per routine, and per account 10 on the free plan and 50 on Pro.

## Coach

The Coach button on the workout list opens `/coach`: a short form (goal, level, days per week, session length, equipment, limitation categories, and whether to create one routine or a program of up to three routines, or of one routine per training day on Pro) that returns routines ready to save. The form has checkboxes and choices only; nothing typed by a user is sent to the model. The model may use only the catalogue keys it was offered (nothing that needs equipment to someone without any) and the account's saved exercise names, each in its listed mode, and a free account gets at most 3 exercises and 3 rounds per routine. An answer that breaks a rule is handed back once with what is wrong; a second failure answers `502`. Routine names, tags and a short note come in the user's language (the `i18n_locale` cookie, else `Accept-Language`); keys are never translated. Each routine is shown as a card with "Save routine"; a program also has "Save all", and saving lands on the list narrowed to the program's shared tag. Without a model connection the page says so and offers the builder instead.

- **Provider.** Any OpenAI-compatible endpoint, called through [AI SDK](https://ai-sdk.dev) (`ai`, `@ai-sdk/openai-compatible`) with strict JSON output. Switching provider or model is configuration only (`shared/coach/plan.ts` turns the same Zod schema into the JSON schema the model must follow).
- **Weekly cap.** Accounts get 3 plans in 7 days (`FREE_COACH_PROMPTS_PER_WEEK` in `shared/coach/schema.ts`). **Unlock AI Coach** in the account menu or on the Coach form opens `/upgrade/coach`. The one-time $4.99 purchase removes the weekly cap. Workout storage and size still depend on Pro. Only plans subject to the cap are counted in `coach_prompt`. The count is checked before the model runs, under the account's row lock, and the row is only kept when a plan was delivered, so a failed call costs nothing and parallel requests cannot overshoot. A free account without a routine slot is refused before the model runs (`403 workouts_limit`), and a plan never holds more routines than the account can still save.
- **Plan size.** A plan holds at most 3 routines on a free account (`MAX_COACH_ROUTINES_FREE`) and one per training day, at most 7, on Pro (`MAX_COACH_ROUTINES_PRO`), both in `shared/coach/plan.ts`. The schema the model fills in always takes up to 7; the cap of the account is enforced where the answer is validated, so a larger answer is handed back once like any other rule break.
- **Knowledge base.** Markdown files in `server/assets/coach/knowledge/`, read on every request through Nitro's server assets (`useStorage('assets:server')`): an edit applies to the next request in development and ships with the build. The first line of a file is `<!-- applies: goal=…, level=… | source: … | updated: … -->`; a file is sent when every dimension it names holds one of its values (`goal`, `level`, `equipment`, `scope`, `limitation`; `*` stands for any), and a file without the header is always sent. The prompt is ordered rules → notes → offered catalogue → saved exercises → limits and form answers, so the part every request shares comes first. The sources are named in each header; keep the claims conservative and update the `updated` date when editing.
- **API.** `GET /api/coach/status` answers `{ "enabled": boolean, "remaining": number | null }` (`null` when unlimited or unavailable). `POST /api/coach/plan` takes the form and answers `{ "routines": […], "note": "…" }`, where each routine is what `POST /api/workouts` takes; errors are `400` (invalid form), `403 workouts_limit` (no routine slot left), `403 coach_limit` (the free week is used up) and `502 coach_unavailable` (no valid answer after two attempts; `503` when no model is configured).
- **Tests.** The end-to-end specs never call a real model: `e2e/coach.spec.ts` answers both Coach routes itself, and the weekly-cap spec sends the header `x-coach-mock: 1`, which only the dev server honours (a production build compiles the branch away), to get a deterministic fake that passes through the same validation, quota and cap. `npm run smoke:coach` is the one real request: after changing the endpoint or the model, run it to see a plan arrive and how long it takes.
- **OpenAI in the European Union.** `eu.api.openai.com` answers `401 "This endpoint is only accessible by projects with geography restrictions enabled"` until the project of the key has its data residency set to the European Union (project settings, Data controls). A key of any other project must use the global endpoint.

## Payments

The account menu offers two independent one-time purchases through [Paddle Billing](https://developer.paddle.com).

| Product | Price | Page | Paddle price setting | Access |
| --- | --- | --- | --- | --- |
| Gradus Pro | $2.99 | `/upgrade` | `PADDLE_PRO_PRICE_ID` | Removes workout limits |
| Gradus AI Coach | $4.99 | `/upgrade/coach` | `PADDLE_COACH_PRICE_ID` | Removes the weekly Coach plan cap |

Migration `0007` preserves unlimited Coach access for accounts already on Pro and labels previous orders as Pro. Addresses in `PRO_ACCOUNT_EMAILS` keep both benefits. New purchases unlock only the selected product.

- **Purchase.** Signed-in clients send `{ "product": "pro" }` or `{ "product": "coach" }` to `POST /api/checkout`. An empty request from older clients still selects Pro. The server chooses the price and account and returns `{ transactionId, clientToken, sandbox }`. An owned product returns `409`. Each product requires its own price ID and the shared Paddle settings. Coach also needs a configured model. Unavailable checkout returns `503` and a provider failure returns `502`.
- **Checkout.** The purchase button loads Paddle.js on demand and opens the transaction. The buyer returns to the product page with `?checkout=success`. While awaiting confirmation, the page hides the offer and checks `/api/me` every three seconds for up to a minute. The buyer can also choose **Check again**.
- **Webhook.** `POST /api/webhooks/paddle` verifies the raw body against `Paddle-Signature` using HMAC-SHA256. An invalid signature returns `401`. For `transaction.completed`, the server matches positive-quantity line items to exactly one configured product. It looks up the account by `custom_data.userId` with a case-insensitive email fallback. It records the product in `checkout_order` and sets `plan = 'pro'` or `has_coach = true` in one database transaction. Unique event and transaction IDs make replays harmless. Unmatched orders are recorded without granting access.
- **Refunds.** Both offers link to the public [refund policy](app/pages/refund-policy.vue) at `/refund-policy` (English and Czech). Gradus offers a 14-day money-back guarantee. Buyers can use their receipt or [Paddle support](https://paddle.net/). Honor the guarantee through **Transactions → select the purchase → Refund** if a request needs manual handling. Paddle processes the payment. Gradus does not automatically approve requests or restrict statutory rights.
- **Access after a refund.** Subscribe to both [adjustment.created](https://developer.paddle.com/webhooks/adjustments/adjustment-created/) and [adjustment.updated](https://developer.paddle.com/webhooks/adjustments/adjustment-updated/). The signed webhook saves each refund status once in `checkout_refund`. Only approved refunds covering the whole payment mark the original order as `refunded`. The user loses that product's paid benefits unless another completed purchase covers it. Other products, complimentary access, saved workouts, plans and history are unaffected. A refund arriving before the purchase prevents that order from granting access. Chargebacks and credits are separate adjustments and are ignored.
- **Choices you may want to revisit.** Paddle's SDKs refuse signatures older than five seconds; this app allows five minutes, because a replay is harmless here and a clock difference must not lose a paid order. `transaction.paid`, which arrives about a second earlier, is not handled: Paddle recommends `transaction.completed` for one-off charges.

To exercise signed webhooks locally, stop any existing dev server, run the local database migrations and use the following command. It tests each product on a throwaway account, including refunds, replay handling, weekly limits and repeat purchases. The dummy secret is for this local run only.

```sh
NUXT_PORT=3010 E2E_BASE_URL=http://localhost:3010 BETTER_AUTH_URL=http://localhost:3010 PADDLE_API_KEY= PADDLE_SANDBOX=true PADDLE_PRO_PRICE_ID=pri_gradustest PADDLE_COACH_PRICE_ID=pri_coachtest PADDLE_WEBHOOK_SECRET=local_integration_test npm run test:e2e -- checkout.spec.ts --project=desktop-light --workers=1
```

### Paddle setup

Start with a sandbox account: it works from `localhost` and moves no real money.

1. Create a [sandbox account](https://sandbox-vendors.paddle.com/signup).
2. Under **Checkout → Checkout configuration**, set the **Default payment link** to the app's own address ending in `/upgrade`. Paddle refuses to create transactions until it is set; sandbox accepts any address, a live account only an approved domain.
3. Under **Catalog → Products**, create each product in the table above. Add one one-time USD price per product with minimum and maximum quantity 1. Copy each price ID (`pri_…`) into the matching setting. Both products share the same credentials and webhook.
4. Under **My account → Settings → Authentication**, create an API key with the *Transaction → Write* permission (`PADDLE_API_KEY`) and, on the **Client-side tokens** tab, a client-side token (`PADDLE_CLIENT_TOKEN`; it starts with `test_` in sandbox).
5. Under **Events → Notifications**, create a destination of type URL that points at `https://<app>/api/webhooks/paddle` and subscribes to `transaction.completed`, `adjustment.created` and `adjustment.updated`. Open **Edit destination** in its menu and copy the secret key into `PADDLE_WEBHOOK_SECRET`.
6. Set `PADDLE_SANDBOX=true` and restart the dev server. When using separate Sandbox overrides, run `npm run dev -- --dotenv .env --dotenv .env.sandbox` and keep all Paddle settings in the Sandbox file.
7. Paddle can only call a public address. To try the webhook locally, forward it with a tunnel such as `hookdeck listen 3000 paddle --path /api/webhooks/paddle` and use the address the tunnel prints as the destination.
8. Pay with one of [Paddle's test cards](https://developer.paddle.com/concepts/payment-methods/card). The transaction should appear in **Transactions**, the server log should say `[checkout] txn_… granted`, and the purchased product should appear as active in the account menu. The [webhook simulator](https://developer.paddle.com/webhooks/simulator/test-webhooks) sends the same requests without a checkout.
9. To test refunds, open **Transactions** in Sandbox, choose the test order and select **Refund → Full refund**. Check that the product stays active while pending. [Sandbox approves refunds every ten minutes](https://developer.paddle.com/webhooks/adjustments/adjustment-updated/). After approval, reload the product page and verify that the offer returns and the other purchase remains active.
10. Going live: create a live account and pass its verification, recreate the products, key, token and destination there with live values (`PADDLE_SANDBOX` empty, a token starting with `live_`, a destination for the public address with its own secret), and get the domain approved under **My account → Settings → Website approval**. Then work through [Paddle's go-live checklist](https://developer.paddle.com/build/go-live-checklist).

## End-to-end tests

Playwright drives the real app in Chromium at three viewports (phone 390×844, tablet 768×1024, desktop 1280×800) in light and dark, and runs axe on every state it visits (`wcag2a`, `wcag2aa`, `wcag21aa`, zero violations allowed).

1. `npx playwright install chromium` — once per machine.
2. `npm run test:e2e`. It starts `npm run dev` itself and reuses a dev server that is already running; set `E2E_BASE_URL` to test another instance (the default is the dev URL from Setup).

The `setup` project (`e2e/global.setup.ts`) signs in once and keeps the session in `e2e/.auth/user.json`, which the six viewport projects reuse; the folder is ignored by git. The account is throwaway — a random address on the reserved `example.invalid` domain — and is seeded with two routines ("Interval mix", "Reps only") and one history entry. Specs add and remove their own data, and the player specs leave finished sessions in that account's history, so run them against a database you do not mind filling with test data. Tests run in parallel, including those of one file, so the builder specs take a lock in `test-results/` for the free plan's single spare routine. The Coach specs never call a real model (see [Coach](#coach)); the one that checks the weekly cap signs up a fresh account in a single project, which counts towards the sign-up limit of 5 per 10 minutes. The checkout specs never call Paddle either: the dev server takes the header `x-checkout-mock: 1` for a configured account, answers `/api/checkout` with a fixed transaction, and the spec itself answers the request for Paddle's script, so no key is needed.

`npm run smoke:tags` checks the tags API against the running app with the same account and leaves it as it was found; it signs up one throwaway account for the check that an account cannot reach another account's tags.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | yes | Postgres connection string. Local default points at the Docker Compose service. Hosted databases (Neon, Supabase, Vercel Postgres) are connected over SSL with certificate verification — keep `?sslmode=verify-full` in the URL (newer `pg` releases treat `sslmode=require` as unverified). |
| `BETTER_AUTH_SECRET` | yes | Random secret, e.g. `openssl rand -base64 32`. |
| `BETTER_AUTH_URL` | yes | Public URL of the app (`http://localhost:3000` locally). |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | no | When both are set, "Continue with Google" shows on the sign-in page. |
| `PRO_ACCOUNT_EMAILS` | no | Comma-separated e-mail addresses that get Pro and AI Coach without paying (case-insensitive). |
| `COACH_API_KEY` | for the Coach | Key of an OpenAI-compatible endpoint. With `COACH_MODEL` set, the Coach page shows its form; without either it says the Coach is not set up. |
| `COACH_BASE_URL` | no | The endpoint, default `https://api.openai.com/v1`. For the European Union set `https://eu.api.openai.com/v1`. |
| `COACH_MODEL` | for the Coach | Model id at that endpoint, for example a small fast model such as `gpt-5-mini`. |
| `COACH_REASONING_EFFORT` | no | `none`, `minimal`, `low`, `medium` or `high`: caps the thinking of a reasoning model so a plan arrives in seconds. Leave it empty for a model that rejects the parameter. |
| `PADDLE_API_KEY` | for payments | Paddle API key with the *Transaction → Write* permission. Sandbox keys contain `_sdbx`. Shared by both products. |
| `PADDLE_WEBHOOK_SECRET` | for payments | Secret key of the Paddle notification destination that reports completed transactions and refund adjustments to `/api/webhooks/paddle`. |
| `PADDLE_CLIENT_TOKEN` | for payments | Paddle client-side token that opens the checkout: `test_…` in sandbox, `live_…` live. It is public by design. |
| `PADDLE_PRO_PRICE_ID` | for Pro | One-time $2.99 price ID (`pri_…`). |
| `PADDLE_COACH_PRICE_ID` | for AI Coach | Separate one-time $4.99 price ID (`pri_…`). |
| `PADDLE_SANDBOX` | for payments | `true` while the values above are sandbox ones. Empty for live. |
| `NUXT_PUBLIC_I18N_BASE_URL` | for search engines | Public address of the app (no trailing slash), used for canonical URLs, `hreflang`, `sitemap.xml` and `robots.txt`. Defaults to the Vercel URL; set it when the app gets its own domain. Requests to any other host get `X-Robots-Tag: noindex`. |

## Deploy

The app is a standard Nuxt project, so any Node host or Vercel works.

**Vercel**

1. Push the repo to GitHub and import it in Vercel — Nitro detects the platform, no config needed.
2. Add the environment variables above: `DATABASE_URL` from a hosted Postgres, `BETTER_AUTH_URL` set to the production URL.
3. Every deploy runs the build, and `postbuild` applies migrations.

**Google sign-in**

Create OAuth credentials in Google Cloud Console and set the authorized redirect URI to
`<BETTER_AUTH_URL>/api/auth/callback/google` (for localhost use `http://localhost:3000/api/auth/callback/google`).

## Search engines

Signed-out visitors get a landing page at `/` (Czech at `/cs`), and the sign-in, sign-up and refund-policy pages are public as well. Everything else sits behind the login.

- **Languages** — English and Czech have separate URLs that point to each other with `hreflang` (`useLocaleHead` in `app/composables/useAppHead.ts`).
- **`robots.txt` and `sitemap.xml`** — served by `server/routes/`; the sitemap lists the public pages in both languages.
- **Previews and local runs** — `server/plugins/security-headers.ts` sends `X-Robots-Tag: noindex` unless the request's host is `NUXT_PUBLIC_I18N_BASE_URL`, so only the public address gets indexed.
- **Unknown addresses** return a real 404 page (`app/error.vue`); the workout player (`/run/…`) is `noindex` through `routeRules`.

To show up in results, add the site to Google Search Console (submit `sitemap.xml`), Bing Webmaster Tools and, for Czech visitors, Seznam Webmaster.

## Security

- **Brute-force protection** — sign-in limits live in Postgres (`rateLimit` table), so they hold across serverless instances: 5 password sign-ins per minute and 5 sign-ups per 10 minutes per IP (HTTP 429 with `X-Retry-After`).
- **Browser hardening (production build only)** — a strict Content-Security-Policy with a per-request nonce (`server/plugins/security-headers.ts`) plus `nosniff`, no framing, `strict-origin-when-cross-origin` referrers, Permissions-Policy and COOP/CORP headers (`routeRules` in `nuxt.config.ts`). Dev mode is exempt because Vite and DevTools inject inline scripts.
  Browsers report exactly one blocked `eval` per page: valibot (bundled in Nuxt UI) probes for JIT support and falls back to its interpreter. That one is harmless; anything else in the console deserves a look.
- **API** — responses are `no-store`; request bodies above 64 KiB are rejected with 413.
- **Checkout** — the Content-Security-Policy makes three exceptions for Paddle: its script (`cdn.paddle.com`), its stylesheet (`cdn.paddle.com` and `sandbox-cdn.paddle.com`) and the frame the checkout runs in (`*.paddle.com`). Both product pages load the script only when the buyer clicks the purchase button. Paddle Retain, which Paddle.js tries to load from `public.profitwell.com` in live accounts, stays blocked: it is about subscription recovery, not a one-time purchase. See [Payments](#payments).
- **Sessions** — the session is cached in a signed cookie for 5 minutes, so page loads do not query the database for the session (sign-out clears it; a revoked session can stay valid for at most 5 minutes).
- **Secrets** — rotate `BETTER_AUTH_SECRET` with `openssl rand -base64 32` (everyone signs in again, data stays). Turn on 2FA for GitHub, Vercel and Neon — those accounts can deploy code or read the database.
- **Known limits** — e-mail addresses are never verified (no transactional e-mail yet), so sign-up reveals whether an address is registered, and an address registered with a password cannot later be used with Google sign-in. There is no password reset. `npm audit` shows one high advisory in `tar`, pulled in by Nuxt's build tooling: it only runs at build time and has no compatible fix yet.

## Using it on a phone

- Open the app in the browser and use "Add to Home Screen" — it runs full screen and works offline.
- The screen stays on while a workout runs.
- Beeps play even with the silent switch on; the spoken "Start" follows the device's speech settings, so turn the ringer on to hear voice cues.
- If you leave or refresh the page during a workout, the list offers to resume where you stopped.
