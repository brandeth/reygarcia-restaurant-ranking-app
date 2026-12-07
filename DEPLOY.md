# Deploying Tastemap

Tastemap runs on **Vercel** (the Next.js app) and **Supabase** (database, sign-in and photo storage). Guest mode needs neither account set up beyond the deploy itself; signing up needs the Supabase steps.

How sign-in works once deployed:

- **Sign up needs no email.** Email confirmation is off, so a new account lands straight on its map.
- **Forgot password sends a real email**, through a Gmail account used as the sender (free, no domain needed).

Dashboard menus move around now and then: if a name below doesn't match exactly, look for the nearest equivalent.

---

## 1. Create the Supabase project

1. At [supabase.com/dashboard](https://supabase.com/dashboard), create a new project. Note the **database password** you set (you'll need it once, in step 2).
2. Pick a **region**. Vercel runs functions in Washington, D.C. (`iad1`) by default, so **East US (North Virginia)** keeps the two close. (Or pick a region near you and set Vercel's function region to match in step 3.)

## 2. Create the tables

From the project folder, on your machine:

```powershell
npx supabase login
```

```powershell
npx supabase link --project-ref <project-ref>
```

The project ref is the part of the project URL after `/project/` (also in Project Settings → General). It asks for the database password from step 1.

```powershell
npx supabase db push
```

This applies everything in `supabase/migrations/`: the tables, Row Level Security (each user sees only their own places), the ranking functions and the private `place-photos` storage bucket.

> **Don't** add `--include-seed`. `supabase/seed.sql` creates a local test account with a known password; it must never reach the hosted project. `db push` leaves it out by default.

## 3. Deploy on Vercel

1. Merge your work into `main` and push it.
2. At [vercel.com/new](https://vercel.com/new), import the GitHub repository. Vercel detects Next.js; keep the defaults.
3. Before deploying, open **Environment Variables** and add:

   | Name | Value | Environments |
   |---|---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API Keys (or Data API): the project URL, `https://<project-ref>.supabase.co` | All |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys: the **publishable** key (`sb_publishable_…`) | All |
   | `NEXT_PUBLIC_SITE_URL` | Your production address, e.g. `https://tastemap.vercel.app` (no trailing slash) | **Production only** |

   Both Supabase values are public by design: the publishable key only allows what Row Level Security allows. **Never** add the secret (`sb_secret_…`) or service-role key here.

   `NEXT_PUBLIC_SITE_URL` is Production only so preview deployments put their own address in reset links instead of sending people to production.

4. Deploy, and note the address Vercel gives you (e.g. `https://tastemap.vercel.app`). If you change it later (a custom domain), update `NEXT_PUBLIC_SITE_URL` and step 4's URLs, then redeploy.

## 4. Sign-in settings in Supabase

In the Supabase dashboard → **Authentication**:

1. **URL Configuration**
   - **Site URL:** your production address, e.g. `https://tastemap.vercel.app`
   - **Redirect URLs:** add `https://tastemap.vercel.app/**`
   - Optional, so reset links also work on preview deployments: `https://*-<your-vercel-team>.vercel.app/**`
2. **Sign In / Providers → Email**
   - **Confirm email:** **off**. New accounts can sign in at once.
   - **Minimum password length:** **8**. (The app asks for at least 8; Supabase's default is 6.)
   - Save.

## 5. Gmail as the email sender (for password resets)

Supabase's built-in email sender only delivers to members of your Supabase organisation (and 2 emails an hour), so it can't send reset links to your users. A Gmail account can.

1. **Create a Gmail account for the app**, e.g. `tastemap.app@gmail.com`. (Use a new one rather than your personal address: it becomes the "from" on every email.)
2. **Turn on 2-Step Verification** for it: [myaccount.google.com/security](https://myaccount.google.com/security).
3. **Create an app password:** [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords). Name it "Supabase". Google shows a 16-letter password once: copy it (without the spaces). It goes only into Supabase, never into the code or Vercel.
4. In Supabase → **Authentication → Emails → SMTP Settings**, turn on **custom SMTP** and fill in:

   | Field | Value |
   |---|---|
   | Sender email | the Gmail address, e.g. `tastemap.app@gmail.com` (must be the same account) |
   | Sender name | `Tastemap` |
   | Host | `smtp.gmail.com` |
   | Port | `465` |
   | Username | the Gmail address |
   | Password | the 16-letter app password |
   | Minimum interval between emails | keep the default |

   Save.
5. Optional: **Authentication → Emails → Templates → Reset Password**, change the subject to "Reset your Tastemap password". Keep `{{ .ConfirmationURL }}` in the body: it's the link the app expects.
6. Optional: **Authentication → Rate Limits** caps auth emails per hour (30 by default with custom SMTP). Fine to start; raise it if resets get refused.

Limits to know: Gmail allows a few hundred emails a day, plenty here. The first emails from a new Gmail account may land in spam; marking one "Not spam" helps.

## 6. Check it works

On the production address:

- [ ] `/` loads; **Try as guest** opens `/guest` with 32 London places; ranking and adding work.
- [ ] **Sign up** with a new email → lands on "Your map is waiting".
- [ ] Add a place you've been → it goes to #1; add another → the questions appear.
- [ ] Add a photo to a place (signed in) → it shows in the details.
- [ ] **Sign out**, then **Sign in** again → your places are there.
- [ ] **Forgot your password?** → the email arrives (check spam) → the link opens "Choose a new password" → saving signs you in.
- [ ] Sign up again with the same email → "There's already an account with that email. Sign in instead."
- [ ] Lighthouse on `/` and `/guest` (mobile and desktop).

Then submit the **`/guest`** URL to Frontend Mentor.

## Later

- **Your own domain:** add it in Vercel → Domains, then update `NEXT_PUBLIC_SITE_URL` and the Supabase URLs from step 4. With a domain you can also move from Gmail to a provider like Resend and turn **Confirm email** back on; the app already handles the confirmation flow (no code changes).
- **New migrations:** after adding one under `supabase/migrations/`, run `npx supabase db push` again before (or right after) deploying the code that needs it.
