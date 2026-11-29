# Development

The setup, the commands, the git hooks, and the generated files.

## Setup

1. Install [Bun](https://bun.sh) 1.4 or later.
2. Run `bun install`. It also turns on the git hooks in `.githooks/`.
3. Run `bun run dev`, and open `http://localhost:4321`.

The icon, card, poster, drift, and promo scripts need a Chromium browser (Brave, Chrome, Chromium, or Edge). Set `CHROME` to its path if it is not in `/Applications`. The promo scripts also need [ffmpeg](https://ffmpeg.org) on `PATH`, and a browser that plays H.264 (Brave or Chrome, not plain Chromium).

## Commands

| Command                    | What it does                                                         |
| -------------------------- | -------------------------------------------------------------------- |
| `bun run dev`              | Serves the site locally.                                             |
| `bun run build`            | Builds the site into `dist/`.                                        |
| `bun run preview`          | Serves the built site.                                               |
| `bun run ci`               | The full gate: format, lint, types, and the three test suites.       |
| `bun run format`           | Formats the code (oxfmt, and Prettier for `.astro`).                 |
| `bun run lint`             | Generates the Astro types, then runs oxlint and stylelint.           |
| `bun run check`            | Runs `astro check`, the type check.                                  |
| `bun run classes`          | Writes the class map of each stylesheet in `src/styles/components/`. |
| `bun run test`             | Runs the unit tests ([`testing.md`](testing.md)).                    |
| `bun run verification`     | Lists the proven adhkar, and what the others lack.                   |
| `bun run icons`            | Draws the favicons from `src/lib/mark.ts`.                           |
| `bun run opengraph`        | Draws the cards of the home page and each section.                   |
| `bun run opengraph:adhkar` | Draws each missing dhikr card, and deletes stale ones.               |
| `bun run posters`          | Draws each missing section poster, and deletes stale ones.           |
| `bun run drift`            | Saves every page state as a baseline, and the census of drift.       |
| `bun run drift:check`      | Captures the states again and lists what changed.                    |
| `bun run gallery`          | Serves every image in `public/` on one page, at `localhost:4400`.    |
| `bun run canvas`           | Serves the design system canvas at `localhost:4401/canvas/`.         |
| `bun run promo:check <f>`  | Names what in a promo film breaks its rules.                         |
| `bun run promo:sheet <f>`  | Draws a promo film's contact sheet into `out/sheet.png`.             |
| `bun run promo:render <f>` | Renders a promo film to `out/<slug>.mp4` (`--draft`: half).          |
| `bun run promo:clip`       | Turns a simulator recording into a clip a film can seek.             |
| `bun run visits`           | Sends the owner the visits of the last hour on Telegram.             |
| `bun run visits:deploy`    | Deploys the Worker that sends the visits every hour.                 |
| `bun run urls:check <url>` | Fetches every address the build names from `<url>`.                  |

The `verification:*` scripts write a dhikr's proof. The `verifying-a-dhikr` skill (`.claude/skills/verifying-a-dhikr/SKILL.md`) says when to run each.

The `drift` scripts build the site, open every state in `scripts/drift/states.ts` in Chromium and WebKit, at 390, 820, 1180, and 1440 px, in light and dark, and save a screenshot of each into `.drift/` (ignored by git). `.drift/baseline/census.json` lists every computed font size, line height, color, border, spacing, and corner that resolves to no token, with the page, state, viewport, mode, and element. `drift:check` saves into `.drift/current/`, lists the screenshots that changed and the census values that came or went, and marks the changed pixels in `.drift/diff/`. Narrow a run with `--engine`, `--viewport`, `--mode`, or `--only <part of a state name>`, and skip the build with `--no-build`. WebKit is Playwright's build: install it once with `bunx playwright-core install webkit`.

`bun run canvas` starts `astro dev` on port 4401 with `WIRDY_CANVAS=1`, which adds the routes under `/canvas/` ([`design-system.md`](design-system.md#the-canvas)). Astro runs it in the background: stop it with `bunx astro dev stop`. Its pages are the site's real components with the site's real CSS. The site's own pages work on the same port, so a template frame shows a real page.

The `promo:*` scripts make a promo film from `promo/<slug>/` (`<f>` is that folder). The `making-a-promo` skill (`.claude/skills/making-a-promo/SKILL.md`) is the procedure, and its `template/` is the film to start from.

`urls:check` reads `dist/` and fetches, from the base it is given, every address the site names: each page, image, card, poster, font, and file in a link, a source, the structured data, the poster menu, the sitemap, `llms.txt`, the manifest, the search index, and the service worker. A page must answer 200 and hold every place a link names in it (`#slug`); a file answers a `HEAD`; each plain rule in `_redirects` must answer its status with its target. It names itself `wirdy-url-check`, so the visits never count it. `bun run deploy` runs it on `https://wirdy.site` once the upload is done, and fails if one address does not answer; to try it first, serve the build with `bunx wrangler pages dev dist --port 8788` and run `bun run urls:check http://localhost:8788`.

Never run `bun run deploy`, `bun run visits:deploy`, or a `wrangler` command that changes the live site or the Worker, unless the owner asks for that deploy.

Both deploys sign in with your own `wrangler login`. `.env` holds the visit reports' `CLOUDFLARE_API_TOKEN`, which may only read analytics, and Bun loads `.env` into every script and Wrangler reads it too, so a deploy that used it would fail. The two scripts unset it and give Wrangler an empty env file (`--env-file=/dev/null`). Any other `wrangler` command run from the repo needs the same.

## Scripts

- Every script in `scripts/` is TypeScript that Bun runs directly. Each is an Effect program that ends with `run(program)` from `scripts/run.ts`. The verification scripts read and write a record through `scripts/verification/record.ts`, which decodes it before writing.
- `scripts/verification/capture.js` is the one JavaScript file in `scripts/`. It runs in the browser on dorar.net or sunnah.com ([`exceptions.md`](exceptions.md#the-proofs-are-json-files-in-git)).
- A script imports from `src/lib/` with the `.ts` extension: `import { markSvg } from '../../src/lib/mark.ts'`.
- On wrong arguments, a script prints its usage and exits with 1.

## The visit reports

The Worker `wirdy-visits` (`scripts/visits/worker.ts`, configured by `scripts/visits/wrangler.toml`) sends the owner the site's visits on Telegram. A Cron Trigger runs it. It reads Cloudflare's own count, so no page changes ([`exceptions.md`](exceptions.md#a-scheduled-job-sends-the-owner-the-visits)).

- It counts readers, not bots: a visit to a page that answered 200, from a browser (a user agent that starts `Mozilla/5.0 (`), that Cloudflare does not list as a verified bot, and whose user agent names no bot, crawler, spider, headless browser, or link preview (`NOT_READER_AGENTS` in `scripts/visits/cloudflare.ts`). The X app's browser is a reader. On 2026-11-27 this left 224 of the 508 visits of the day: one SEO crawler alone made 136 in an hour. Two more rules in `READER_AGENT` drop bots that pass for browsers: an iPhone whose WebKit is not `AppleWebKit/605.1.15`, the one every iPhone sends (on 2026-11-28, 19 visits from Amazon servers in Ireland passed for Snapchat with made-up WebKit numbers), and a Chrome older than 100 on a computer (the same day, a scanner on Google Cloud sent Chrome 70, made 26 visits, and asked for `/getcmd` and `/aab9`). An old Chrome on a phone still counts. The free plan gives no network (`clientAsn` answers `authz`, tried on 2026-11-29), so a bot is known only by its user agent.
- At minute 00 of every hour: the readers of the hour up to the run, and of the day so far in Riyadh time. Below them, the same hour a day before (↑ more now, ↓ fewer, no arrow when equal, no line when both had no one), and a line when more than half of the hour came from X. An hour with no readers arrives silently.
- The run at Riyadh midnight gives the whole day, as yesterday, against the day before it, and a summary: every country, up to 100 (`COUNTRY_LIMIT`), every page people opened first (a dhikr or hadith page counts for its section or guide), every app the readers came from, and how often a poster file was fetched (the poster menu fetches it on a phone when a format is picked, and a computer when it saves). The owner asked for every name, not the top 3 and the rest as «أخرى». A country code that is no country, such as `XX` or `T1`, and a path that is no page are left out. The apps end with «متصفح», the readers no app named, so that line adds up to the day. A list with nothing named is left out, and so is a line with nothing to say.
- The same run sends a second, silent message when readers asked for a missing path 3 times or more that day (the 5 most asked, leaving out paths with `.php`, `wp-`, or `/.`, which only scanners ask for), or when the site answered anyone with a 5xx error. A day with neither sends none.
- If the summary's query fails, the midnight report goes without it, and the error goes to the Worker's logs. If the totals fail, no report goes, and the run fails.
- The site's service worker keeps the sections on the device, so a section opened from the site reaches Cloudflare only when it is not kept yet. Only the first page of a visit is counted reliably. Cloudflare's free plan gives no referrer and no query string (`clientRefererHost` and `clientRequestQuery` answer `authz`, even as a filter, tried on 2026-11-28 and 2026-11-29), so an app is known only by the name its in-app browser gives (`SOURCE_AGENTS` in `scripts/visits/cloudflare.ts`): X, Instagram, Snapchat, TikTok, Facebook, Threads, the Google app, LinkedIn, Telegram, and Pinterest. An app that opens links in the device's browser (WhatsApp, Telegram on iOS) and a reader who typed the address count as «متصفح». A site that links here is known only by a path of its own: the sponsor slot on [Qafiyah](https://qafiyah.com) links to `/qafiyah` (`QAFIYAH_PATH` in `scripts/visits/report.ts`), which `public/_redirects` sends to `/` with a 302, and the readers it sends are counted by that redirect, as «قافية» among the apps. The page they land on counts once, as الرئيسية. A test keeps the redirect line and the path in step.
- Cloudflare samples its data, so a count may be estimated. Each count is rounded to a whole number.
- Cloudflare's count lags a few minutes, so the last hour can come up a little short. The day is counted again in every run, so the next report holds the missed visits.
- `bun run visits --silent` sends the report from this machine, silently, for the last hour.
- The secrets: `CLOUDFLARE_API_TOKEN` (Zone, Analytics, Read, for wirdy.site only), `CLOUDFLARE_ZONE_ID`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, and `RECIPIENT_NAME`, the names a report greets, separated by underscores, as in `الأولى_الثانية` (each report picks one at random, and a name may hold spaces). Set each on the Worker with `bunx wrangler secret put <NAME> --config scripts/visits/wrangler.toml`. To run a report locally, put them in `.env`, which git ignores.
- The Worker logs no number. A failed run shows as an error in the Worker's logs (dashboard, Workers, `wirdy-visits`, Logs). No one is emailed.
- To try the Worker locally, run `bunx wrangler dev --test-scheduled --config scripts/visits/wrangler.toml` with the secrets in `scripts/visits/.dev.vars`, then open `http://localhost:8787/__scheduled`. It sends a real message.

## Git hooks

| Hook         | What it runs                                                                                    |
| ------------ | ----------------------------------------------------------------------------------------------- |
| `pre-commit` | The commit identity, the forbidden terms, the pending list, and the format check.               |
| `commit-msg` | The forbidden terms in the message.                                                             |
| `pre-push`   | The identity and forbidden terms of each pushed commit, then `bun run lint` and `bun run test`. |

The guards are in `scripts/check/`. [`CONTRIBUTING.md`](../.github/CONTRIBUTING.md#keeping-your-email-private) explains the email guard and the forbidden terms.

## Generated files

Never edit these by hand. Run their script.

- `public/favicon.svg`, `favicon.ico`, the PNG icons, and `apple-touch-icon.png`: `bun run icons`. iOS still asks for old names such as `/apple-touch-icon-120x120-precomposed.png`, though the page links the one icon, so `public/_redirects` serves `apple-touch-icon.png` for every `/apple-touch-icon-*`.
- `public/opengraph/home-<fingerprint>.png` and `public/opengraph/<section>-<fingerprint>.png`: `bun run opengraph`.
- `public/og/<occasion>/<slug>-<fingerprint>.png`: `bun run opengraph:adhkar`.
- `public/posters/<slug>/<format>-<fingerprint>.png`: `bun run posters`.
- `.astro/` and `dist/`: Astro writes them, and git ignores them.
