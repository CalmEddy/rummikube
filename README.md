# Tile & Tally

A responsive Rummikube scorekeeper for 2–6 players. Create reusable player profiles, track multiple sessions, calculate and edit round scores, and finish sessions to update lifetime statistics. Completed sessions can be reopened or edited. Tied leaders share a win.

## Develop

Requires Node.js 20.19+ or 22.12+ (tested with Node 24).

```sh
npm ci --cache /tmp/rummikube-npm-cache
npm run dev
```

The development server listens on all interfaces, port 5173 by default. On a shared network, open the host machine's network address from your phone. To use it publicly, deploy `dist/` to an HTTPS static host after running `npm run build`.

```sh
npm test
npm run build
npm run preview
```

Tests cover score totals, editing, completed-session aggregation, active-session exclusion, and ties. The app has also been exercised in Chromium at mobile and desktop widths.

## Scoring and storage

Select the player who went out, then enter each opponent’s remaining numbered tile total and joker count separately. Numbered tiles use face value; each remaining joker is 30 points. Opponents receive the negative value of their racks, and the player who went out receives the combined positive total. For example, racks of 12 and 8 plus one joker produce −12, −38, and +50 for the winner.

When the pool is empty and no one can play, choose the blocked-game option. The lowest rack wins: subtract that rack value from every other rack; opponents lose those differences and the winner receives their sum. For racks of 5, 12, and 20 the scores are +22, −7, and −15. Tied lowest blocked racks require manual house-rule scoring rather than selecting a winner arbitrarily.

Calculated rounds sum to zero. Editing rack values recalculates all round scores and session statistics. Existing signed-score rounds remain unchanged and open in manual mode; manual scoring also supports house rules. Only completed sessions affect lifetime wins, totals, averages, and best-game statistics.

