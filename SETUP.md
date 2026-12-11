# Jeremiah AI: setup

About 20 minutes, all free. You need: a laptop, your phone, the Firestick.

## 1. Database (Supabase, 5 min)
1. Go to supabase.com, sign up, create a new project (region: West EU). Save the database password somewhere.
2. Left menu > **SQL Editor** > New query. Paste everything in `supabase/schema.sql` and press **Run**.
3. Left menu > **Project Settings > API**. Copy the **Project URL** and the **anon public** key.
4. Open `config.js` and paste them in place of `YOUR-PROJECT...` and `YOUR-ANON-KEY`.

## 2. Make your secret key
Invent a random code of at least 16 characters, letters, numbers and dashes only. Example: `vish-hq-8k2m9q4x7p`.
This is what keeps your data private. Anyone with it can see your dashboard, so don't post it.

## 3. Host it (GitHub Pages, 5 min)
1. Make a GitHub account, then create a new **public** repo called `hq`.
2. "Upload files": drag in `index.html` and `config.js`. Commit.
3. Repo > **Settings > Pages** > Source: *Deploy from branch*, branch `main`, folder `/root`. Save.
4. After a minute your site is at `https://YOURNAME.github.io/hq/`.

Your links:
- **Phone:** `https://YOURNAME.github.io/hq/#k=YOUR-SECRET` (open it once, then Share > *Add to Home Screen*. It remembers the key.)
- **TV:** `https://YOURNAME.github.io/hq/#tv&k=YOUR-SECRET`

## 4. Firestick (5 min)
1. Fire TV home > Find > search **Downloader** > install.
2. Settings > My Fire TV > Developer options > **Install unknown apps** > turn on for Downloader.
   (No Developer options? Settings > My Fire TV > About > click the device name 7 times.)
3. In Downloader, install **Fully Kiosk Browser** (code from fully-kiosk.com) or just use the Silk Browser.
4. Set Fully's Start URL to your TV link. Turn on: *Keep screen on*, *Launch on boot*, *Hide navigation bar*.
5. Remote: left/right switches pages, up/down picks a todo, OK ticks it off.

## 5. Apple Calendar (optional, 5 min)
1. iPhone Calendar app > Calendars > (i) next to your calendar > turn on **Public Calendar** > Share Link > copy.
   Heads-up: "public" means anyone who has that exact link can read it. The link is long and random, but it's not truly private.
2. Paste it in the phone app under **Setup > Apple Calendar link**, then Save.
3. Supabase > **Edge Functions** > Deploy a new function > *Via editor*. Name it `ics`, paste in `supabase/functions/ics/index.ts`, then Deploy.
4. In the function's settings, turn **off** "Verify JWT" (the TV sends its own key).

## Quick add cheat sheet (phone)
| Type | Becomes |
|---|---|
| `12.50 lunch` | Expense, auto-sorted to Food |
| `30 going out drinks` | Expense in Going out |
| `420 income horeca` | Income |
| `gym tomorrow 18:00` | Event |
| `call mom fri` | Todo due Friday |
| `todo 3 hoodies to print` | Todo (`todo` forces it when it starts with a number) |

The "smart" bits are rules, not AI: pace warnings, categories at 80% or more, safe-to-spend per day after upcoming bills, and bills due within 3 days.

## 6. Spotify "Now playing" (optional, 3 min)
1. Go to developer.spotify.com/dashboard, log in, **Create app**.
2. Redirect URI: your phone link without the `#...` part, e.g. `https://YOURNAME.github.io/hq/` (exact match, trailing slash included). Tick *Web API*. Save.
3. Copy the **Client ID**.
4. Phone app > Setup > paste the Client ID > **Connect Spotify** > approve. The TV picks it up within 10 seconds.

## First run on the TV
The first time Jeremiah opens it walks you through name, city and budget with the remote. To redo it, go to Settings > Run setup again.
If the Firestick feels laggy, it's the frosted-glass blur. Tell Claude and it'll add a "lite mode".
