# Tastemap — [Your Name]

[ONE-LINE DESCRIPTION — e.g. "A personal, honestly-ranked map of where I eat in [your city]."]

**Challenge:** [Tastemap on Frontend Mentor](https://www.frontendmentor.io/challenges/restaurant-ranking-app)

**Live URL:** [your-deployed-url.com]

![Screenshot of your solution](./screenshot.png)

---

## Overview

<!-- Brief description of your implementation. What did you build? Which path did you take —
     full-stack (auth + database) or frontend-only (localStorage)? What's the experience like? -->

### Tech Stack

<!-- List your technology choices -->

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Map | Leaflet + react-leaflet, OpenStreetMap tiles (keyless) |
| Database | Supabase (Postgres) |
| Authentication | Supabase Auth (email + password) |
| Hosting | |
| Styling | Tailwind CSS v4 + the "Grove" design tokens (Bespoke Serif, Switzer) |
| Other | |

---

## Design Decisions

These are the product and design choices I made where the spec left room for interpretation. The three below are the challenge's named design challenges — the reasoning here is the point of the whole project.

### The Ranking Experience

**The problem I was solving:** turning "which was better, A or B?" into an ordered list I trust, without asking so many questions that ranking becomes a chore.

**My approach:**

- **Binary insertion:** each place is compared with the middle of the list, then the middle of the remaining half. That is at most 4 questions for 14 ranked places and 6 for 40.
- **Shown as a position** (#1 to #n), not a score. Ranks are hidden while choosing, so a number can't sway the answer.
- **Too close to call** puts the place directly below the one it tied with and ends the questions.
- **Second thoughts:** undo the last answer, re-rank one place without touching the order of the rest, or take a place out of the ranking and keep it on the map.
- **Fatigue:** the questions open right after "I've been", show "Question 2 of up to 4", work from the keyboard, and can be left and resumed.
- **Both are stored:** every comparison, and each place's resulting position. The server replays the answers to work out the position, so the two can't disagree when they are saved.

**Why I chose this approach:** it is the fewest questions that still compare places directly. I rejected a "loved it / fine / not for me" step first, because it brings back the absolute rating the app exists to avoid. The cost is that one wrong answer can misplace a place, which is why undo and re-ranking are always close by.

**What I'd do differently:**

### The "Where Should We Eat?" Moment

**The problem I was solving:**
<!-- Turning a map of pins into an actual decision when someone is hungry and undecided. -->

**My approach:**
<!-- A filtered shortlist? "Surprise me"? "Near me" with geolocation? Which inputs did you ask for, and which did you deliberately leave out? -->

**Why I chose this approach:**

**What I'd do differently:**

### Map and List, Living Together

**The problem I was solving:** the map answers "what's near me?" and the ranked list answers "what's best?". They show the same places, so they have to feel like one product, including on a phone where both can't fill the screen.

**My approach:**

- **Desktop:** a ranked rail on the left and the map filling the rest, both always visible.
- **Phones:** the map leads, with the list as a bottom sheet that rests at three heights: half, nearly full, or collapsed to just the search box when you want the map. Swipe it, or use the buttons. Choosing a pin brings a collapsed list back, so you still see its row. The map ends where the sheet begins, so pins centre in the visible area.
- **Two-way linking:** hovering or focusing a row highlights its pin, and the reverse. Choosing a row flies to its pin and opens the popup. Choosing a pin opens the right tab and scrolls to its row.
- **One component** serves both the signed-in map and the guest map.

**Why I chose this approach:** a bottom sheet keeps both views on screen, so a tap in one can be seen in the other; a Map / List toggle would hide one of them. Moving the map on selection means a chosen place is never off-screen.

**What I'd do differently:**

### Other Design Choices

- **Personal, not a community.** You see only your own places and ranking, because a position only means something against the other places you have eaten at. Other people get in only through a link you choose to share. There is no public feed or combined ranking, which also leaves trolls without an audience.
- **One place to search and filter, driving both views.** Search and the Filters panel sit above the list, and the same matches show on the list and the map. Picking two cuisines or prices widens the results, because a place only has one of each. Picking two tags narrows them. Search ignores accents and punctuation, so "cafe" finds "Café".
- **Filtering never renumbers the ranking.** Your #9 is still #9 when only Soho is showing. If the matches are all in the other list, the empty list says so and takes you there.
- **Crowded pins become a count, but never #1.** Soho has a dozen places within a short walk, so pins closer together than a fingertip join into a ring that shows how many are been and how many are want to try. Tapping one zooms in, or lists the places when they share a building. The current #1 and the place you picked always keep their own pin. I wrote the grouping instead of using a plugin, so it stays in step with the list and works by keyboard.
- **Place details are a side sheet with their own URL**, so the map and list stay in place behind them. Rank or status comes straight after the name, followed by one obvious next step ("I've been", "Rank it" or "Re-rank"). Taking a place out of the ranking or back to want to try asks once, in place.
- **Choosing a row still moves the map**, rather than opening details. Details are one step further, from the popup or the selected row.
- **Photos are optional and private.** They are shrunk in the browser, which also removes location data, and only their owner can load them. In the details they sit below the name, rank and main action. In the list a photo replaces the cuisine initial, which stays as the fallback.
- **The small map in the details is a still picture**, so it can't trap scrolling on a phone.
- **Guest mode is the whole app, not a demo.** One click from the landing page opens the London sample, and a guest can add, edit, delete and rank exactly as they could with an account. Nothing is locked behind sign-up except photos, which need somewhere private to live. Their map stays in the browser tab and never reaches the database, and the list says so from the start: changes last until the tab closes. After the first change, that note becomes the sign-up prompt. There are no pop-ups on arrival and no gates. "Start over" brings the sample back.
- **The landing page follows a product-landing reference, in Grove's own materials.** The reference (the "Geoaether" weather landing page on Dribbble) gets its warmth from an illustrated scene with the real product placed in front of it, and from feature cards that each show a piece of the actual interface. Tastemap does the same without photos or stock art (the brand rules out both): the scene is Grove's herb green over a drawn London street, where the reference has clouds and trees: restaurant shopfronts with striped awnings in front, a dome and the Shard behind, and the app's own map pins marking the restaurants on a dotted route. A first try used round tree canopies, but without trunks they read as clouds, and a street says "places to eat" more directly. After dark it becomes the brand kit's "garden after dark": a deep green-black sky, windows lit honey and want-to-try pins that glow. The product in front of it is the app itself, built from the real London sample rather than a screenshot, so it stays sharp and follows the theme: the ranked list beside a real OpenStreetMap map of London with the app's own pins and clusters. That map loads only as it nears the screen, with a drawn version of the same pins standing in, so the tiles never hold up the first paint. The hero borrows GSAP's "pinned panels with overscroll" demo: the headline, buttons and street scroll until their end reaches the bottom of the window, then hold still while the picture of the app rises over them at 40% of the scroll speed, so the hand-over is slow and gradual, fading into the green behind at full size (the demo also shrinks them; that was left out). It's scroll-driven CSS, so the picture moves with the scroll on the compositor and never lags it; browsers without scroll timelines get a plain page. Only that hand-over does this; from the app picture down the page scrolls normally. It's built on sticky positioning with a small script for the fade, not a scroll library: scrolling stays native, nothing jumps as it loads, keyboard focus brings a covered panel back out, and people who ask for reduced motion get one plain scrolling page. As you scroll, the street behind the picture of the app sinks more slowly than the page (the picture itself stays flat, never tilted): a scroll-driven CSS animation, so it needs no script and costs the main thread nothing, and it simply isn't there in browsers without scroll timelines or for people who ask for reduced motion. Where a SaaS page shows a strip of customer logos, this one slides the sample's 32 places past, each drawn the app's way (cuisine-tinted initial, name, area). Real restaurant logos were considered and dropped: the brand kit bundles none, and a restaurant's mark in that spot would read as an endorsement it never gave. The strip coasts to a gentle stop when you hover over it, tab to it or tap it, picks up speed again when you leave, and stands still (as a strip you scroll) for people who ask for reduced motion. There is no separate pause button: hovering, focusing and reduced motion are the ways to stop it; its stats are the sample's real numbers, including zero star ratings. The ranking stays something to do rather than read about: the "Which was better?" demo runs the real insertion rule on the sample's top ten, so a visitor feels the wedge in three or four taps. An earlier pass tried an editorial, all-type layout instead; the reference won because showing the app answers "what is this?" faster.

<!-- Document any other significant design decisions: the pin system, the detail sheet, cuisine avatars, the landing page approach, empty states, etc. -->

---

## Development Journey

### Initial Approach vs. Final

<!-- What was your initial plan? What changed as you built? Were there any pivots? -->

### Decisions Reconsidered

<!-- What seemed right at first but needed rethinking? (The ranking display and the mobile map/list relationship are common ones.) -->

### What Surprised Me

<!-- What was harder than expected? Easier? Map clustering, touch gestures, keeping views in sync, and re-ranking stability are usual suspects. -->

### Session Breakdown

<!-- How did you structure your working sessions? What did you accomplish in each? Add rows for however many sessions you worked across. -->

| Session | Focus | What I Accomplished |
|---------|-------|-------------------|
| 1 | | |
| 2 | | |
| 3 | | |

---

## AI Collaboration Reflection

<!-- This section documents how you worked with AI throughout the project. -->

### How I Used AI

<!-- What was AI most helpful for? Where did you rely on your own judgment — especially on the ranking algorithm and the map/list relationship? -->

### What Worked Well

<!-- Which prompting strategies or collaboration patterns produced the best results? -->

### What I Learned

<!-- How did your approach to AI collaboration evolve across sessions? What would you do differently next time? -->

### Where I Pushed Back

<!-- Were there moments where AI suggestions weren't right? How did you identify and correct course? -->

---

## Differentiators

### Chosen Differentiator(s)

<!-- Which differentiator(s) did you pick — shareable maps, keyless place-search, taste recap, or multi-city/travel mode? -->

**1. Add Places by Search (Keyless Geocoding)**

**Why I chose this:**

**How it enhances the product:**

**Implementation highlights:**

**What I learned:**

**2. Shareable & Social Maps**

**Why I chose this:**

**How it enhances the product:**

**Implementation highlights:**

**What I learned:**

---

## Self-Assessment

Rate your implementation honestly. This self-awareness is part of the portfolio artifact.

| Category | Rating | Notes |
|----------|--------|-------|
| **Works for real users** — Deployed, functional end-to-end | /5 | |
| **Ranking quality** — Comparisons feel fair and fast; the order is trustworthy; re-ranking works | /5 | |
| **The map** — Renders quickly, clusters sensibly, distinguishes been/want, keyboard-reachable | /5 | |
| **Map + list coherence** — The two views feel like one product and stay in sync | /5 | |
| **Design quality** — Typography, spacing, visual hierarchy, polish | /5 | |
| **Responsive design** — Fully functional and well-designed across devices (the mobile map/list problem) | /5 | |
| **Performance** — Fast load, smooth interactions, efficient marker rendering | /5 | |
| **Accessibility** — Keyboard nav (including the map and the comparison flow), screen reader support, contrast | /5 | |
| **Edge case handling** — Empty states, ties, a single ranked place, far-flung pins, missing data | /5 | |
| **Landing page & guest experience** — Compelling front door; guest map is immediately impressive with real content | /5 | |

### Lighthouse Scores

<!-- Run Lighthouse on your deployed site and record the scores -->

| Category | Score |
|----------|-------|
| Performance | |
| Accessibility | |
| Best Practices | |
| SEO | |

### Strengths

<!-- What are you most proud of in this project? -->

### Areas for Improvement

<!-- What would you improve with more time? Be specific. -->

---

## Known Limitations

<!-- What doesn't work perfectly? What's missing? What would you add in a v2? -->

---

## Running Locally

```bash
# Clone the repo
git clone [your-repo-url]
cd restaurant-ranking-app

# Install dependencies
npm install

# Start local Supabase (requires Docker Desktop running)
npx supabase start

# Set up environment variables, using the API URL and publishable key printed above
cp .env.example .env.local

# Run the development server
npm run dev
```

Local Supabase is seeded with a confirmed test account that owns the 32-place London sample; its credentials are in `.env.example`. Regenerate the seed with `npm run seed:generate` after changing `data/sample-places.json`.

Local auth emails (sign-up confirmation, password reset) are caught by Mailpit at http://127.0.0.1:54324. Supabase Studio is at http://127.0.0.1:54323.

### Environment Variables

| Variable | Description |
|----------|------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project API URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key (public; access is enforced by Row Level Security) |
| `NEXT_PUBLIC_SITE_URL` | Optional. Absolute site URL for links in auth emails when a request has no `Origin` header |

---

## Acknowledgments

Built as a [Frontend Mentor Product Challenge](https://www.frontendmentor.io). Sample London data provided in the challenge starter; map tiles © OpenStreetMap contributors.