Rules reference: [official Rummikub rules](https://rummikub.com/rules/). The official site was inaccessible from the development environment during this change; the implementation follows the standard scoring rules described above.

In device-only mode, data stays in localStorage in the current browser and origin and does not sync. Export and import JSON backups to transfer data; importing replaces the selected device or shared scorebook after confirmation. Clearing browser storage deletes device-only scores. Shared mode uses Supabase sign-in and storage as described below. Google Fonts are optional; system fonts serve as fallbacks.

## Deploy to GitHub Pages

The app is configured for **https://calmeddy.github.io/rummikube/**.

1. In the GitHub repository, open **Settings → Pages** and set **Source** to **GitHub Actions** (requires repository admin access).
2. Commit and push the application files, `vite.config.js`, and `.github/workflows/deploy-pages.yml` to `main`.
3. In **Actions**, watch **Deploy to GitHub Pages**. After it succeeds, open the URL above on any device. You can also run the workflow manually from the Actions tab.

Each push to `main` installs locked dependencies, runs tests, builds the app, and deploys `dist/` using GitHub's Pages artifact deployment. No deployment token or additional package is needed. GitHub Pages must be available for your repository visibility and plan.

Vite's base path is `/rummikube/`, so local development and preview also use that path. If you rename the repository or use a custom domain, update `base` in `vite.config.js` accordingly.

Scores remain local to each browser. Export a backup from the old address before switching to the Pages address, then import it there.

## Shared storage with Supabase

The app supports **private shared scorebooks**. Scorebooks contain sessions and participant history; the shared directory and lifetime statistics span accessible scorebooks (see below). Sign in with the same email on multiple devices, or let other signed-in accounts join using a private invite code. Members can read and edit the entire scorebook. Device-only mode remains available; signing out restores the device's original data, not another account's shared data.

### One-time project setup

The browser app is configured for the project in `src/supabase-config.js` using its public publishable key. GitHub Actions variables are optional overrides. Connecting a repository in Supabase does not automatically apply the database schema.

1. In your Supabase project's **SQL Editor**, run the contents of `supabase/migrations/202611170001_shared_scorebooks.sql` once. If using the Supabase CLI instead, link your existing project and run `supabase db push`. The migration creates tables, row-level security policies, and authenticated create/join functions. Do not disable row-level security.
2. In Supabase **Authentication → Providers**, enable **Email** and allow new sign-ups if your group needs them. Keep the default Magic Link email template; no template editing is needed. Supabase supports email-link sign-in without a password. Configure production SMTP if needed for delivery limits or recipient restrictions. In **Authentication → URL Configuration → Redirect URLs**, add exactly `https://calmeddy.github.io/rummikube/`. The app sends this URL with each link request. Keep the existing Site URL if another app uses this project. Without an allowed redirect URL, Supabase can fall back to that other app. For local development, also allow the exact localhost URL you use (for example `http://localhost:5173/rummikube/`).
3. Find the **Project URL** and **publishable key** in the project's connection/API settings. Only the public/publishable (or legacy anon) key belongs in this browser app. **Never supply a secret/service-role key or database password.**
4. Optional: to override the configured project, in GitHub **Settings → Secrets and variables → Actions → Variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. The workflow also accepts repository secrets with those names and the legacy `VITE_SUPABASE_ANON_KEY` secret. These are build-time values: rerun the Pages deployment after changing them.
5. For local development, copy `.env.example` to `.env.local`, enter those public values, and restart `npm run dev`. Only the public project defaults are committed; local override files are ignored.

### Use and migrate

- Select **Sign in / sync**, enter your email, and open the newest emailed sign-in link. It returns to the app and signs you in automatically.
- Create a scorebook under **Scorebooks & sharing**. Creating one starts empty and preserves your device's original data.
- To migrate, open **Scorebooks & sharing → Import this device's saved data**. This replaces the selected shared scorebook after confirmation; export a backup first if it already contains scores. JSON backup import also targets the currently selected scorebook.
- On another device, sign in with the same account and open that scorebook. For a different account, send the invite code privately and choose **Join scorebook**. Anyone signed in with the code can join, view scores, and edit; treat it as an invitation credential.
- Idle pages refresh every 30 seconds; **Refresh** fetches immediately. Open dialogs and unsaved edits are not automatically replaced. Concurrent saves use an optimistic revision check. A failed/conflicting save stays visible with an explicit unsaved warning; retry or export it before refreshing. The app never silently overwrites a newer remote revision.
- Shared mode needs a network connection; offline edits are not queued. Local mode and exports are available separately. This document-based design suits a small game group, not very large archives or high-volume concurrent editing.

### Validation status

Unit tests cover shared reads, revision conflicts, and network failures in addition to scoring. Browser checks can use a mock Supabase endpoint. Applying the SQL migration, verifying email-link delivery and redirect allowlisting, RLS isolation between real accounts, and cross-device persistence on your actual project require its configuration; they must be checked after project setup.

### Staying signed in

Supabase sessions are saved in this browser's localStorage and refresh automatically. Returning users are restored without another email request; the last scorebook (or the only available scorebook) opens automatically. Use the same browser and app address on each visit. The app never sends sign-in emails automatically.

Signing out removes this browser's session only, keeping other devices signed in. A new browser/device, cleared storage, private browsing, or a session revoked/expired by Supabase can require a new email link. Browser persistence cannot override the project's configured authentication lifetime. On shared devices, use **Sign out** when finished.

## Turn timer

A fixed turn timer stays available as you navigate the app. It defaults to 60 seconds; set **Seconds** to any whole number from 5 to 600. This duration is remembered on the current browser. **Start/Pause** controls the countdown, and **Next turn** resets to the selected duration and starts immediately. At zero, the timer displays **Time’s up!** and changes color. Countdown timing uses an absolute deadline so background timer throttling does not accumulate drift. It continues while entering scores, but a page reload starts a fresh paused timer. Timers are local to each device and do not change or sync game scores.

Use **Alarm on/off** in the timer to enable three short beeps at expiry. Sound defaults off and the preference is remembered on this device. Muting stops any playing alarm. Audio is enabled through a timer-button interaction to respect browser autoplay rules; device mute settings and background browser suspension can prevent sound.

### Players and turn order during a game

Open a game to select its **Current player** in the turn timer. **Next turn** advances through the saved playing order, wraps to the first player, and starts a fresh countdown. The current selection is remembered per game on this browser. A new round defaults **Who went out?** to that player; confirm or change the selection before saving. Turn order remains independent of scorecard columns ranked by total score.

Use **Players & turn order** on the scorecard to add an existing/new player, rename profiles, or rearrange the order with arrows. Keep 2–6 players checked as playing. Unchecking a player removes them from future turns and rounds, while retaining their previous scores and marking their table column as left. Recheck them to rejoin. New players have zero points in prior rounds. Historical rounds retain their original participants when edited. Shared scorebooks save these roster and order changes for all members; the timer countdown and currently selected player remain local to each device.

When a suspended mobile tab returns, session recovery runs on visibility, focus, page restoration, and network reconnection. Expired access tokens use the saved refresh session; temporary failures retry with backoff up to 30 seconds between attempts, without sending email or signing the user out. Recovery waits for open editors and ongoing saves, and keeps unsaved score changes. Revoked sessions, configured Supabase session limits, and cleared browser storage still require authentication.

## Shared player directory and streamlined views

Players are available across every scorebook the signed-in user can access. The app loads those accessible documents, combines player profiles by stable ID, and derives lifetime statistics from completed games across them. It does not expose scorebooks belonging to other users. Existing same-name profiles with different IDs remain separate; names are never used to merge score histories automatically. Identical game IDs imported into multiple books count once.

**Apply `supabase/migrations/202612020001_player_directory.sql` once in the SQL Editor.** It adds a security-invoker function for atomic multi-scorebook profile edits under the existing row-level security policies. Without this function, cross-scorebook rename/delete attempts report an error without partial changes. No tables or histories are dropped. The function uses revision checks for every affected scorebook.

The Players tab supports table and card views. Table column headers toggle ascending/descending sorting, including name, games, games won, rounds won, win rate, points, average and best game. Rounds won counts calculated round winners; legacy manual rounds count a shared positive highest score. Only completed games contribute to lifetime statistics. The overview standings show the top three active profiles by lifetime points.

Deleting a player archives their profile across accessible scorebooks: they disappear from player lists, standings, and new-game selection while historical sessions and scores remain intact. Existing games retain their participant identities. Renaming changes the shared profile, preserving its ID. Scorebooks inaccessible to the current account are never modified or included in its totals.

The turn timer displays a shrinking progress bar above the player selector, changing from green to red. Its control glows green while running and pulses red while paused/ready; reduced-motion preferences disable the pulsing animation.

Validation: unit and mobile browser tests cover aggregated statistics, profile propagation, history preservation, sorting, views and timer indicators with a mock Supabase backend. The migration must still be applied and verified against the live project.

## QR sharing

Open a game in a shared scorebook and tap **Share QR**. Display the code on your phone; other players scan it with their phone's camera and open the link. **Scorebooks & sharing → Share QR code** also shares the whole scorebook. A copyable invitation link is provided as a fallback. QR images are generated locally; invite credentials are not sent to an external QR service.

Guests confirm joining and sign in if needed. The pending invitation is retained on the same browser for up to 24 hours so email-link authentication can return to the intended game. If the email opens in a different browser, open the invitation there again after signing in. Joining uses the existing `join_scorebook` function and RLS membership; no additional migration is required. If the linked game was removed, the guest lands on the scorebook's game list.

The QR code grants membership to the **entire scorebook**, including permission to edit its sessions. Show it only to people you want to invite. It does not grant access to unrelated private scorebooks, bypass sign-in, or automatically add a player to a game's roster. Device-only games must be imported into a shared scorebook before sharing. Open pages refresh changes periodically as before; the turn timer remains device-local.

## SMS sign-in with Twilio Verify

Configure **Supabase → Authentication → Phone → Twilio Verify** with your Twilio Account SID, Auth Token and Verify Service SID. Keep Twilio credentials in Supabase only; the browser uses the existing public Supabase client and never calls Twilio directly. Confirm SMS country permissions, trial-recipient restrictions, production billing and authentication rate limits in the provider settings.

**Existing users:** sign in to your existing account by email first. Open **Scorebooks & sharing → Link phone for SMS sign-in**, enter your number with country code (for example `+13175551234`), and verify the texted code. This uses authenticated phone change verification, preserving the account ID and scorebook memberships. Once linked, future sign-ins can use **Sign in by text message**. A linked phone can be changed through the same account screen. If a number already belongs to another account, do not create further accounts; contact the project administrator to resolve ownership safely.

**New users:** choose **Sign in by text message**, enter a number with country code and check **Create a new account (new players only)**. Existing-account SMS login does not create accounts by default, avoiding accidental duplication of email accounts. Enter the six-digit text code to complete sign-in. QR invitations continue after authentication. Resending is limited in the UI to once per minute; Supabase and Twilio server limits remain authoritative.

No new database migration is needed. Tests exercise Supabase requests through mocks, including account-preserving phone linking; real SMS delivery and provider configuration must be verified with your own phone. The app does not automatically send test messages or incur SMS charges during development.

## Free edition

Run `npm run dev:free` for local development. Run `npm run build:free` to produce the static app in `free/dist/` and a self-contained copy in `free/dist/Tile-and-Tally.html`. The Pages workflow runs `npm run build` to publish [Premium](https://calmeddy.github.io/rummikube/) and [Free](https://calmeddy.github.io/rummikube/free/) together. Use `npm run build:premium` for Premium alone.

Open **Scorebooks** to create or switch books, export the current book as JSON, or copy its backup text. Choose a JSON file or paste the backup and tap **Review backup**. Check the counts, edit the proposed name and tap **Import & open**. Each import creates a new book. Player statistics are specific to the open book.

This edition stores its library under `tile-tally-free-v1` in browser storage. On first use it can read an existing device-only backup on the same origin. It leaves the original data intact. Export each book before clearing storage, moving the HTML file or changing browsers. Local file storage varies across browsers, so use a stable HTTPS address for regular play.

For the optional browser smoke test, serve the build with `python -m http.server 8421 --bind 127.0.0.1 --directory free/dist`. With Python Playwright installed, run `python free/check.py` in another terminal. Set CHROMIUM to a local Chromium executable if needed.

In Free, **Scorebooks → Send scorebook** opens the device share menu for a JSON attachment when supported. Otherwise attach the downloaded backup manually. Canceling the share sheet does not download anything. Identical players and sessions trigger a warning before importing another independent copy.

### Share a single game in Free

Open a session and select **Share game**. Scan the QR with a phone camera and open the link, or use **Download game (JSON)**. To import a file, open **Scorebooks → Import game or scorebook**. Review the game, select the destination and tap **Import game**. A game ID can appear once per book. Player IDs retain local names, and new IDs create separate profiles even for matching names.

The QR contains a compressed snapshot in the URL fragment, readable by anyone with the code. The receiving phone needs access to the published Free app. Links over 1,500 characters or games over 256 KiB before compression use file transfer. No live updates are exchanged.

## Standings in both editions

Overview and Statistics default to Rating. Total points divided by (completed games + 5) pulls small samples toward zero. Equal ratings favor more games, then alphabetical order. Unplayed profiles have no rating. Sorting by Average still compares unadjusted points per game.

## Google Forms feedback

Run the contents of scripts/create-feedback.gs once in a new Google Apps Script project. Check that the published form allows anyone with the link to respond and that response summaries are private. Use the prefilled responder URL from the execution log as publicForm in src/feedback.js. Only use a public responder URL. For local testing set VITE_FEEDBACK_URL in the build environment. The footer displays the package version in both editions and hides the feedback button until configured. Opening the feedback dialog loads Google Forms and prefills the editable edition and version field.
