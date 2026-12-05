# Algorithm Arena

A live classroom tournament for **CIS 2101 Trees & Graphs**. Teams join from their phones with a game code, answer on a shared team pad, and get scored automatically; the projector shows a live leaderboard. The teacher runs everything from a control screen and encodes CodeChum (R4) and Bug Hunt (R5) points by hand.

- **Next.js 16** (App Router, TypeScript, Tailwind CSS 4) on **Vercel**
- **Supabase Postgres** for data, **Supabase Realtime** for instant screen updates (falls back to polling)
- No student accounts: a game code plus first name

## What each person sees

| Page | Who | What |
|---|---|---|
| `/` | Everyone | Enter the game code |
| `/practice` | Everyone, no sign-in | Solo practice on every active question (except R4) by topic, with each question's own timer, answer checking and a Show answer button. Also 153 timed knowledge questions (multiple choice, fill in the blank, short answer) from the final's study guide and the class graph quiz, with extra BST and Huffman drills, in `lib/concepts.ts`; these live in code, not the question bank. Nothing is recorded |
| `/join` | Students | Practice games: type a name. Official games: sign in with the school Google account. Then pick or create a team |
| `/play` | Students | Team answer pad: the question, timer, answer boxes, wager buttons (R3), power-up cards, and the result after reveal |
| `/team` | Students | Team dashboard: score, rank, points by round, members, score history |
| `/board/CODE` | Projector | Live leaderboard, current question, timer, join QR code, confetti on lead changes |
| `/admin` | Teachers | Sign in with Google; your own classes and games (the admin sees everyone's) |
| `/admin/users` | Admin | Approve accounts from other domains, change roles, switch accounts on or off |
| `/admin/session/ID` | Teacher | Game control, R4/R5 encoding, teams, power-ups and manual points |
| `/admin/reports/CLASS_ID` | Teacher | Percent correct per question and final standings, with CSV export |
| `/admin/items` | Teachers | The shared question bank. Only the admin can edit it |

## Accounts and roles

Teachers and students sign in with Google. The first sign-in sets the role from the email:

| Email | Role |
|---|---|
| `gran.sabandal@usc.edu.ph` (or the list in `ADMIN_EMAILS`) | **Admin**: everything, including every teacher's classes and the Accounts page |
| Letters at usc.edu.ph, e.g. `juan.delacruz@usc.edu.ph` | **Faculty**, approved automatically: their own classes, games and reports |
| Digits at usc.edu.ph, e.g. `14400055@usc.edu.ph` | **Student**, approved automatically: can join official games |
| Any other domain | **Waiting**: the admin approves them as faculty or student on the Accounts page, or denies them |

Games are **🧪 Practice** (anyone with the code joins with a typed name; the board says scores don't count) or **🔒 Official** (players sign in; reports and the CSV list each player's account). A student who joins an official game again from another phone keeps their team, and the old phone is signed out of the game. Teacher accounts can't join official games as players.

Classes made with the old shared password belong to the admin after the admin's first Google sign-in. The shared password still works as a backup (it acts as the admin) while `ADMIN_PASSWORD` is set; remove the variable to turn it off.

## Deploy to Vercel (about 15 minutes)

1. **Put the code on GitHub.** Create an empty repository (for example `algorithm-arena`), then from this folder:
   ```bash
   git remote add origin https://github.com/YOUR-USERNAME/algorithm-arena.git
   git push -u origin main
   ```
2. **Import into Vercel.** On vercel.com choose **Add New → Project**, pick the repository, and click **Deploy**. The first deploy builds fine, but the site shows a database error until step 3 is done.
3. **Add the database.** In the Vercel project open **Storage**, click **Create Database**, choose **Supabase**, and connect it to this project (all environments). Vercel adds the database URL and Supabase keys to the project automatically.
4. **Add your own secrets** in **Settings → Environment Variables**:
   - `SESSION_SECRET`: any long random text (32+ characters)
   - `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`: see "Google sign-in" below
   - `ADMIN_PASSWORD` (optional): a shared backup login that acts as the admin
   - `ADMIN_EMAILS` (optional): comma-separated admin emails, replacing the built-in `gran.sabandal@usc.edu.ph`
5. **Redeploy** (Deployments → ⋯ → Redeploy) so the new variables take effect.
6. **Open `https://your-app.vercel.app/admin`**, log in, and add your 3 classes. The tables and the question bank are created automatically on first use; you don't need to run any SQL.

### Google sign-in

1. In [Google Cloud Console](https://console.cloud.google.com/) create (or pick) a project.
2. **APIs & Services → OAuth consent screen**: user type **External**, app name "Algorithm Arena", your email as support and developer contact. Scopes: only `openid`, `email`, `profile`. Publish the app (In production); these basic scopes need no Google review.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**, type **Web application**:
   - Authorized JavaScript origins: `https://your-app.vercel.app` (and `http://localhost:3000` for local testing)
   - Authorized redirect URIs: `https://your-app.vercel.app/api/auth/google/callback` (and `http://localhost:3000/api/auth/google/callback`)
4. Copy the client ID and secret into Vercel as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, then redeploy.

If the site is served from another address (a custom domain), set `APP_URL` to it and add that address's callback URL in Google too.

### If the Supabase variables have different names

The app reads these variables. If your integration named them differently, copy the values from the Supabase dashboard into these names:

| Variable | Where to find it in Supabase |
|---|---|
| `POSTGRES_URL` (or `DATABASE_URL`) | Project Settings → Database → Connection string → **Transaction pooler** (port 6543) |
| `NEXT_PUBLIC_SUPABASE_URL` | Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) | Project Settings → API → anon / publishable key |

The two `NEXT_PUBLIC_` values only enable instant updates. Without them the screens refresh every 2.5 seconds, which still works fine in class.

### Keeping the free database awake

Supabase pauses free projects after about a week with little activity. `vercel.json` schedules a daily call to `/api/keep-alive` to prevent that. If it does pause (for example over a long break), open the Supabase dashboard and click **Resume project**.

## Running a game

1. **Admin → Start a new game:** choose the class, whether you make the teams or students do, and (under **Choose questions**) which questions are in this game. The game gets a 6-letter code. You can change the questions later in the game's **Questions** tab; only chosen questions appear on the control screen and count toward team totals.
   - **Question sets:** instead of ticking questions one by one, use **Load a question set**. There are 11 tournament sets (6 R1 + 4 R2 + 5 R3, plus all R4 and R5) and 2 practice sets (4 easy warm-ups each). Practice questions never appear in a tournament set. Sets are defined in `lib/sets.ts`.
   - **Practice first:** load a practice set (this ticks **Practice round**, so phones and the projector say scores will be reset). When the warm-up is done, press **↺ Reset scores**: every answer, point and adjustment is deleted and each team gets its power-up card back, while teams and players stay. Then load a tournament set in the **Questions** tab and save.
2. **Open the projector board** from the control screen. Students scan the QR code or go to the site and type the code.
3. **For each item** in the control screen: pick it on the left → (R3: **Start wagers**) or **Start in 10 s** → **Reveal & score** → **Next**. Answering opens by itself when the countdown ends.
4. Use **✓ / ✗** beside any answer to accept a valid alternative or reject one; scores are recalculated instantly.
5. **Encode R4 / R5:** tick CodeChum problems as teams pass them, tap ⭐ for the first solver, and tap the team that wins each bug.
6. **Power-ups & points:** approve Double Down / Steal requests and add or remove points with a reason (for example a Steal). Every other card runs by itself.
7. **End game** shows the champion on the board. Download the CSV from the control screen or the class report.

### Scoring rules (editable per item in the question bank)

| Round | Rule |
|---|---|
| R1 Trace Race | First correct +3, other correct +1, wrong −1 |
| R2 Human Tree | First correct +4, other correct +2 (teams type the preorder or heap array of what they built) |
| R3 Map Heist | Correct + wager, wrong − wager; no wager locked counts as 1 |
| R4 Code Sprint | Bronze 5, Silver 10, Gold 15, Platinum 20, +3 first solver |
| R5 Bug Hunt | +5 to the team you tap |

### Power-up cards (each team can play every card once per game)

| Card | Effect | Teacher OK? |
|---|---|---|
| 🛟 Lifeline | The system checks the team's current draft and gives a hint (e.g. "first 3 items are right; the 4th is where it goes wrong", "too high", "C-E is not one of the roads") without revealing missing answer pieces | No |
| 🔁 Second Chance | Erases the team's submitted answer while answering is open so they can resubmit (new time) | No |
| ⚡ Fast Pass | A correct answer on the R1/R2 question on screen earns first-place points | No |
| 2× Double Down | Doubles the team's result on the R1/R2 question on screen, win or lose (from the moment you approve) | Yes |
| 🛡️ Shield | Cancels any net loss on the question on screen (wrong answer or lost wager) | No |
| 🎰 High Roller | Raises the wager cap from 5 to 10 on the Map Heist question on screen (play it before locking the wager) | No |
| 🦝 Steal | The team tries an item another team got wrong; you award points with an adjustment | Yes |

Each card works once per game, so a team can play up to all seven, even several on the same question (for example Double Down with a Shield). A spent card stays greyed out on the phones.

Scoring cards take effect on the question on screen the moment they are played. If no suitable question is up (nothing selected, the answer already revealed, or a Map Heist for Fast Pass / Double Down), the card waits and activates as soon as you select the next question it fits. A card on a question you skip without revealing moves on to the next one.

The projector shows a big announcement whenever a team plays a card, and a card icon next to each team that has one active. The Control tab shows the same in its **Card** column and the **Power-up activity** list.

The question text and figure stay hidden on the projector and phones until answering opens, including during Map Heist wagers and the get-ready countdown. The Control tab's **#** column ranks teams by when they submitted (with seconds since opening).

**Timing.** **Start in N s** runs a get-ready countdown (default 10 s, 0 opens right away): the question stays hidden, phones show the countdown and the cards that work on this question, and answering opens by itself with the full answer time. On Map Heist items, **Start wagers** with a wager time (default 45 s) runs the whole start on its own: betting with a clock, then the countdown, then answering. While a clock runs you can **⏭ Lock wagers now** / **⏭ Start now** or add **+15 s**. The Control tab shows how many teams locked a wager and warns before you end betting early; teams that did not bet play for 1 point.

The projector, phones and Control tab all show which cards can be played on the current question (**Playable now** / **WORKS NOW**) and which cards are already active on it.

### Projector leaderboard

Pick the view in the Control tab's **Projector leaderboard** box:

| View | Shows |
|---|---|
| ✨ Auto (default) | After each reveal, the points each team earned on that question for 10 s, then the overall ranking. Between questions it alternates with the per-round ranking. |
| ❓ This question | Points earned on the question just revealed |
| 🏆 Overall | Total ranking |
| 📊 By round | Rankings for R1 to R5 side by side |
| 🤫 Hide | No rankings anywhere: the projector, and the rank and leader on phones, are hidden (the server stops sending them). Choose any other view later and the projector reveals the ranking from last place to first. |

Only a team's **first** submission counts, judged by the server's clock. Answers are flexible: `A, B, D`, `a b d`, `A→B→D` and `ABD` all match `A B D`; road lists like `F-C, I-A` match in any order; cycles match in any rotation.

## Local development

Requires Node 20+ and a Postgres database.

```bash
npm install
cp .env.example .env.local      # then set DATABASE_URL, SESSION_SECRET and the Google keys
npm run dev                     # http://localhost:3000
npm test                        # answer-checker, scoring and role tests
```

To try accounts without Google, start the dev server with `DEV_LOGIN=1 npm run dev`: sign-in screens then show a "Local test sign-in" box that signs you in as any email. It only works under `next dev` on localhost, never in a deployed build.

## Project layout

```text
app/                  pages and API routes (app/api/...)
components/           shared UI, projector effects, view types
lib/checkers.ts       answer normalizing and checking
lib/scoring.ts        points per round, ranks, power-up effects
lib/hints.ts          Lifeline hints from a team's draft answer
lib/game.ts           all game logic and database queries
lib/access.ts         who is signed in, roles, and per-class / per-game permission checks
lib/roles.ts          email → role rules, sign-in redirect and ID-token checks
lib/google.ts         Google sign-in (OpenID Connect with PKCE)
lib/db.ts             Postgres connection + automatic setup
lib/schema.ts         tables (also in supabase/migrations/001_init.sql)
lib/seed.ts           the question bank (R1 20, R2 15, R3 20 auto-scored items)
scripts/make-figures.mjs  draws the SVG figures for the newer items
public/figures/       tree and graph images
tests/                unit tests
```

## Security notes

- Answer keys never leave the server until an item is revealed.
- Row Level Security is enabled on every table; browsers may only read the `game_state` table (no secrets in it) to receive live updates. All writes go through the app's server.
- Sign-in uses Google's authorization-code flow with PKCE, state and nonce; the app checks the ID token's issuer, audience, expiry and verified email. The session is a signed, HTTP-only cookie holding only the account id; role and status are read from the database on every request, so switching an account off takes effect at once.
- Every teacher route checks that the class or game belongs to the signed-in teacher (the admin may open all). Other teachers' ids answer "not found".
- If you keep the shared `ADMIN_PASSWORD` backup, choose a strong one.
