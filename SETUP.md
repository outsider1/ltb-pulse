# LTB Pulse — Setup Guide

A crowdsourced Ontario LTB hearing wait time tracker.

---

## What's in this folder

```
ltb-pulse/
  src/
    app/
      page.tsx              ← Homepage (stats + submissions table)
      layout.tsx            ← Site title and metadata
      globals.css           ← Styles
      submit/
        page.tsx            ← Submit your timeline form
      api/
        submissions/
          route.ts          ← API: save + fetch submissions
    lib/
      ltb-types.ts          ← App types, regions, application codes
      rate-limit.ts         ← Prevents spam submissions
  supabase/
    migrations/
      001_ltb_schema.sql    ← Run this in Supabase to create the database
  .env.local.example        ← Copy this to .env.local and fill in your keys
  package.json              ← Project dependencies
```

---

## Setup Steps

### 1. Install Node.js
Download from https://nodejs.org — click the "LTS" button and install.

### 2. Install dependencies
Open Terminal in this folder and run:
```
npm install
```

### 3. Set up Supabase
- Go to https://supabase.com and create a free account
- Create a new project
- Go to SQL Editor and paste the contents of `supabase/migrations/001_ltb_schema.sql`
- Click Run

### 4. Add your environment variables
- Copy `.env.local.example` to a new file called `.env.local`
- Fill in the three values from Supabase Dashboard > Project Settings > API

### 5. Run locally
```
npm run dev
```
Then open http://localhost:3000 in your browser.

### 6. Deploy to Vercel
- Push this folder to a GitHub repo
- Go to https://vercel.com, connect your GitHub repo
- Add the same 3 environment variables in Vercel's project settings
- Deploy!
