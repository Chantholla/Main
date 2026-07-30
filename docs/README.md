# Plenty — static beta (no install needed)

A no-build, no-server version of Plenty: plain HTML/CSS/JS, hosted as static files on GitHub
Pages, backed by a free Supabase project for shared data across testers. This is a trimmed-down
version of the full app in [`../plenty-app`](../plenty-app) — see "What's different" below.

## One-time setup

### 1. Create a Supabase project

1. Sign up at [supabase.com](https://supabase.com) (free, no credit card).
2. **New project** → any name/password/region → wait ~1-2 minutes for it to provision.
3. **Project Settings → API** → copy the **Project URL** and **anon public** key.
4. **Authentication → Sign In / Providers → Email** → turn off **Confirm email** (otherwise
   every signup needs an email-confirmation click, which is friction you don't want for quick
   small-scale testing).
5. **SQL Editor → New query** → paste the entire contents of [`supabase-setup.sql`](./supabase-setup.sql)
   → **Run**. This creates the `profiles`, `logs`, and `user_badges` tables with row-level
   security policies (each tester can only ever read/write their own rows) and a trigger that
   creates a profile automatically on signup.

### 2. Fill in `config.js`

Open [`config.js`](./config.js) and fill in the two values from step 1.3:

```js
window.PLENTY_CONFIG = {
  SUPABASE_URL: "https://xxxxxxxx.supabase.co",
  SUPABASE_ANON_KEY: "eyJ...",
};
```

The anon key is safe to publish — it's a public key by design, the SQL policies from step 1.5
are what actually keep testers' data private from each other.

### 3. Publish on GitHub Pages

In the GitHub repo: **Settings → Pages → Build and deployment → Source: Deploy from a branch**,
then pick this branch and the **/docs** folder, and **Save**. GitHub gives you a URL like
`https://<username>.github.io/<repo>/` within a minute or two — that's what you open on your
phone.

## Updating the product database

The 250-product list is a static JSON file, generated from the same CSV the full app uses:

```bash
cd ../plenty-app
npx tsx scripts/export-static-json.ts
```

This overwrites `data/products.json`. Commit and push — GitHub Pages picks it up automatically.

## What's different from the full app

This is a deliberately trimmed slice, built to get testing started without anyone installing
Node.js or running a server:

- **No Groep (group) screen, no multi-user Challenges.** Those need cross-user coordination
  that doesn't fit a plain static-page architecture well. Everyone's data is private to their
  own account (enforced by the SQL policies), visible only to them in the app — though as the
  project owner you can see everything centrally in the Supabase table editor.
- **Badges are individual achievements** (first product, 10/25 unique products, 7-day streak,
  etc. — see `data/badges.json`), not tied to the full 17-challenge system from the main app.
- **Push notifications, voice-logged "yesterday" catch-up nuance, personal meal templates**
  aren't included here — the goal was the core loop (log → see progress → discover new
  products), not full feature parity.
- Voice logging (Web Speech API) *is* included, since it's entirely client-side.

If small-scale testing goes well and you want the full feature set with real Node.js hosting,
`../plenty-app` already has it — see its own README for local setup.
