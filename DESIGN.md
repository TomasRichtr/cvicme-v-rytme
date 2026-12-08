---
name: Cvičme v rytmu
description: Interval workout timer that keeps the rhythm, on a phone at arm's length and at a desk in between.
colors:
  primary: "#116B66"
  primary-dark: "#2DD4BF"
  secondary: "#0F8F84"
  secondary-dark: "#2DD4BF"
  phase-work: "#F04E00"
  phase-work-dark: "#FF7A1A"
  phase-rest: "#0F8F84"
  phase-rest-dark: "#2DD4BF"
  phase-prepare: "#53606E"
  phase-prepare-dark: "#98A2B3"
  success: "#16794A"
  success-dark: "#75E0A7"
  info: "#175CD3"
  info-dark: "#84CAFF"
  warning: "#946200"
  warning-dark: "#FBD44C"
  error: "#B42318"
  error-dark: "#FDA29B"
  text: "#0E141B"
  text-dark: "#FFFFFF"
  text-muted: "#53606E"
  text-muted-dark: "#98A2B3"
  bg: "#FFFFFF"
  bg-dark: "#0B0F13"
  bg-muted: "#F3F5F7"
  bg-muted-dark: "#11161B"
  bg-elevated: "#E9EDF1"
  bg-elevated-dark: "#171E25"
  border: "#D3DAE0"
  border-dark: "#27313B"
typography:
  clock:
    fontFamily: "-apple-system, system-ui, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "min(6rem, calc(100cqw / 3))"
    fontWeight: 600
    lineHeight: 1
    fontFeature: "tabular-nums"
  title:
    fontFamily: "-apple-system, system-ui, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.333
  heading:
    fontFamily: "-apple-system, system-ui, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.556
  body:
    fontFamily: "-apple-system, system-ui, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  secondary:
    fontFamily: "-apple-system, system-ui, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: "-apple-system, system-ui, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    letterSpacing: "0.025em"
rounded:
  sm: "4px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.bg}"
    rounded: "{rounded.sm}"
    height: "44px"
    padding: "8px 12px"
  button-primary-outline:
    textColor: "{colors.primary}"
    rounded: "{rounded.sm}"
    height: "44px"
    padding: "8px 12px"
  button-neutral-outline:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    height: "44px"
    padding: "8px 12px"
  button-destructive:
    backgroundColor: "{colors.error}"
    textColor: "{colors.bg}"
    rounded: "{rounded.sm}"
    height: "44px"
    padding: "8px 12px"
  card:
    backgroundColor: "{colors.bg}"
    rounded: "{rounded.sm}"
    padding: "16px"
  input:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    height: "44px"
    padding: "8px 12px"
  tab-item:
    textColor: "{colors.text-muted}"
    height: "48px"
    padding: "8px 0"
  badge-neutral:
    backgroundColor: "{colors.bg-elevated}"
    textColor: "{colors.text}"
    typography: "{typography.secondary}"
    padding: "2px 8px"
---

# Design System: Cvičme v rytmu

## Overview

**Creative North Star: "The Metronome"**

A metronome does one thing with total reliability and shows it plainly: a steady beat, a readable scale, a case without ornament. The interface takes after it. Every screen is a tool that a person uses mid-exertion or between two workouts: nothing decorative stands between them and the next step, and everything that remains is drawn with the precision of an instrument face — one-pixel lines, one corner radius, system type in three weights of one family, and numbers set in tabular figures so that columns of seconds do not jitter.

Colour is spent on meaning, not on mood. Teal marks the one primary action of a screen and the current place in navigation. Orange and teal stripes, borrowed from the player's work and rest phases, describe a routine at a glance before a single word is read. Everything else is a neutral grey scale that carries text, lines and quiet surfaces. Depth is never painted with shadows: a surface is separated by its line or by one step of the neutral scale.

