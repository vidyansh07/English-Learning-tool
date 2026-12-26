# Set up Kooka

You can do this in about 20 minutes. Each part is optional except part 1.

| Part | What you get | Cost |
|---|---|---|
| 1. Vercel | The app on your phone and laptop | Free to start |
| 2. Groq | The AI coach, live client role-play, better voice-to-text | Free key with daily limits |
| 3. Supabase | The same progress on phone and laptop | Free to start |

## 1. Put it online with Vercel

1. Go to [vercel.com](https://vercel.com) and sign in with GitHub.
2. Choose **Add New → Project** and pick this repository.
3. Keep every setting as it is. Press **Deploy**.
4. Open the address you get on your phone.
   - **Android (Chrome):** menu ⋮ → **Add to Home screen** → **Install**.
   - **iPhone (Safari):** Share button → **Add to Home Screen**.

The app works now. All games, lessons and scores are free and stay on that device.

## 2. Turn on the AI coach (Groq)

1. Go to [console.groq.com/keys](https://console.groq.com/keys), sign in and create a key. Copy it.
2. In Vercel open your project → **Settings → Environment Variables**. Add:

   | Name | Value |
   |---|---|
   | `GROQ_API_KEY` | the key you copied |
   | `APP_PASSCODE` | four random words you invent, for example like `river-ladder-mango-seven` (do not use this one) |

3. Open **Deployments**, press ⋮ on the newest one, choose **Redeploy**.
4. In the app open **Settings → AI coach** and type your passcode. Do this once on each device.

**Why a passcode?** Your website is public. Without a lock, strangers could use up your free AI limit. The AI stays switched off until you set one.

**What is sent to Groq:** the sentences you ask it to check, your role-play messages, the business facts you filled in when a task needs them, and your recording when your browser cannot turn speech into text by itself. Your key never leaves the server.

If Groq retires a model, set `GROQ_MODEL` to a new name from [their model list](https://console.groq.com/docs/models). To add a second AI service as a backup, see the `AI_…` lines in `.env.example`.

## 3. Sync phone and laptop (Supabase)

**First connect a database. Choose A or B.**

**A. Inside Vercel (easiest).** Add **Supabase** in your Vercel project, on the import page or later under **Storage**. Vercel sets the keys for you. Then redeploy once, because the app reads the keys while it is being built.

**B. By hand.** Create a project at [supabase.com](https://supabase.com) in the **Sydney** region. Press **Connect** and copy the **project URL** and the **publishable key** (it starts with `sb_publishable_`). In Vercel add both, then redeploy. **Never use a secret key or the `service_role` key here.**

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | the project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | the publishable key |

**Then do these steps once.**

1. In Supabase open **SQL Editor → New query**. Paste everything from `supabase/schema.sql` in this repository. Press **Run**.
2. Open **Authentication → Users → Add user → Create new user**. Enter your email and a strong password, and keep **Auto Confirm User** switched on.
3. In **Authentication → Sign In / Providers** turn **off** new sign-ups. Now nobody else can make an account in your project.
4. In the app open **Settings → Sync** and sign in with that email and password. Do the same on your other device.

Your progress is joined from both devices, so nothing is lost if you practise offline on both. Only you can read your row: the database checks who is signed in.

You can use `ALLOWED_EMAILS=you@example.com` instead of a passcode, so signing in unlocks AI too.

**If you prefer a sign-in link by email:** Supabase's own email service sends only a few emails an hour, and only to people in your Supabase project. The link must be opened in the same browser that asked for it, so it does not work inside an app installed on an iPhone home screen. A password avoids all of this.

## Run it on your own computer

You need [Node.js](https://nodejs.org) 22.18 or newer.

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:3000. For AI and sync, copy `.env.example` to `.env.local` and fill it in.

## If something does not work

- **The microphone does nothing.** Voice typing needs Chrome, Edge or Safari, the internet, and permission for this site. In other browsers connect Groq, or type.
- **The voice is not Australian.** Your device needs an Australian English voice. Settings → Voice explains how to add one.
- **"AI is locked".** `APP_PASSCODE` is not set in Vercel, or you did not redeploy after adding it.
- **"The database table is missing".** Run step 1 of part 3.
- **Games do not work offline.** Open the app once with a good connection and wait about 20 seconds. It saves itself in the background.
