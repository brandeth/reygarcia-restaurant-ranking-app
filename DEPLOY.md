# Deploying Tastemap

Tastemap runs on **Vercel** (the Next.js app) and **Supabase** (database, sign-in and photo storage). Guest mode needs neither account set up beyond the deploy itself; signing up needs the Supabase steps.

How sign-in works once deployed:

- **Sign up needs no email.** Email confirmation is off, so a new account lands straight on its map.
- **Forgot password sends a real email**, through a Gmail account used as the sender (free, no domain needed).

Dashboard menus move around now and then: if a name below doesn't match exactly, look for the nearest equivalent.

## One Supabase project, several apps

Supabase's free plan allows two active projects, so Tastemap lives in a shared project (`frontend-projects`) that other apps can use too. Each app keeps its tables and functions in **its own schema** (Tastemap's is `tastemap`), so names never clash. What every app in the project shares:

- **One user list.** An account made on Tastemap can sign in to any other app in the project with the same email and password. Write each app's Row Level Security as "a user sees only their own rows"; never "any signed-in user can read this", or one app's sign-ups can read another's data.
- **Sign-in settings:** Confirm email, minimum password length, the email sender, email templates, the Site URL and rate limits. Keep the templates' wording neutral.
- **Storage:** bucket names and storage policy names are project-wide. Tastemap uses the `place-photos` bucket.
- **Free-plan limits** (database size, file storage, monthly active users) and **pausing**: a free project pauses after about a week without database activity. Any app's use keeps it awake.

---

## 1. Create the Supabase project

