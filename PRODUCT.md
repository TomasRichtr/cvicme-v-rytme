# Product

<!-- impeccable:product-schema 1 -->

> Status: written in Phase A by a design agent without an interview. Facts marked *(confirmed)* come from the README, the code or the owner's brief; facts marked *(inferred)* are working assumptions the owner should confirm or correct.

## Platform

web

## Users

- People who train in intervals (bodyweight circuits, HIIT, work/rest rounds) at home, outdoors or in a gym and want the timer to run itself so they never count or watch a clock. *(inferred from the exercise catalogue and README)*
- Primary device is a phone with the app installed to the Home Screen as a PWA (Safari on iOS is the named install path); desktop browsers are a secondary, occasional context. *(inferred from the owner's brief)*
- Czech and English speakers. The name and the exercise catalogue are Czech-first; the default locale is English. *(confirmed in code; which market is primary is open)*
- Anyone who creates an account (e-mail with password, optional Google sign-in). New accounts start on the free plan; Pro lifts workout limits. *(confirmed in README)*

## Product Purpose

Gradus is an interval workout timer. A user builds a routine from exercises (timed or rep-based), each followed by a rest, repeated for a number of rounds with an optional longer break between rounds. During the run the app counts down, beeps and speaks cues, and every finished or stopped session is saved to history.

It exists so that during a workout nobody has to count, remember what comes next or look at a stopwatch: the app keeps the rhythm.

Success looks like: a routine is set up in about a minute, started with one tap, and followed from arm's length without reading; the session lands in history without an extra action.

## Positioning

- Installed from the browser as a PWA: no app store, works offline once installed, keeps the screen on during a run, beeps even with the silent switch on. *(confirmed in README)*
- A fixed catalogue of about 100 bodyweight exercises in 7 categories (upper body push, upper body pull, lower body, core, cardio and full body, mobility and warm-up, with equipment), plus the user's own saved exercises. It is a timer, not a video library or coaching subscription. *(confirmed in code)*
- Bilingual EN and CS with Czech plurals; each language has its own URL (English unprefixed, Czech under `/cs`). *(confirmed in code)*
- Signed-out visitors see a landing page at `/` and `/cs`: what the app is, how it works, limits, prices and questions, stated as facts in the brand voice. *(confirmed in code)*
- A free plan with three clear limits (3 workouts, 3 exercises and 3 rounds each) instead of a time-limited trial. *(confirmed in README)*

## Operating Context

The player runs mid-exertion: hands are busy or sweaty, the screen sits on the floor, a mat or a shelf 1–3 m away, music often plays from another app, light changes (gym, outdoors, evening), and the phone is held in one hand or not at all. The user glances for three things (which phase, how long left, what is next), taps large controls without looking, and leaves the screen on for the whole session. Anything that must be read, scrolled or precisely tapped during a run is in the way. *(conditions from the owner's brief; distances inferred)*

- Before a run: pick a routine from a short list (at most 3 on the free plan) and start it.
- Between runs: build or tweak a routine in the builder (name, rounds, break between rounds, ordered exercises with duration or reps and a rest after each).
- After a run: a summary (rounds completed, time) and back to the list; sessions accumulate in History.
- An interrupted run (page left or reloaded) can be resumed from the list.

Working mode of the surfaces (from the owner's brief): every screen is an Operate surface. The visitor came to complete a task; scanability, consistency, native expectations and the real usage scene outrank expression, and brand lives in precise details. `/upgrade` offers Pro for $2.99 and `/upgrade/coach` offers AI Coach for $4.99. Both are one-time purchases.

## Capabilities and Constraints

Confirmed in code and README:

- Routine: name, number of rounds, optional break between rounds, ordered exercises (catalogue, saved or one-off name), each in Timed or Reps mode with a rest after it.
- Player: a 10 s "Get ready" phase, countdown with beeps in the last 5 seconds, spoken cues, wake lock, Pause/Resume, Done for rep steps, Previous, Restart, Skip, and Stop with a confirmation.
- History of finished and stopped sessions.
- Limits enforced by the API and mirrored in the UI: free plan 3 workouts, 3 exercises and 3 rounds; Pro unlimited; at most 50 saved exercises per account.
- Coach: accounts get 3 generated plans in 7 days unless they have unlimited AI Coach access. The limits of the free plan (3 exercises, 3 rounds, the routine slots left) also bound what a plan may hold, and a plan holds at most 3 routines on a free account and one per training day (up to 7) on Pro.
- Accounts: e-mail with password; optional Google sign-in when configured.

Constraints any design must respect:

- PWA installed from Safari on iOS and used in desktop browsers; offline once installed.
- Two locales (EN, CS); Czech strings run about 30–40 % longer and need four plural forms.
- Light and dark colour scheme plus "follow system"; WCAG AA contrast in both.
- Nuxt UI 4 with Tailwind 4 semantic colours only; system font stack today, no webfont.
- Security headers and CSP allow self-hosted assets only.
- Free-tier limits, the audio and voice-cue code and the timeline logic are fixed.
- Not built yet: password reset, e-mail verification.

## Coach

An optional assistant for people who would rather not build a routine themselves. On the workout list, the Coach button opens a short form — goal, level, days per week, session length, equipment, limitation categories (checkboxes only, no free text) and one routine or a program of up to three routines, or of one routine per training day on Pro — and returns routines built only from the app's catalogue and the account's saved exercises, shown as cards to save one by one or together. It needs a model connection; without one the page says so and points to the builder. AI Coach removes the three-plan weekly cap. Pro controls the size and number of saved workouts. Its suggestions are general exercise ideas, not medical advice. *(inferred from the owner's brief; see the README section "Coach")*

Open decisions (not decided by this document):

- Which locale and market are primary.
- Whether Android (Chrome) installs are a target alongside iOS.
- Whether the brand colour may change (app icon and manifest are orange today).
- Whether the spoken Czech cue uses informal address on purpose while the rest of the UI is polite.

## Brand Commitments

- Name: Gradus (full and short name).
- Brand mark in the app: the `timer-reset` icon from Lucide.
- Voice: short, plain, second person, encouraging without hype ("Keep going", "Workout complete").
- Current palette: orange primary, teal secondary, zinc neutral. It is the baseline to build on, not a contract; if the palette is re-rolled, the PWA icons and manifest colours change with it.

## Evidence on Hand

- README with setup, locales, free plan, saved exercises, deploy and security notes.
- Exercise catalogue with English and Czech names (`shared/exercises.ts`, `i18n/locales/en.json`, `i18n/locales/cs.json`).
- App icons in `public/` (192, 512 and maskable 512 PNG, apple-touch-icon).
- No testimonials, usage numbers, screenshots or pricing research exist; future work must not invent them.

## Product Principles

1. The run comes first: nothing between the user and Start, and nothing on the player that must be read or precisely tapped.
2. The app keeps the rhythm, not the user: every player state answers phase, time left and what is next at a glance.
3. Quiet between runs: building and picking a routine is fast and plain; no gamification, streaks or feed.
4. Works where workouts happen: installed, offline, one hand, any light, both colour schemes, both languages.
5. Honest limits: the free plan is fully usable, and Pro is described plainly.

## Accessibility & Inclusion

- Readable at a glance from 1–3 m and operable one-handed with wet hands: large numerals, controls of at least 44 px, primary actions in the lower half of the screen. *(from the owner's brief)*
- WCAG 2.1 AA in light and dark: 4.5:1 for text, 3:1 for controls and phase colours. The phase is never conveyed by colour alone (text label plus spoken cue).
- Beeps and voice cues are the non-visual channel; motion respects `prefers-reduced-motion`.
- Zoom is never disabled. No further screen-reader requirement has been stated. *(open)*
