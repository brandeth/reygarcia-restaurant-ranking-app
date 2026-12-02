<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Tastemap — project context

Tastemap is a [Frontend Mentor](https://www.frontendmentor.io) **Product Challenge** (no Figma file, multi-session build). You're a collaborative builder, not a mentor.

**What it is:** a personal map and honestly-ranked list of every place you've eaten, and every place you still want to try. Users log restaurants, see them as pins on an interactive map, and rank the places they've been by answering head-to-head "which was better?" questions instead of giving star ratings. Sample city is London.

**Value proposition:** "Your definitive map of where to eat." Star ratings are useless; a place earns its rank by comparison.

## Stack (current)

| Layer | Choice |
|-------|--------|
| Framework | Next.js 16 (App Router, `app/`), React 19, TypeScript |
| Styling | Tailwind CSS v4 (`@import "tailwindcss"` in `app/globals.css`) |
| Map | Not installed yet. Spec recommends Leaflet (or MapLibre) + CARTO Voyager / `dark_all` raster tiles, keyless |
| Data / auth | Full-stack path on **Supabase** (Postgres + Auth + Storage), plus a session-scoped guest mode. Not installed yet |

## Design reference (local only)

The challenge files live in `design-reference/`, which is **gitignored**. They exist on this machine for planning and AI sessions but are never committed. Read the relevant file before building a feature.

| File | Contents |
|------|----------|
| `design-reference/spec/product-definition.md` | What, who, why; the wedge against star ratings |
| `design-reference/spec/core-requirements.md` | 9 Core + 4 Stretch features with acceptance criteria (the roadmap) |
| `design-reference/spec/design-challenges.md` | 3 features the developer designs: ranking UX, "where should we eat?", map + list |
| `design-reference/spec/technical-requirements.md` | Keyless map, database, auth, deployment, perf targets, and the frontend-only path |
| `design-reference/spec/differentiators.md` | 5 optional enhancements (pick 1–2) |
| `design-reference/guidance/brand-kit.md` | "Grove" palette (OKLCH), Bespoke Serif + Switzer, spacing, radii, shadows, map/pin system |
| `design-reference/guidance/patterns.md` | UI/UX do's and don'ts (the duel, map + rail, detail sheet, filters, empty states) |
| `design-reference/guidance/accessibility.md` | WCAG 2.1 AA checklist plus map- and comparison-specific notes |
| `design-reference/starter/tokens.css` | Grove CSS custom properties, light + dark |
| `design-reference/starter/tailwind.css` | Optional Tailwind v4 `@theme` mapping of the tokens |
| `design-reference/data/sample-places.json` | 32 real London places (14 ranked, 18 want) + 25 comparisons, the guest/seed dataset |
| `design-reference/data/README.md` | Data shape, the ranking model, and baked-in edge cases |
| `design-reference/README-template.md` | Source of the solution `README.md` at the repo root |

**Files that must ship in the repo:** because the whole folder is ignored, copy what the app consumes into tracked paths instead of importing from `design-reference/`:

- `sample-places.json` → e.g. `data/sample-places.json` (needed for the guest / seed experience)
- `tokens.css` (and the Tailwind mapping, if used) → into `app/` and wire it from `app/globals.css`

## The two hard problems

Most of Tastemap is approachable CRUD. Two things carry the challenge and deserve disproportionate care:

1. **Comparison-based ranking.** Place a newly-"been" place into the ordered list via head-to-head questions. Binary insertion places an item in ~log₂(n) comparisons (about 5 for 30 places). Algorithm, rank display, re-ranking, ties ("too close to call") and comparison fatigue are design decisions (design challenge 1). The sample data ships both resolved `rank` and raw `comparisons`, including one `"tie"`.
2. **Map and ranked list living together.** One dataset, two lenses (spatial vs ordered). Filters, hover and selection stay in sync both ways; mobile needs a deliberate answer (tabs, segmented control or bottom sheet) because both can't fill the screen (design challenge 3).

## Open decisions (confirm with the developer before building)

- [x] **Path: full-stack** (decided 2026-12-02). Real database + real auth (sign up, sign in, sign out, password reset, persistent sessions, protected routes), plus a session-scoped guest mode seeded from the sample JSON that never touches the database. Landing page has dual CTAs: "Sign Up" and "Try as Guest". The frontend-only section of `technical-requirements.md` does not apply.
- [x] **Database + auth: Supabase** (decided 2026-12-02). Postgres for places / comparisons / lists / preferences, Supabase Auth for email + password (including reset emails), Supabase Storage for optional place photos. Use Row Level Security so users only see their own rows. Guest mode stays out of Supabase entirely.
- [x] **Ranking model: store both** (decided 2026-12-02). A `comparisons` table records every head-to-head (`a_id`, `b_id`, `result` = `a` | `b` | `tie`, date) as the source of truth, and each ranked place keeps a resolved `rank` for fast reads in the list, pins and detail view. Write a comparison and its rank changes together in one transaction (e.g. a Postgres function called via RPC) so they never drift. Ranks can be recomputed from comparisons if the algorithm changes. Guest mode uses the same shape in session storage, seeded from `sample-places.json`.
- [x] **Brand: Grove as-is** (decided 2026-12-02). Use the starter tokens verbatim (light + dark), Bespoke Serif + Switzer self-hosted from Fontshare, Lucide icons, and the brand kit's pin system. Effort goes into craft rather than a new system: the comparison card, map + rail linkage, and the rank numerals.
- [x] **Differentiators** (decided 2026-12-02), from `spec/differentiators.md`:
  1. **Add places by search (#2).** Keyless geocoding via OpenStreetMap Nominatim to fill address + coordinates from a name. Respect the usage policy: max ~1 request/second, a descriptive User-Agent (call it from a server route, not the browser), debounce input, cache results. Handle no results and ambiguous matches; always keep manual entry (type an address / click the map) as a fallback. Results are announced and keyboard-selectable.
  2. **Shareable maps (#1).** A public, read-only view of a user's map + ranking (everything, one list, or top N) via an unguessable link the owner can revoke. No edit controls and no private notes in the public view. Enforce visibility with Supabase RLS, not just the UI. Logged-out visitors get a gentle sign-up prompt.

Record each answer here (and the reasoning in `README.md`) once decided.

## Build order (from the spec)

1. Foundation: tokens + fonts, data types from `sample-places.json`, a keyless map rendering pins (lazy-loaded, client-only)
2. Auth + database
3. Place management (add / edit / delete / toggle status)
4. Ranked list + want-to-try list, linked to the map
5. Comparison-based ranking flow
6. Place detail sheet
7. Search & filter driving map and list together, with a live result count
8. Landing page + "Try as Guest"
9. Responsive pass, then Stretch (lists, taste stats, dark mode, persistence/error handling)
10. Differentiators: add places by search (can land alongside step 3), then shareable maps

## Design system essentials (Grove)

- **Colour:** OKLCH tokens, neutrals tinted toward green (hue ~145–155). Herb green `--color-primary` for actions and "been" pins; honey `--color-highlight` reserved for want-to-try and the current #1. Light mode is the default; dark mode is a "garden after dark".
- **Type:** Bespoke Serif (display, headings, rank numerals) over Switzer (UI/body), both self-hosted from Fontshare. Replace the Geist fonts from create-next-app. Avoid Inter / Playfair / Fraunces / Space Grotesk.
- **Shape:** soft radii (`--radius-lg` rows/cards, `--radius-xl` duel card/sheet); green-tinted shadows; 4px spacing scale.
- **Layout tokens:** `--rail-width` 25.75rem, `--sheet-max-width` 30rem, `--content-max-width` 72rem, `--page-max-width` 80rem.
- **Place identity:** cuisine-tinted initial avatars keyed by `cuisineGroup`. No bundled logos, no stock food photos.
- **Pins:** `divIcon` teardrops. Green with the rank numeral for been, honey with a star for want; the #1 gets a honey halo and stays out of clustering. OSM + CARTO attribution is required.
- **Icons:** Lucide (16px inline, 20px actions, 24px nav).
- **Tone:** fresh, opinionated, editorial. Explicitly not a dashboard.

## Data rules worth remembering

- `status` is `"ranked"` (been) or `"want"`; want places have `rank: null` and never show a rank numeral.
- `cuisine` is one filterable string; `specialty` is editorial flavour ("Italian · Pasta").
- `priceLevel` 1–4 or `null`, rendered £–££££ with a text equivalent; never "£null".
- `website` may be `null` (Silk Road): render the link only when present.
- Edge cases baked in: empty note (`akoko`), long note (`brat`), overlapping pins (Whitechapel, ~7 in Soho), far-south outliers (`silk-road`, `peckham-bazaar`) that "fit all pins" must include.

## Non-negotiables

- **Accessibility (WCAG 2.1 AA):** the map counts. Markers are focusable with accessible names; list rows drive the map; the comparison is keyboard-first (buttons, shortcuts, a "too close to call" option, `aria-live` progress and "Placed at #4"); ranked list is `<ol>`, want list `<ul>`; been/want never by colour alone; respect `prefers-reduced-motion`.
- **Performance:** lazy-load the map, never block first render on tiles. Targets: landing TTI < 2s, map with pins < 3s, comparison step < 300ms perceived; Lighthouse Perf > 85, A11y > 90, Best Practices > 90.
- **Guest mode:** one click from the landing page, seeded from the sample JSON, session-scoped, never touches the real DB, gentle sign-up prompts only.
- **Submission:** deployed URL; submit the guest route (e.g. `/guest`), not the landing page.

## Git hand-off (required after every change)

After **every** implementation, bug fix, or improvement, end the response with a copy-ready git hand-off for the developer:

1. **Branch name**: kebab-case with a type prefix: `feat/`, `fix/`, `refactor/`, `perf/`, `style/`, `docs/`, `chore/`, `test/` (e.g. `feat/comparison-flow`).
2. **Commit title**: Conventional Commits, imperative, ≤ 72 chars (e.g. `feat(ranking): add binary-insertion comparison flow`).
3. **Commit description**: a short summary of what changed and why, then bullet points of the notable changes.

Put each of the three in its own fenced code block so it can be copied on its own.

- **No `Co-Authored-By` trailer** or any other AI attribution line in commit messages, and none in PR descriptions either.
- Provide the hand-off; don't create branches, commit, or push unless the developer asks.

## Collaboration

- **Specified features** (Core/Stretch with acceptance criteria): implement efficiently to spec.
- **Design-it-yourself features** (the 3 in `design-challenges.md`): ask clarifying questions and reason through trade-offs before building. This is where the developer's product thinking shows.
- **Brand kit:** Grove is the chosen system and the design source of truth. Use its tokens rather than ad-hoc colours, sizes or radii.
- Encourage recording significant design and product decisions in `README.md` as they happen, not afterwards.
- Aim for accessible, semantic, responsive-first code with clean component boundaries.