**Key Characteristics:**
- One corner radius for the whole product (4 px); circles are reserved for the timer ring, the avatar and radio dots.
- 1 px borders and rings; no shadows on any surface, overlay or toast.
- System font stack only; titles at weight 600, body at 400, labels at 600 with wide tracking.
- Tabular figures wherever a number can change: clocks, durations, rounds, table columns.
- 44 px smallest target everywhere; 48 px for the primary control on the player and the tab bar.
- One solid primary button per screen; every other action is an outline or a ghost.
- Motion of 150–250 ms that reports a state change and stops when the system asks for reduced motion.

## Colors

Two schemes carry the same roles: a warm paper-white scheme for daylight and a cool near-black scheme for evening and gyms; the user may follow the system or pick one.

### Primary
- **Metronome Teal** (#116B66 light / #2DD4BF dark): the one solid action on a screen, the active navigation item, links, the checked state, the focus ring. In dark it doubles as the rest phase because both mean "steady".
- **Rest Teal** (#0F8F84 light): the secondary palette entry; it backs the rest segments of a routine and secondary emphasis in the light scheme.

### Phase colours
- **Work Orange** (#F04E00 light / #FF7A1A dark): effort. The player ring and headline gradient during an exercise, and the work segments of every routine strip.
- **Rest Teal** (#0F8F84 light / #2DD4BF dark): recovery. Rest and round-break segments.
- **Prepare Slate** (#53606E light / #98A2B3 dark): the countdown before a run and the neutral starting point of the ring.

### Status
- **Success Green** (#16794A / #75E0A7), **Info Blue** (#175CD3 / #84CAFF), **Warning Amber** (#946200 / #FBD44C), **Error Red** (#B42318 / #FDA29B): toasts, inline validation text and the destructive confirmation button. Status colour is never used decoratively.

### Neutral
- **Ink** (#0E141B / #FFFFFF): headings and body text.
- **Slate** (#53606E / #98A2B3): secondary text, placeholders, inactive tabs, group captions. It clears 4.5:1 on the default surface in both schemes.
- **Paper** (#FFFFFF / #0B0F13): the default surface — pages, cards, the header, the tab bar.
- **Mist** (#F3F5F7 / #11161B): a quiet surface for table group rows.
- **Fog** (#E9EDF1 / #171E25): one step up from paper — neutral badges, skeletons, hover on ghost controls.
- **Line** (#D3DAE0 / #27313B): every border, ring and divider. One weight only: 1 px.

### Named Rules
**The One Solid Rule.** A screen owns exactly one solid teal button. Start on a workout card is an outline, Continue is an outline, Retry is an outline, Cancel is always an outline, so that the solid button is findable without reading.

**The Phase Palette Rule.** Orange means work, teal means rest, slate means get ready. These three hues appear only where a routine's time is drawn — the player and the mini strips — and never as decoration elsewhere.

## Typography

**Display and Body Font:** the system UI font stack (`-apple-system, system-ui, Segoe UI, Roboto, Helvetica Neue, sans-serif`) — San Francisco on Apple devices, Segoe on Windows, Roboto on Android. No webfont is loaded: the app must work offline on the first launch and read like the platform it lives on.

**Character:** one family, three weights. Weight and size carry the hierarchy; nothing is set in italics, small caps or letter-spaced caps beyond the 12 px captions.

### Hierarchy
- **Clock** (600, up to 96 px, line-height 1, tabular): the countdown inside the ring. It never exceeds a third of the ring's width, so five characters ("10:00) drop to 72 px.
- **Title** (600, 24 px phones / 30 px from 640 px, line-height 1.33): one per screen, the page's `<h1>`.
- **Headline** (600, 30–36 px on the player and summary; 24 px from 640 px): the current phase or exercise name and the end-of-run state.
- **Heading** (600, 18 px): card and section titles such as a routine's name or "Exercises".
- **Body** (400, 16 px, line-height 1.5): form input, list text, dialog descriptions. Inputs stay at 16 px so phones do not zoom on focus.
- **Secondary** (400, 14 px, Slate): metadata such as "2 rounds · 3 exercises · 15 s round break", table cells and helper notes.
- **Label** (600, 12 px, tracking 0.025 em, upper case): group captions in lists, column-less captions on the player ("Rounds", "Time") and table group rows.

### Named Rules
**The Tabular Rule.** Any number that can change or be compared is set in tabular figures: clocks, durations, round counts, the history table. Prose numbers may stay proportional.

**The Three-Weight Rule.** 400 for reading, 500 for control labels, 600 for titles and captions. Nothing is bold (700) and nothing is lighter than 400.

## Layout

The product is phone-first and grows by structure, not by scale. Three breakpoints decide the layout: `md` (768 px) moves navigation from a bottom tab bar into the header, `lg` (1024 px) splits the builder into two panes, and `xl` (1280 px) turns history into a table. A `sm` step (640 px) widens paddings and columns only.

- **Header** (56 px phones, 64 px from 768 px, sticky, 1 px bottom line, Paper): on phones the brand on the left and the account avatar on the right, nothing else. From 768 px: brand left, Workouts and History centred as a group, then language, theme and account on the right as 44 px controls 8 px apart, with 16 px between the three groups.
- **Tab bar** (48 px plus the safe-area inset, fixed to the bottom, Paper, 1 px top line): Workouts and History as icon-over-label items. Pages reserve the same height at their end.
- **Content**: a single centred column with 24 px vertical padding (32 px from 640 px) and 16 px side padding (24 px, then 32 px). Reading widths are capped: routine cards in up to three columns, history and the phone builder at 48rem, the two-pane builder and the history table at 60–64rem.
- **Spacing rhythm**: 4 px inside a control, 8 px between sibling controls, 16 px between a label and its control or between rows, 24 px between sections, 32 px of page padding. More space sits above a heading than below it.
- **Safe areas**: the header, tab bar, player and the builder's summary bar pad by `env(safe-area-inset-*)`; `viewport-fit=cover` is set.
- **Density**: lists are rows in one bordered group divided by 1 px lines rather than one card per row; tables use 8 px × 16 px cells.

## Elevation & Depth

There are no shadows. A surface is separated from what is behind it by one of two means: a 1 px Line border or ring (cards, inputs, dialogs, menus, toasts, the tab bar), or one step of the neutral scale (Mist under a table group row, Fog on hover). Overlays sit on a 75 % Fog veil (`bg-elevated/75`) and draw a ring instead of a drop shadow; nothing blurs what is behind it.

### Named Rules
**The Line-Or-Tint Rule.** Separate with a line or with a tint, never with both a line and a shadow, and never with a blur. A card is Paper with a Line ring; that is the whole material.

## Shapes

One radius: 4 px, on buttons, inputs, cards, dialogs, menus, toasts, badges and skeletons. Fully round shapes are limited to things that are round by meaning: the timer ring, the avatar, radio dots and the pill of a routine strip. Borders are always 1 px in Line; a control shows its border as an inset ring so that its 44 px box never changes size between states.

### Named Rules
**The One-Radius Rule.** If a corner is not a full circle, it is 4 px. There is no second radius to choose.

## Components

- **Buttons**: 4 px corners, weight 500 labels, 44 px minimum height (48 px for the player's main control), icon 20 px. Solid teal for the one primary action; primary outline (teal text, 50 % teal ring) for the prominent secondary actions such as Start and Continue; neutral outline for per-row tools such as edit and delete; neutral ghost for toolbars and tool rows; error solid for a destructive confirmation. Hover lets a quarter of the surface through a solid button, tints an outline with 10 % teal and a ghost with Fog; focus is a 2 px teal ring offset 2 px. Icon-only buttons are square 44 × 44 and centre their icon; a stretched button centres icon and label together.
- **Inputs**: Paper, 4 px corners, inset Fog-Accent ring (Line at rest), 16 px text, 44 px tall. Focus turns the ring teal; an error turns it red and sets the message below in Error Red. Number fields keep their plus and minus inside the field.
- **Cards**: Paper, 4 px corners, 1 px Line ring, 16 px padding (24 px from 640 px), no shadow. A card holds one routine or one summary; cards are never nested.
- **Routine card**: title, optional duration badge, a metadata line, a mini strip, the numbered exercises with their effort and rest in tabular figures, and a footer with Start (outline, stretched) beside square edit and delete.
- **Mini strip** (`WorkoutMiniStrip`): a 6 px tall rounded strip of proportional segments separated by 1 px gaps — orange for work, teal for rest. Rep-based exercises take a fixed share because they have no length. It is decorative (`aria-hidden`) and always stands next to text that says the same thing.
- **Tab bar item**: icon 20 px over a 12 px weight-500 label, 48 px tall, Slate when inactive and teal with `aria-current="page"` when active.
- **Header controls**: the language switch is a joined pair of 44 px square buttons; the theme switch is a joined pair of icon buttons; the account is an avatar with the name from 1024 px. On phones the language and theme live in the account menu as two labelled rows of checkable cells.
- **Confirm dialog**: Paper, 4 px corners, 1 px ring on a Fog veil, 32rem wide at most. A title, one sentence of consequence, then Cancel (neutral outline) and the destructive action (error solid) — both 44 px, Cancel first in reading and focus order, and the button names the action ("Delete workout", "Stop workout", "Discard changes").
- **Bottom sheet** (phones): a full-height panel that slides up from behind a Fog veil with a 1 px top line, a title and close button, a search field that is never focused on open, and 44 px rows grouped under 12 px captions.
- **Alerts and empty states**: an alert is a tinted 10 % box with a 25 % ring in its status colour and outline actions; an error state always carries "Try again". An empty state is a bordered card with an icon, a title and one sentence.
- **Skeletons**: Fog blocks in the shape of the content they stand in for, pulsing only when the system allows motion.
- **Toasts, tooltips, menus**: Paper, 1 px ring, 4 px corners, no shadow. A toast is 76 px tall at least and has a 44 px close target.
- **Player**: full viewport, no header or tab bar. A phase-tinted gradient at the top, the phase name, the ring with the clock, the round and what is next, then one main control that stays the same element from Start through Pause and Resume to Done, flanked by Previous, Restart and Skip.

## Do's and Don'ts

### Do:
- **Do** use semantic colours (`text-muted`, `bg-default`, `border-default`, `bg-phase-work`) and never a palette value, so both schemes and any future re-roll hold.
- **Do** give every control at least 44 px in both directions; 48 px for the player's main control and tab bar items.
- **Do** put exactly one solid primary button on a screen and make everything else an outline or a ghost.
- **Do** draw routines with the phase palette and keep those hues out of everything else.
- **Do** set changing numbers in tabular figures and let Czech strings run 30–40 % longer than English.
- **Do** separate with a 1 px line or one neutral tint, and use 4 px for every corner that is not a circle.
- **Do** name a destructive button after its action and focus the safe one when a confirmation opens.
- **Do** respect `prefers-reduced-motion`: fade or jump, never slide, pulse or sweep.

### Don't:
- **Don't** use shadows, blurs or glass on any surface, including overlays.
- **Don't** write a raw pixel, colour or arbitrary value in markup; add or use a design token instead.
- **Don't** use more than the three weights 400, 500 and 600 or load a webfont.
- **Don't** convey a phase or a state by colour alone; pair it with a word, an icon or a spoken cue.
- **Don't** put a second navigation, a picker or any other control in the phone header besides the brand and the account.
- **Don't** autofocus a text field on a phone; the keyboard opens only when the user taps into it.
