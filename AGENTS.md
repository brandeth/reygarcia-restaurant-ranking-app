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
| Map | Leaflet 1.9 + react-leaflet 5, standard OpenStreetMap raster tiles (keyless). Client-only, lazy-loaded via `components/map/lazy-place-map.tsx` |
| Data / auth | **Supabase** via `@supabase/ssr` + `@supabase/supabase-js` (Postgres + Auth + a private Storage bucket for photos). Local dev runs in Docker via the `supabase` CLI (dev dependency). Guest mode keeps its map in `sessionStorage` and never touches Supabase |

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
- [x] **Brand: Grove as-is** (decided 2026-12-02). Use the starter tokens verbatim (light + dark), Bespoke Serif + Switzer from Fontshare, Lucide icons, and the brand kit's pin system. Effort goes into craft rather than a new system: the comparison card, map + rail linkage, and the rank numerals.
- [x] **Ranking (design challenge 1)** (decided 2026-12-03). Straight binary insertion, no buckets. "Too close to call" places the new place directly below the other and ends the questions. Marking a place been opens the questions right away, with "Rank later". Partial answers stay in this browser and resume, unless the ranking changed. Ranks show as positions (#1 to #n). Ranks are hidden during a comparison so they can't sway it. Reasoning in `README.md`.
- [x] **Map + list (design challenge 3)** (decided 2026-12-03). Desktop: list rail left, map fills the rest. Phones (< 640px): the map leads and the list is a bottom sheet with three stops: collapsed (handle and search only, added 2026-12-03), half (45%, the default) and full (90%). Choosing a pin brings a collapsed sheet back to half. Selecting a row flies to its pin and opens the popup; selecting a pin switches tab, scrolls to and highlights its row. One component serves `/map` and `/guest`. Reasoning in `README.md`.
- [x] **Personal, not a community** (decided 2026-12-03). Each user sees only their own places and ranking. No public feed, no search of other people's maps, no ranking across users. The only way in is a link the owner chooses to share (shareable maps). With no public audience, private entries and photos need no profanity filter or image moderation. Still to confirm when building shareable maps: leave photos and website links out by default, `noindex`, a report link, a way to switch off a shared map, and whether visitors can save a place to their own want-to-try list.
- [x] **Differentiators** (decided 2026-12-02), from `spec/differentiators.md`:
  1. **Add places by search (#2).** Keyless geocoding via OpenStreetMap Nominatim to fill address + coordinates from a name. Respect the usage policy: max ~1 request/second, a descriptive User-Agent (call it from a server route, not the browser), debounce input, cache results. Handle no results and ambiguous matches; always keep manual entry (type an address / click the map) as a fallback. Results are announced and keyboard-selectable.
  2. **Shareable maps (#1).** A public, read-only view of a user's map + ranking (everything, one list, or top N) via an unguessable link the owner can revoke. No edit controls and no private notes in the public view. Enforce visibility with Supabase RLS, not just the UI. Logged-out visitors get a gentle sign-up prompt.

Record each answer here (and the reasoning in `README.md`) once decided.

## Build order & progress (from the spec)

Mark a step `[x]` when it lands and note leftovers inline. This list is the source for "Next up" suggestions (see "After every change").

1. [x] Foundation: tokens + fonts, data types from `sample-places.json`, a keyless map rendering pins (lazy-loaded, client-only). *Done 2026-12-02. Pin clustering added 2026-12-03 (own grouping, no plugin). Leftovers: tile-failure fallback, warmer basemap filter.*
2. [x] Auth + database. *Done 2026-12-02: schema + RLS + ranking functions, email/password sign up / in / out, password reset, `/auth/confirm`, protected `/map`. Verified on local Supabase (23 DB rule checks + all auth flows in the browser). Leftovers: hosted Supabase project + Vercel env vars + auth redirect URLs; generated DB types (`supabase gen types`); `user_preferences` not used by the UI yet.*
3. [x] Place management (add / edit / delete / toggle status). *Done 2026-12-02: add/edit sheet at `/map/places/new` and `/map/places/[id]/edit`, map-click + "Pin map centre" location picker, delete with confirmation, "I've been" + Edit in pin popups, notice for places without a location. Verified in the browser on local Supabase. Photos added with step 6. Leftovers: add-by-search (differentiator, next to the location picker); Next dev "Insight": signed-in navigations aren't instant because the session read isn't cached (`'use cache: private'` candidate); switching status in the form discards unsaved visit fields.*
4. [x] Ranked list + want-to-try list, linked to the map. *Done 2026-12-03: `PlaceExplorer` on `/map` and `/guest` (rail from 640px, bottom sheet below, with a collapsed stop added the same day), tabs, sort/group, two-way hover + selection, legend, zoom bottom-left. Checked in the browser on `/guest` and, for the editable states, on a temporary page with sample data. Signed-in `/map` checked with real data during step 5. Photo thumbnails added with step 6. Leftovers: the zero-places state is map + prompt, no rail.*
5. [x] Comparison-based ranking flow. *Done 2026-12-03: binary insertion at `/map/places/[id]/rank`, opened by "I've been" and by saving a new been place; Rank it / Re-rank / Remove from ranking in popups (and in rows for places without a pin); ties, undo, shortcuts, resume. Verified on local Supabase with a throwaway user, plus `npm test`. Accessibility-tree pass 2026-12-05 (signed-in and guest): focus on the question, polite live progress, choice names read "Padella was better. Italian · Pasta, Borough Market, Re-ranking", focus on "Padella is your #2" after saving; the buttons now carry `aria-keyshortcuts` (also in the landing demo) and the live text matches the visible "Question 4 of 4". Leftovers: not yet tried with a real screen reader (NVDA / VoiceOver); nothing uses the comparison history beyond storing it.*
6. [x] Place detail sheet. *Done 2026-12-03: `/map/places/[id]` with rank or status, note, price, visits, tags, website, address and a still mini map; I've been / Rank it / Re-rank / Remove from ranking / Move to want to try / Edit / Delete. Opened by "Details" in popups, under the selected row, and in rows without a pin. Verified on local Supabase with a throwaway user (production build). Photos: add / change / remove in the details and in the add / edit form, thumbnails in rows and the ranking card. Leftovers: deleting a user (not possible in the UI yet) leaves their photo files in Storage; no screen-reader pass.*
7. [x] Search & filter driving map and list together, with a live result count. *Done 2026-12-03: one `FilterBar` in the rail (search, status, price, cuisine, tags), live "Showing 8 of 32 places", clear all, no-match ways out, and a map that refits to the matches (also when a place is added or moved out of view). Verified on a production build: `/guest` at desktop, 375px and 320px, light and dark, by keyboard; `/map` with a throwaway user. Leftovers: a new place that the current filters hide gives no hint beyond the count; filters reset on reload (not in the URL); no screen-reader pass.*
8. [x] Landing page + "Try as Guest". *Done 2026-12-04: a static landing page at `/`, redesigned twice the same day; the current one follows a product-landing reference the developer chose (Dribbble "Geoaether"): a herb-green scene (deep green-black after dark) over a drawn London street (restaurant shopfronts with awnings, the skyline behind) with map pins on a dotted route, behind a floating pill nav and centred headline, a picture of the app built from the sample (rail + pin map) overlapping the scene, a slowly moving strip of the sample's places (the app's initial avatars, not logos) where "trusted by" logos would go, four feature cards each topped with a piece of real UI, the working "Which was better?" demo on a meadow band, the sample in numbers, "Why compare instead of rate?" with four reasons, and a scene card to close. Full guest mode at `/guest`: add, edit, delete, details, I've been, rank, re-rank, remove from ranking, move to want to try, all in this tab's `sessionStorage`; "Start over"; a note that changes last until the tab closes, which turns into a sign-up prompt after the first change. Verified in the browser: guest flows at 1280px and 320px, light and dark, landing at 320, 375 and 1280px, light and dark, the demo by mouse and keyboard, production build with no console errors, `npm test` (27). Re-checked 2026-12-05: signed-in `/map` on local Supabase (details, re-rank with undo and a tie, move to want to try, I've been → ranking, Rank later → Rank it, no console errors); the places strip (one labelled list, the copy hidden) and the pinned hero (Shift+Tab into the covered intro scrolls it back) in the accessibility tree. Lighthouse 2026-12-05 (production build, mobile / desktop): `/` 98 / 100 performance, 100 accessibility, 96 / 100 best practices, 100 SEO; `/guest` 82–83 / 96 performance, 100 accessibility, 96 / 100 best practices. `/guest` on mobile misses the 85 target: its LCP is the first OSM tile (~4.6s simulated, 0.8s observed), which can only be requested after hydration loads Leaflet; a tile preconnect (`LazyPlaceMap`) didn't move the simulated score. Best practices 96 is OSM's 256px tiles on a high-density screen. Leftovers: guests can't add photos (by design: they need an account); guest data isn't carried into a new account; `/guest` mobile performance below 85 (above).*
9. Responsive pass, then Stretch (lists, taste stats, dark mode, persistence/error handling)
10. Differentiators: add places by search (can land alongside step 3), then shareable maps

## Design system essentials (Grove)

- **Colour:** OKLCH tokens, neutrals tinted toward green (hue ~145–155). Herb green `--color-primary` for actions and "been" pins; honey `--color-highlight` reserved for want-to-try and the current #1. Light mode is the default; dark mode is a "garden after dark".
- **Type:** Bespoke Serif (display, headings, rank numerals) over Switzer (UI/body), variable versions loaded from **Fontshare's CDN** in `app/layout.tsx` (decided 2026-12-02). The Fontshare licence allows self-hosting but forbids distributing the font files through a public repository, so **never commit the font files**. Request each family in its own URL: combining two `@1` variable fonts in one Fontshare request returns the wrong second family. Bespoke Serif's italic is a separate variable font (`bespoke-serif@2`), its own URL too; only pages that set italic serif download it. Avoid Inter / Playfair / Fraunces / Space Grotesk.
- **Shape:** soft radii (`--radius-lg` rows/cards, `--radius-xl` duel card/sheet); green-tinted shadows; 4px spacing scale.
- **Layout tokens:** `--rail-width` 25.75rem, `--sheet-max-width` 30rem, `--content-max-width` 72rem, `--page-max-width` 80rem.
- **Place identity:** cuisine-tinted initial avatars keyed by `cuisineGroup`. No bundled logos, no stock food photos.
- **Basemap:** the brand kit's CARTO tiles now need an API key (they return "API KEY REQUIRED" placeholders), so we use standard OSM tiles at `tile.openstreetmap.org` (decided 2026-12-02). `components/map/map.css` softens them with a CSS filter (desaturated, warm) and inverts them for dark mode. Attribution "© OpenStreetMap contributors" is required. Note: react-leaflet's `MapContainer` ignores `className` changes after mount, so theme classes go on a wrapper.
- **Pins:** `divIcon` teardrops. Green with the rank numeral for been, honey with a star for want; the #1 gets a honey halo and stays out of clustering. Clusters are a count in a ring showing the been / want split. Built in `components/map/pin-icon.ts` (44×48 tap box, tip on the anchor).
- **Icons:** Lucide (16px inline, 20px actions, 24px nav).
- **Tone:** fresh, opinionated, editorial. Explicitly not a dashboard.

## Design preview (`design-reference/preview.jpg`)

A concept image, **not** a spec: use it for direction, and let `design-challenges.md` decisions override it. What it shows for the desktop home screen:

- **Header:** "Tastemap." serif wordmark (with a full stop) on the left; on the right a pill search field ("Search your places"), an icon-only theme toggle, an icon-only reset button (e.g. reset guest data), and a primary pill CTA "+ Add a place".
- **Left rail (`--rail-width`), map fills the rest:** a "● London" city chip + count ("12 places · 9 ranked"); serif heading "Your top tables"; a one-line wedge ("Ranked head-to-head, so your #3 really is better than your #4, no five-star mush."); tabs **Ranked (n) | Want to try (n)** with an underline on the active tab; a horizontally scrolling row of cuisine filter chips ("All" active in green).
- **Ranked rows:** big serif rank numeral → square avatar → name + small uppercase cuisine tag (e.g. `BASQUE`) → "Area · been N×" (from `visits`) → price on the right as **four £ with the unused ones muted** (`£££` + faint `£`). The **#1 row** has a honey-tinted background and border and a "TOP PICK" label in honey.
- **Map:** warm, quiet light basemap; numbered green pins, the #1 pin larger with a halo; a small **legend card top-right** ("Been · ranked", "Want to try"); zoom controls bottom-left.

**Where we deliberately differ:**
- Avatars: the preview shows real logos; we use cuisine-tinted initials (brand kit: no bundled logos, and the logo differentiator wasn't picked).
- Search and filters: the preview puts search in the header and cuisine chips above the list; ours are both in the rail, with the chips behind "Filters", because the guidance asks for one filter surface.
- Basemap: the preview uses CARTO (now needs a key); we use filtered OSM tiles. Tune the filter toward the preview's warmth.

## Data rules worth remembering

- `status` is `"been"` or `"want"` in the app and the database (the sample JSON says `"ranked"`; `lib/places/sample-data.ts` maps it). Want places have `rank: null` and never show a rank numeral. A **been place with `rank: null`** is visited but not placed yet (or removed from the ranking): green pin with a dot, offer "Rank it".
- `lat`/`lng` may be null (location not set): such places stay in lists but aren't pinned (`hasLocation()`).
- `cuisine` is one filterable string; `specialty` is editorial flavour ("Italian · Pasta").
- `priceLevel` 1–4 or `null`, rendered £–££££ with a text equivalent; never "£null".
- `website` may be `null` (Silk Road): render the link only when present.
- Edge cases baked in: empty note (`akoko`), long note (`brat`), overlapping pins (Whitechapel, ~7 in Soho), far-south outliers (`silk-road`, `peckham-bazaar`) that "fit all pins" must include.

## Supabase & auth

**Key files:** `supabase/migrations/` (schema, RLS, functions), `supabase/config.jsonc` (local stack), `lib/supabase/{server,client,proxy,env}.ts`, `proxy.ts`, `lib/auth.ts` (Data Access Layer: `getCurrentUser`, `requireUser`, `safeNextPath`), `lib/places/db.ts` (row → `Place` mapping, queries), `app/(auth)/` (pages + Server Actions), `app/auth/confirm/route.ts` (email links: PKCE `code` or `token_hash`).

**Rules:**
- **Ranks change only through `set_place_rank(place, rank, comparisons)` and `unrank_place(place)`** (called via `supabase.rpc`). They save comparisons and shift other ranks in one transaction. Clients have no privilege to write `rank`, `user_id`, or `comparisons` directly; deleting a place closes its gap via trigger. Binary insertion runs in the client, which sends only the **answers**: `placeByAnswers()` replays them against the current ranking and works out the rank itself.
- A `been` place must be unranked before it can switch to `want` (check constraint).
- Every table has RLS (owner-only). Adding a table means adding RLS policies and explicit grants in a new migration; never edit an applied migration.
- With Cache Components, anything that reads the session goes **inside `<Suspense>`**. `lib/supabase/server.ts` calls `connection()` before `cookies()` so Supabase's clock reads never run during prerender.
- `proxy.ts` refreshes the session and makes optimistic redirects (`/map` → sign-in; signed-in users skip `/sign-in`, `/sign-up`). Pages and Server Actions still verify with `requireUser()`/`getClaims()`; never rely on the proxy alone.
- Redirect targets from `?next=` go through `safeNextPath()` (same-site paths only).
- Auth errors are shown in plain language; reset requests never reveal whether an email exists.

**Local dev:**
- `npx supabase start` (Docker Desktop must be running) → put the printed API URL and publishable key in `.env.local` (see `.env.example`). Studio: http://127.0.0.1:54323, Mailpit (auth emails): http://127.0.0.1:54324.
- `npx supabase db reset` replays migrations on a clean DB (wipes local data). `npx supabase migration new <name>` for schema changes.
- `npm test` runs the ranking, filter and clustering logic tests.
- After any schema change, run `supabase/checks/ranking-and-rls.sql` (command in its header); every line must be PASS. Add a check for each new rule.
- `npx supabase migration up` applies new migrations without wiping local data.
- Email confirmation is on locally (matches hosted). **Seeded test account:** `supabase/seed.sql` creates a confirmed local user (credentials in `.env.example`) owning the full London sample (32 places, 14 ranked, 25 comparisons) on every `supabase start`/`db reset`. It is generated: edit `data/sample-places.json` or `scripts/generate-seed.mjs`, then `npm run seed:generate`. Never apply the seed to a hosted project (`db push` skips it by default; don't pass `--include-seed`).

**Hosted setup (before deploy):** create the project, run the migrations (`npx supabase link` + `npx supabase db push`), set `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (and `NEXT_PUBLIC_SITE_URL`) in Vercel, and in Auth → URL Configuration set the Site URL and add `https://<domain>/**` to the redirect URLs. Default email templates work as-is (PKCE).

## App structure & Next 16 gotchas

**Signed-in app (`app/map/`):** `layout.tsx` holds the header and a `@sheet` parallel-route slot; `page.tsx` is the map. Forms open as a modal side sheet (`components/ui/sheet.tsx`, native `<dialog>` + `showModal()`) at their own URL: `@sheet/places/new`, `@sheet/places/[id]/edit`. Place writes go through Server Actions in `lib/places/actions.ts` (each re-checks the user), validated by `lib/places/validation.ts`; success calls `revalidatePath("/map", "layout")` then redirects. Edit and rank accept `?from=details`, so Cancel, Save and Done return to the detail sheet; × and Escape always close to `/map`.

**Map + list (`components/explorer/`):** `PlaceExplorer` owns tab, sort, selected and highlighted ids; `PlaceRail` / `PlaceRow` and `PlaceMap` only report events up. `PlaceExplorer` also owns the filters: `filterPlaces()` (`lib/places/filter.ts`, pure, no path aliases, tested) gives both lenses the same `places`, `FilterBar` is the only filter UI, and `FitToPlaces` in `place-map.tsx` decides when the map refits. A hidden place loses its selection. Ranks stay the real ones, never renumbered. Sorting and grouping live in `lib/places/sort.ts`. Row → map goes through a `request` object (a new object repeats the request); pin → list uses Leaflet's `popupopen` / `popupclose`, because Enter opens a popup without firing `click`. Text on honey uses `text-on-highlight` (`--color-on-highlight`, our one addition to Grove): `--color-text-primary` turns near-white in dark mode. `--color-text-tertiary` fails AA in dark mode at small sizes; use secondary for text people need to read.

**Phone sheet:** `PlaceExplorer` owns `stop`, and `--sheet-rest` sets both the sheet's height and where the map ends. The map box therefore changes size: `ResizeWithContainer` tells Leaflet, and `PlaceMarker` calls `invalidateSize()` before flying, because a late resize would cut the flight short. Popups need `POPUP_ROOM_BELOW` so their pin stays above the sheet. Every swipe has a button that does the same.

**Clusters (`lib/map/cluster.ts`, `components/map/pin-layer.tsx`):** `groupPins()` is pure and works in pixels at one zoom: pins closer than 44px join, on their best-ranked place. The #1 and the selected place keep their own pin, and neighbours are nudged clear of them. Opening a cluster zooms in; when no zoom can separate it (one building), it opens a list instead. Regrouping swaps Leaflet markers, so `PinLayer` moves focus with the place. It also closes popups on Escape, which Leaflet only does while the map itself has focus.

**Ranking (`lib/ranking/`, `components/ranking/`):** `replayAnswers(rankedIds, answers)` is the single rule for the next question, undo, resume and the server check. Keep it pure and free of path aliases so `npm test` can run it directly in Node. `RankingCard` snapshots the list on mount, because saving refreshes the page data underneath it. `Sheet` has a `card` variant for this centred dialog. The card shares the landing demo's layout: centred header and progress, two choice cards whose name row takes the spare height (so a wrapping name never knocks their details out of line), "New" / "Re-ranking" as a tag on the subject card's top edge (read after the name), an "or" between them from 640px, "Too close to call" and Undo side by side with the way out (Rank later / Finish later / Keep at #n) centred below. The double-tap guard means rapid key presses in tests only count once.

**Place details (`components/places/place-detail.tsx`):** display only; actions, "Add a location" and the footer come in as slots (`place-detail-actions.tsx` holds the signed-in ones). It moves focus to the name when the status or rank changes, because the button that did it disappears. Every Leaflet map uses `BaseTiles` from `components/map/map-base.tsx`, and maps inside a sheet add `ResizeOnOpen`. Use `TwoStepButton` for in-place confirmations.

**Guest mode (`app/guest/`, `components/guest/`, `lib/places/guest-*.ts`):** the same shell as `/map` (header, explorer, `@sheet` slot with details, new, edit and rank). Shared components never import Server Actions or hard-code `/map`: they read `usePlaceActions()` (`components/places/place-actions.tsx`), whose default is the signed-in actions and `base: "/map"`, and `GuestProvider` swaps in guest versions with `base: "/guest"` and `photos: false`. Add any new place action there, for both. The data rules live in `lib/places/guest-data.ts` (pure, tested, mirrors the database: ranks stay 1..n, unrank before want, delete drops comparisons). `lib/places/guest-store.ts` holds this tab's copy in `sessionStorage` (`tastemap:guest:v1`) behind `useSyncExternalStore`; the server and hydration always see the sample, so sheets that look up a place by id wait for `useHydrated()` before saying "not found". Deleting marks the id as leaving and navigates first, so its sheet never flashes "not found".

**Landing page (`app/page.tsx`, `components/landing/`):** static, no session read, no photos. The green scenes sit inside `.tm-scene` (globals.css): `--scene-*` colours from Grove's light tokens by day and a night set after dark (both the `prefers-color-scheme` and the manual `data-theme` blocks), with `--scene-haze` following the page background and button pairs (`--scene-button*`) that stay visible on either sky. The secondary ("Try as guest") is near-solid after dark (88%, with a blur): see-through, the street's route and pins behind it made it hard to read on phones. Section headings that wrap on phones keep their last phrase together (`whitespace-nowrap`), so "One map, / one honest list" breaks at the comma, not before a lone word. The hero headline keeps "to eat" together on phones ("Your definitive / map of where / to eat") and "where to eat" from `sm` ("Your definitive map of / where to eat"). "Why compare instead of rate?" is centred while it sits above its reasons (below `lg`) and left-aligned beside them from `lg`. `street.tsx` draws one side of a London street (shops with striped awnings in front; a dome and the Shard behind) with the app's pins (honey with a star, white with a green dot) marking the awning shops on a dotted route; `flip` mirrors the buildings but not the pins, and uses a second pin arrangement. After dark the windows light up (`--scene-window`) and honey pins glow (`--scene-glow`). It fades out at the bottom. (It replaced round tree canopies, which read as clouds.) Only the hero's intro pins (`stacked-panels.tsx`, after GSAP's "pinned panels with overscroll" demo, no GSAP; the developer wants it between the headline and the app picture alone, gradual, and with no shrinking). There are two `data-panel`s in `page.tsx`: the intro (nav, headline, buttons, street scene) and everything from the app picture down. The second pulls up into the scene by `--hero-overlap` (set on `<main>`: 10 / 12 / 16rem), see-through over the overlap and page colour below, so at rest it looks like one hero; the intro's bottom padding and the streets' phone `bottom` use the same variable. The motion is scroll-driven CSS (`.tm-cover` in globals.css, `animation-timeline: scroll(root)`): the intro sticks once its bottom meets the window's and fades at full size (holding most of its colour for the first 60%), while the picture rises over it at 1/`SLOWDOWN` (2.5) of the scroll speed through a `translateY` that grows to `--cover-extra`. The script only measures the plain flow (with `data-ready` removed) and sets `--cover-top/-start/-end/-extra`, then `data-ready`; `.tm-cover-spacer` adds the extra scroll length, which the pushed-down picture covers, so the page still ends at the footer. Focus moving into the covered intro scrolls back to it. Without scroll timelines (Firefox) or with reduced motion, nothing pins. Don't put `overflow` on any ancestor of the panels (it breaks sticky), and add new landing sections inside the second panel, not as new panels. The hidden Browser pane doesn't advance scroll-driven animations between script reads: take a screenshot at each scroll position, then read. The hero has a scroll-driven parallax (pure CSS in globals.css, `animation-timeline: scroll(root)`): `.tm-parallax-street` sinks 12rem over 100vh. The app picture is never tilted or angled (the developer asked for it flat; an earlier version tipped it back). It sits behind `@supports` and `prefers-reduced-motion: no-preference`, so other browsers get the still page; the animation shorthand resets the timeline, so `animation-timeline` comes after it. The hidden Browser pane doesn't repaint between script reads: check it with screenshots at a few scroll positions. `app-preview.tsx` is the hero's picture of the app: one `role="img"` with a label, rail + map from the sample, map first on phones as in the app. Its map (and the map feature card's) is real: `preview-map.tsx`, a still Leaflet map with OSM tiles, the app's pin and cluster icons and `groupPins`, the app's light/dark tile treatment, refitting when its box resizes. Nothing in it is focusable (it sits inside a `role="img"`), so the attribution is plain text without Leaflet's link prefix. `lazy-preview-map.tsx` loads it only when it nears the viewport (IntersectionObserver), inside an `isolate` wrapper so overlays stay above Leaflet's panes. Until then `london-map.tsx`, the sample drawn in SVG on the server (Web Mercator, the Thames as a polyline, pins grouped with `groupPins`), stands in underneath; give each copy its own `id` (it names the street pattern). `place-marquee.tsx` is the places strip: two copies of the list (the second `aria-hidden`) slide by half (`animate-marquee` in globals.css; speed is the inline `animation-duration`, since a custom property inside the theme's `--animate-*` resolves at `:root`). It coasts to a stop under the pointer and on focus, by keyboard or a tap (the strip is a focusable region; its focus ring sits on a wrapper because the edge-fade mask would hide it), and gets back up to speed when they leave: CSS can only pause outright, so an effect eases the CSS animation's `playbackRate` (set it directly, not with `updatePlaybackRate()`, which waits for a painted frame). There's no pause button, by the developer's choice; hover, focus and reduced motion are the ways to stop it (WCAG 2.2.2). With reduced motion it stops, drops the copy and scrolls by hand. Its grid column must be able to shrink (`min-w-0` / `grid-cols-1`), or the 15,000px track widens the page. `feature-cards.tsx` holds the four cards and their UI pieces (`aria-hidden`; titles carry the meaning). `landing-duel.tsx` runs `replayAnswers` on the sample top ten: same shortcuts as the app (hints only for `pointer-fine`), focus moves to the result and back to the first choice. Its card is centred and symmetrical: each choice is a grid whose name row takes the spare height, so a wrapping name never knocks the two cards' details out of line; an "or" sits between them from 640px; "Too close to call" and Undo sit together, centred. If the scene shows white in `next dev` after editing globals.css, the dev server is serving a stale stylesheet: restart it (a production build is right).

**Photos:** `lib/places/prepare-photo.ts` shrinks the image in the browser to a 1600px JPEG plus a 160px square (redrawing also drops GPS metadata). The Server Actions check it, store both as `<user id>/<uuid>.jpg` and `<uuid>-thumb.jpg` in the private `place-photos` bucket, and delete the old files. `app/photos/[file]/route.ts` serves them to their owner at a fixed, cacheable URL; `Place.photo` is that URL. A new photo is always a new name. Delete files through the Storage API, not SQL. `serverActions.bodySizeLimit` is 3mb for this. Photos are garnish (brand kit): they sit below the name, rank and actions. Guests get a note instead of the photo field (`PlaceForm`'s `photos` prop). Shareable maps will need their own photo route, and the form's "only you can see it" hint will need rewording.

**Gotchas (each cost a bug here):**
- **A popup button that removes itself** must `stopPropagation()`: once it's out of the DOM, Leaflet takes the click for one on the map and closes whatever popup just opened.
- **A bare `grid` column can't shrink below its content** (a text input is ~200px wide): use `grid-cols-1` (`minmax(0,1fr)`) for anything that must fit 320px.
- **A `<dialog>` can't sit inside a `<p>`** (React reports invalid nesting, a hydration error waiting to happen): text that holds a button with its own confirmation dialog goes in a `<div>`.
- **A file picker's `cancel` event bubbles** to the `<dialog>`, so `Sheet` ignores `cancel` from anything but itself.
- **`sr-only` text is absolutely positioned**: inside a scroll area that isn't `relative`, it escapes and gives the whole sheet a second scrollbar.
- **Async work before a form submits** (preparing a photo) must hold the Save button, or the place saves without it and says nothing.
- **Row-level triggers see stale ranks in multi-row statements**: `places_close_rank_gap` is now per statement and renumbers. Test bulk operations, not only single rows.
- **`/map` reloading in a loop in dev** (seen once, 2026-12-03): Turbopack kept sending `restart` for an unchanged chunk, while a production build was fine. Check `next build && next start -p 3100` before hunting for an app bug, and restart `next dev`.
- **`Sheet` opens its dialog in a layout effect.** `showModal()` moves focus to ×, so in a plain effect it ran after the content's own effects and stole focus from the ranking question.
- **Don't pass `undefined` for a Leaflet option** (e.g. `minWidth`): it overrides the default, and the popup width becomes `NaN`.
- **A popup's auto-pan cancels `flyTo`**: `PlaceMarker` turns `autoPan` off during the flight and restores it on `moveend`.
- Overlays placed over the map need a z-index above Leaflet's panes (400) and controls (1000), or an `isolate` wrapper around the map.
- The Browser pane pauses animations while it isn't painting, and hydration can wait too: take a screenshot after a page load before scripting clicks, and re-check after a screenshot before calling a transition or smooth scroll broken.
- **Every slot needs a `page.tsx` for the parent URL**, not just `default.tsx`. `default.tsx` only applies on a full page load; on client navigation back to `/map`, a slot without a matching page keeps showing its last content (the sheet stayed open after saving). `children` still needs `app/map/default.tsx` for hard loads of `/map/places/*`.
- **Cache Components keeps old routes alive in React `<Activity>`** (hidden, not unmounted; effects cleaned up and re-run on show). react-leaflet's `MapContainer` crashes when revealed (`reading 'appendChild'`), so every map uses `key={useRemountOnReveal()}` (`lib/use-remount-on-reveal.ts`). Anything else holding imperative DOM/library state needs the same thought.
- **Preserved state leaks into "fresh" screens**: the sheet is keyed on `useRouter().bfcacheId`, so every push to a sheet URL starts clean while back/forward restores a draft. `document.getElementById` can also find elements inside hidden Activity copies; check `checkVisibility()` when testing.
- **React resets forms after an `action` prop finishes**, which would wipe a long form on a validation error. The place form submits via `onSubmit` + `startTransition(() => formAction(formData))` instead (auth forms are short and echo the email back instead).
- **Leaflet `setIcon()` replaces the marker element**, dropping attributes like `aria-label`; `PlaceMarker` re-applies it in an effect keyed on icon + label. Clicks on controls rendered inside a map container bubble to the map: wrap them with `DomEvent.disableClickPropagation`.
- Anything reading cookies/params must sit inside `<Suspense>`; the Supabase server client calls `connection()` first (see Supabase & auth).

## Non-negotiables

- **Accessibility (WCAG 2.1 AA):** the map counts. Markers are focusable with accessible names; list rows drive the map; the comparison is keyboard-first (buttons, shortcuts, a "too close to call" option, `aria-live` progress and "Placed at #4"); ranked list is `<ol>`, want list `<ul>`; been/want never by colour alone; respect `prefers-reduced-motion`.
- **Performance:** lazy-load the map, never block first render on tiles. Targets: landing TTI < 2s, map with pins < 3s, comparison step < 300ms perceived; Lighthouse Perf > 85, A11y > 90, Best Practices > 90.
- **Guest mode:** one click from the landing page, seeded from the sample JSON, session-scoped, never touches the real DB, gentle sign-up prompts only.
- **Submission:** deployed URL; submit the guest route (e.g. `/guest`), not the landing page.

## After every change (required)

After **every** implementation, bug fix, or improvement:

- Update "Build order & progress" (tick finished steps, note leftovers).
- End the response with the git hand-off, then **Next up**: 1–3 suggested next tasks, most valuable first, each with a one-line reason. Draw from leftovers, the build order, and anything found while working (bugs, debt, a11y/perf gaps). Say so if nothing is pending.

### Git hand-off

End the response with a copy-ready git hand-off for the developer:

1. **Branch name**: kebab-case with a type prefix: `feat/`, `fix/`, `refactor/`, `perf/`, `style/`, `docs/`, `chore/`, `test/` (e.g. `feat/comparison-flow`).
2. **Commit title**: Conventional Commits, imperative, ≤ 72 chars (e.g. `feat(ranking): add binary-insertion comparison flow`).
3. **Commit description**: a short summary of what changed and why, then bullet points of the notable changes. **No hard line wraps**: the summary is one line, and each bullet is one line however long, so it pastes naturally.

Put each of the three in its own fenced code block so it can be copied on its own.

- **No `Co-Authored-By` trailer** or any other AI attribution line in commit messages, and none in PR descriptions either.
- Provide the hand-off; don't create branches, commit, or push unless the developer asks.

## Collaboration

- **Specified features** (Core/Stretch with acceptance criteria): implement efficiently to spec.
- **Design-it-yourself features** (the 3 in `design-challenges.md`): ask clarifying questions and reason through trade-offs before building. This is where the developer's product thinking shows.
- **Brand kit:** Grove is the chosen system and the design source of truth. Use its tokens rather than ad-hoc colours, sizes or radii.
- Encourage recording significant design and product decisions in `README.md` as they happen, not afterwards.
- Aim for accessible, semantic, responsive-first code with clean component boundaries.