1. At [supabase.com/dashboard](https://supabase.com/dashboard), create a new project called `frontend-projects`. Note the **database password** you set (you'll need it once, in step 2).
2. Pick a **region**. Vercel runs functions in Washington, D.C. (`iad1`) by default, so **East US (North Virginia)** keeps the two close.

## 2. Create Tastemap's tables

From this project folder, on your machine:

```powershell
npx supabase login
```

```powershell
npx supabase link --project-ref <project-ref>
```

The project ref is the part of the project URL after `/project/` (also in Project Settings → General). It asks for the database password from step 1.

```powershell
npx supabase db push --remote --dry-run
```

```powershell
npx supabase db push --remote
```

**`--remote` matters:** in the Supabase CLI this project uses (3.5), `db push` targets your *local* database unless you pass `--remote`, which means the linked project. Check that the output starts with `Target: project frontend-projects`. The dry run lists what would be applied (the four migrations, no `seed.sql`) and changes nothing; the second command asks you to confirm. `npx supabase migration list --remote` shows what the project has afterwards.

This applies everything in `supabase/migrations/`: the `tastemap` schema with its tables, Row Level Security (each user sees only their own places), the ranking functions and the private `place-photos` storage bucket.

> **Don't** add `--include-seed`. `supabase/seed.sql` creates a local test account with a known password; it must never reach the hosted project. `db push` leaves it out by default. And never run `db reset --remote`: it would wipe every app's data in the project.

`db push` works because Tastemap is the first app in the project: the CLI keeps one migration history per project. Two rules from here on:

- **Push Tastemap before any other app**, or first check that nothing in the project's `public` schema is called `places`, `comparisons`, `user_preferences`, `set_place_rank`, `unrank_place`, `places_close_rank_gap` or `set_updated_at` (the first migrations create them in `public`, the last one moves them into `tastemap`).
- **Other apps don't use `db push` on this project.** Run their SQL in the dashboard's **SQL Editor** instead, each in its own schema. A second app's `db push` would find Tastemap's migration history, refuse, and suggest `migration repair`, which would rewrite that history.

## 3. Expose the `tastemap` schema

The app reads its tables through Supabase's Data API, which only serves the schemas you list.

In Supabase → **Project Settings → Data API** (or Integrations → Data API) → **Exposed schemas**, add `tastemap` next to `public` and `graphql_public`. Save.

Without this, signing in works but the map fails to load places (an "Invalid schema: tastemap" error, code PGRST106, in Vercel's logs).

## 4. Deploy on Vercel

1. Merge your work into `main` and push it.
2. At [vercel.com/new](https://vercel.com/new), import the GitHub repository. Vercel detects Next.js; keep the defaults.
3. Before deploying, open **Environment Variables** and add:

   | Name | Value | Environments |
   |---|---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API Keys (or Data API): the project URL, `https://<project-ref>.supabase.co` | All |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys: the **publishable** key (`sb_publishable_…`) | All |
   | `NEXT_PUBLIC_SITE_URL` | Your production address, e.g. `https://tastemap.vercel.app` (no trailing slash) | **Production only** |

   Both Supabase values are public by design: the publishable key only allows what Row Level Security allows. **Never** add the secret (`sb_secret_…`) or service-role key here. Other apps in the project use the same URL and publishable key.

   `NEXT_PUBLIC_SITE_URL` is Production only so preview deployments put their own address in reset links instead of sending people to production.

4. Deploy, and note the address Vercel gives you (e.g. `https://tastemap.vercel.app`). If you change it later (a custom domain), update `NEXT_PUBLIC_SITE_URL` and step 5's redirect URL, then redeploy.

## 5. Sign-in settings in Supabase

These apply to every app in the project. In the Supabase dashboard → **Authentication**:

1. **URL Configuration**
   - **Site URL:** any one app's address, e.g. `https://tastemap.vercel.app`. It's only the fallback: Tastemap sends its own return address with each email.
   - **Redirect URLs:** add `https://tastemap.vercel.app/**`. Each app in the project adds its own line.
   - Optional, so reset links also work on preview deployments: `https://*-<your-vercel-team>.vercel.app/**`
2. **Sign In / Providers → Email**
   - **Confirm email:** **off**. New accounts can sign in at once. (If another app in the project needs confirmation on, it's on for Tastemap too, and sign-up then sends a confirmation email through step 6's sender; the app already handles that flow.)
   - **Minimum password length:** **8**. (The app asks for at least 8; Supabase's default is 6.)
   - Save.

## 6. Gmail as the email sender (for password resets)

Supabase's built-in email sender only delivers to members of your Supabase organisation (and 2 emails an hour), so it can't send reset links to your users. A Gmail account can, for every app in the project.

1. **Create a Gmail account for your projects**, e.g. `frontendprojects.mail@gmail.com`. Use a new one rather than your personal address: it becomes the "from" on every email, for every app.
2. **Turn on 2-Step Verification** for it: [myaccount.google.com/security](https://myaccount.google.com/security).
3. **Create an app password:** [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords). Name it "Supabase". Google shows a 16-letter password once: copy it (without the spaces). It goes only into Supabase, never into the code or Vercel.
4. In Supabase → **Authentication → Emails → SMTP Settings**, turn on **custom SMTP** and fill in:

   | Field | Value |
   |---|---|
   | Sender email | the Gmail address (must be the same account) |
   | Sender name | something neutral, e.g. `Frontend Projects`, since every app shares it |
   | Host | `smtp.gmail.com` |
   | Port | `465` |
   | Username | the Gmail address |
   | Password | the 16-letter app password |
   | Minimum interval between emails | keep the default |

   Save.
5. Optional: **Authentication → Emails → Templates → Reset Password**, change the subject to "Reset your password". Keep it free of any one app's name, and keep `{{ .ConfirmationURL }}` in the body: it's the link the app expects.
6. Optional: **Authentication → Rate Limits** caps auth emails per hour (30 by default with custom SMTP), shared by every app. Fine to start; raise it if resets get refused.

Limits to know: Gmail allows a few hundred emails a day, plenty here. The first emails from a new Gmail account may land in spam; marking one "Not spam" helps.

## 7. Check it works

On the production address:

- [ ] `/` loads; **Try as guest** opens `/guest` with 32 London places; ranking and adding work.
- [ ] **Sign up** with a new email → lands on "Your map is waiting".
- [ ] Add a place you've been → it goes to #1; add another → the questions appear.
- [ ] Add a photo to a place (signed in) → it shows in the details.
- [ ] **Sign out**, then **Sign in** again → your places are there.
- [ ] **Forgot your password?** → the email arrives (check spam) → the link opens "Choose a new password" → saving signs you in.
- [ ] Sign up again with the same email → "There's already an account with that email. Sign in instead."
- [ ] In Supabase → Table Editor, pick the `tastemap` schema → your test places are there, and `public` has none of Tastemap's tables.
- [ ] Lighthouse on `/` and `/guest` (mobile and desktop).

Then submit the **`/guest`** URL to Frontend Mentor.

## Later

- **New Tastemap migrations:** add them under `supabase/migrations/` (in the `tastemap` schema), then run `npx supabase db push --remote` again before (or right after) deploying the code that needs it.
- **Adding another app to the project:** give it its own schema, add the schema to step 3's exposed schemas, grant `usage` on it to `anon` and `authenticated`, turn on Row Level Security for every table, apply its SQL in the SQL Editor (see step 2), and add its address to step 5's redirect URLs.
- **Your own domain:** add it in Vercel → Domains, then update `NEXT_PUBLIC_SITE_URL` and the redirect URL from step 5. With a domain you can also move from Gmail to a provider like Resend and turn **Confirm email** back on; the app already handles the confirmation flow (no code changes).
