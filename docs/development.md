# Development

The setup, the commands, the git hooks, and the generated files.

## Setup

1. Install [Bun](https://bun.sh) 1.4 or later.
2. Run `bun install`. It also turns on the git hooks in `.githooks/`.
3. Run `bun run dev`, and open `http://localhost:4321`.

The icon, card, poster, drift, and promo scripts need a Chromium browser (Brave, Chrome, Chromium, or Edge). Set `CHROME` to its path if it is not in `/Applications`. The promo scripts also need [ffmpeg](https://ffmpeg.org) on `PATH`, and a browser that plays H.264 (Brave or Chrome, not plain Chromium).

## Commands

| Command                    | What it does                                                            |
| -------------------------- | ----------------------------------------------------------------------- |
| `bun run dev`              | Serves the site locally, with a badge that names the breakpoint.        |
| `bun run build`            | Builds the site into `dist/`.                                           |
| `bun run preview`          | Serves the built site.                                                  |
| `bun run ci`               | The full gate: format, lint, types, and the three test suites.          |
| `bun run format`           | Formats the code (oxfmt, and Prettier for `.astro`).                    |
| `bun run lint`             | Generates the Astro types, then runs oxlint and stylelint.              |
| `bun run check`            | Runs `astro check`, the type check.                                     |
| `bun run classes`          | Writes the class map of each stylesheet in `src/styles/components/`.    |
| `bun run test`             | Runs the unit tests ([`testing.md`](testing.md)).                       |
| `bun run verification`     | Lists the proven adhkar, and what the others lack.                      |
| `bun run icons`            | Draws the favicons from `src/lib/mark.ts`.                              |
| `bun run opengraph`        | Draws the cards of the home page and each section.                      |
| `bun run opengraph:adhkar` | Draws each missing dhikr card, and deletes stale ones.                  |
| `bun run posters`          | Draws each missing section poster, and deletes stale ones.              |
| `bun run readme:banner`    | Draws the README banner, light and dark, and points the README at it.   |
| `bun run drift`            | Saves every page state as a baseline, and the census of drift.          |
| `bun run drift:check`      | Captures the states again and lists what changed.                       |
| `bun run gallery`          | Serves every image in `public/` on one page, at `localhost:4400`.       |
| `bun run promo:check <f>`  | Names what in a promo film breaks its rules.                            |
| `bun run promo:sheet <f>`  | Draws a promo film's contact sheet into `out/sheet.png`.                |
| `bun run promo:render <f>` | Renders a promo film to `out/<slug>.mp4` (`--draft`: half).             |
| `bun run promo:clip`       | Turns a simulator recording into a clip a film can seek.                |
| `bun run visits`           | Sends the owner the visits of the last hour on Telegram.                |
| `bun run visits:deploy`    | Deploys the Worker that sends the visits every hour.                    |
| `bun run urls:check <url>` | Fetches every address the build names from `<url>`.                     |
| `bun run seo:check`        | Names a page in the sitemap whose search result would show its section. |

The `verification:*` scripts write a dhikr's proof. The `verifying-a-dhikr` skill (`.claude/skills/verifying-a-dhikr/SKILL.md`) says when to run each.

The `drift` scripts build the site, open every state in `scripts/drift/states.ts` in Chromium and WebKit, at 390, 820, 1180, and 1440 px, in light and dark, and save a screenshot of each into `.drift/` (ignored by git). `.drift/baseline/census.json` lists every computed font size, line height, color, border, spacing, and corner that resolves to no token, with the page, state, viewport, mode, and element. `drift:check` saves into `.drift/current/`, lists the screenshots that changed and the census values that came or went, and marks the changed pixels in `.drift/diff/`. Narrow a run with `--engine`, `--viewport`, `--mode`, or `--only <part of a state name>`, and skip the build with `--no-build`. WebKit is Playwright's build: install it once with `bunx playwright-core install webkit`.

The `promo:*` scripts make a promo film from `promo/<slug>/` (`<f>` is that folder). The `making-a-promo` skill (`.claude/skills/making-a-promo/SKILL.md`) is the procedure, and its `template/` is the film to start from.

`urls:check` reads `dist/` and fetches, from the base it is given, every address the site names: each page, image, card, poster, font, and file in a link, a source, the structured data, the poster menu, the sitemap, `llms.txt`, the manifest, the search index, the service worker, and the file the counter sends its taps to (`/adad.txt`). A page must answer 200 and hold every place a link names in it (`#slug`); each page and the search index must hash to its fingerprint in the build, or the service worker keeps no copy of it ([`exceptions.md`](exceptions.md#a-service-worker-keeps-the-sections-on-the-device)); any other file answers a `HEAD`; each plain rule in `_redirects` must answer its status with its target. It names itself `wirdy-url-check`, so the visits never count it. An address that fails is asked again every 10 seconds, up to 12 rounds, since the edge serves a new upload a few seconds after Wrangler reports it done; the check fails only on what still fails after the last round. `bun run deploy` runs it on `https://wirdy.site` once the upload is done, and fails if one address does not answer; to try it first, serve the build with `bunx wrangler pages dev dist --port 8788` and run `bun run urls:check http://localhost:8788`.

`seo:check` reads `dist/` and holds every page in the sitemap to the search face: a title, a description, one `h1`, itself as canonical, no `noindex`, a link to it from another page, a title no other page has, and, for a dhikr or a hadith, no section name in its title, its description, or a `BreadcrumbList` (which Google shows under a desktop result), since a searcher looks for the dhikr, not its section. The `auditing-wirdy-search` skill (`.claude/skills/auditing-wirdy-search/SKILL.md`) is the whole search audit, and runs it.

Never run `bun run deploy`, `bun run visits:deploy`, or a `wrangler` command that changes the live site or the Worker, unless the owner asks for that deploy.

Both deploys sign in with your own `wrangler login`. `.env` holds the visit reports' `CLOUDFLARE_API_TOKEN`, which may only read analytics, and Bun loads `.env` into every script and Wrangler reads it too, so a deploy that used it would fail. The two scripts unset it and give Wrangler an empty env file (`--env-file=/dev/null`). Any other `wrangler` command run from the repo needs the same.

## Scripts

- Every script in `scripts/` is TypeScript that Bun runs directly. Each is an Effect program that ends with `run(program)` from `scripts/run.ts`. The verification scripts read and write a record through `scripts/verification/record.ts`, which decodes it before writing.
- `scripts/verification/capture.js` is the one JavaScript file in `scripts/`. It runs in the browser on dorar.net or sunnah.com ([`exceptions.md`](exceptions.md#the-proofs-are-json-files-in-git)).
- A script imports from `src/lib/` with the `.ts` extension: `import { markSvg } from '../../src/lib/mark.ts'`.
- On wrong arguments, a script prints its usage and exits with 1.

## The visit reports

The Worker `wirdy-visits` (`scripts/visits/worker.ts`, configured by `scripts/visits/wrangler.toml`) sends the owner the site's visits on Telegram. A Cron Trigger runs it. It reads what Cloudflare saw at its edge, so no page changes ([`exceptions.md`](exceptions.md#a-scheduled-job-sends-the-owner-the-visits)).

- It counts readers, not visits: each address and user agent once a window (`uniqueReadersOf` in `scripts/visits/report.ts`), from Cloudflare's address of each request (`clientIP`), which the Worker only counts in memory and never logs or sends. A reader is someone who was served a page (200), or whose browser checked the service worker (`/service-worker.js`, 200 or `304`): the worker serves a kept page from the device, so that check is the only trace a returning reader leaves. On 2026-11-29, 13 readers left only that check. Two people on one phone network address with the same phone and browser count once.
- It counts readers, not bots: from a browser (a user agent that starts `Mozilla/5.0 (`), that Cloudflare does not list as a verified bot, and whose user agent names no bot, crawler, spider, headless browser, or link preview (`NOT_READER_AGENTS` in `scripts/visits/cloudflare.ts`). The X app's browser is a reader. On 2026-11-27 this left 224 of the 508 visits of the day: one SEO crawler alone made 136 in an hour. Two more rules in `READER_AGENT` drop bots that pass for browsers: an iPhone whose WebKit is not `AppleWebKit/605.1.15`, the one every iPhone sends (on 2026-11-28, 19 visits from Amazon servers in Ireland passed for Snapchat with made-up WebKit numbers), and a Chrome older than 100 on a computer (the same day, a scanner on Google Cloud sent Chrome 70, made 26 visits, and asked for `/getcmd` and `/aab9`). An old Chrome on a phone or an Android tablet still counts: a tablet's agent names no `Mobile`, and on 2026-11-30 a reader in Egypt on Chrome 40 was left out until the rule let `Android` in.
- A computer counts only if it also fetched a file of the site (`/_astro/`, its stylesheet, fonts, and script) or checked the service worker, with the same address and agent (`SITE_FILE` in `scripts/visits/cloudflare.ts`, `windowReadersOf` in `scripts/visits/report.ts`). A browser does one or the other on every visit; a bot that passes for one fetches the page alone. From 2026-11-28 to 2026-12-01, 220 of the 235 phones did, and 35 of the 78 computers. The 43 others opened one page each, 32 of them with a browser years old, 37 from outside the Arab countries; on the morning of 2026-12-01, 15 of them came in one hour from 21 countries. A phone needs no file: an in-app browser keeps the files and has no service worker, so a phone that comes back may fetch the page alone.
- It also leaves out every address on a server network (`SERVER_NETWORKS` in `scripts/visits/cloudflare.ts`, by AS number: Amazon, Google Cloud, Microsoft, Tencent, Alibaba, DigitalOcean, Hetzner, OVH, and other hosts). On 2026-11-28 and 2026-11-29, 20 and 14 such addresses passed the agent rules, most of them in the US and China. Cloudflare and Akamai stay in, because iCloud Private Relay and WARP readers come through them, and so does Google's own network (AS15169), not Google Cloud. The grouped data refuses the network (`clientAsn` answers `authz`), but the raw requests (`httpRequestsAdaptive`) give it on the free plan (tried on 2026-11-30), so the Worker asks them, in each window, for the addresses on those networks.
- One Cron Trigger (`0,30 * * * *`) wakes the Worker at minute 00 and 30 of every hour, and the Riyadh clock alone decides what it sends (`dueOf` in `scripts/visits/report.ts`). Minute 00 sends the hourly report; minute 30 sends a summary when one is due, and nothing otherwise. So no two reports share a run, and each has its own CPU time. A summary counts up to the top of its hour, which leaves Cloudflare half an hour to catch up:

  | Report  | Sent (Riyadh time)                                                | Covers                                          |
  | ------- | ----------------------------------------------------------------- | ----------------------------------------------- |
  | Hourly  | every hour at :00                                                 | the hour, against the same hour a day before    |
  | Daily   | 21:30 (`DAY_HOUR`, `SUMMARY_MINUTE`)                              | the 24 hours up to 21:00, against the 24 before |
  | Weekly  | 22:30 on the 7th, 14th, 21st, and 28th (`WEEK_HOUR`, `WEEK_DAYS`) | the 7 days up to 22:00, against the 7 before    |
  | Monthly | 23:30 on the 28th (`MONTH_HOUR`, `MONTH_DAY`)                     | the 28 days up to 23:00, named by its month     |

- The hourly report gives the readers of the hour up to the run. Below them, the same hour a day before (↑ more now, ↓ fewer, no arrow when equal, no line when both had no one), a line when more than half of the hour came from X, and the taps of the counter in the hour. An hour with no readers arrives silently. It gives no count of the day: the daily summary does. Until 2026-12-01 it also gave the day so far, and that count went down within a day (77 at 10:00, 70 at 11:00), because Cloudflare answers the same day differently from one run to the next (below).
- The daily, weekly, and monthly reports each give their readers and a summary: every country, up to 100 (`COUNTRY_LIMIT`), by readers; every page people opened first, by Cloudflare's visits (a dhikr or hadith page counts for its section or guide; a reader who comes twice counts twice there, so this line can pass the readers); where each reader came from; how many times the link was shared; and how often a poster file was fetched (the poster menu fetches it on a phone when a format is picked, and a computer when it saves). The owner asked for every name, not the top 3 and the rest as «أخرى». A country code that is no country, such as `XX` or `T1`, and a path that is no page are left out. A country's name carries no diacritics, like the rest of the report. A list with nothing named is left out, and so is a line with nothing to say.
- Each reader has one source, the first of: a tag in the link (`?ref=`, `TAG` in `scripts/visits/report.ts`, shown as written, up to 30 letters), the link on Qafiyah, the app its in-app browser names (`SOURCE_AGENTS` in `scripts/visits/report.ts`: X, Instagram, Snapchat, TikTok, Facebook, Threads, the Google app, LinkedIn, Telegram, and Pinterest), or the source an app adds to the link (`utm_source`, which Snapchat adds, or `fbclid`, which Facebook and Instagram add, as «فيسبوك أو إنستغرام»). The sources end with «متصفح», the readers with none, so that line adds up to the day. To know who a shared link brings, add a tag to it: `https://wirdy.site/?ref=قناة` shows as «قناة». The raw requests give the query string on the free plan; the grouped data does not, and neither gives the referrer (checked with the zone's own list of fields on 2026-11-30).
- A site that links here can also have a path of its own: the sponsor slot on [Qafiyah](https://qafiyah.com) links to `/qafiyah` (`QAFIYAH_PATH` in `scripts/visits/report.ts`), which `public/_redirects` sends to `/` with a 302, and the readers it sends are counted by that redirect, as «قافية». A test keeps the redirect line and the path in step.
- The taps of the counter: the hourly, daily, weekly, and monthly reports add «📿 ضغطوا زر العدّ», the presses of the counting button that pages sent as `/adad.txt?n=<taps>&p=<path>` when the reader left them, as one sum and then by section, most first, as in «📿 ضغطوا زر العدّ ١٣٤٠ مرة: الصباح والمساء ٩٠٠، عند النوم ٤٤٠» (a dhikr page counts for its section) (`TAPS_PATH` in `src/lib/site.ts`, `tapsOf` and `sumsOf` in `scripts/visits/report.ts`, `tapsByDayOf` in `scripts/visits/cloudflare.ts`). They are asked one day at a time from the raw requests, each send weighed by its day's average `sampleInterval` from the grouped requests (the raw ones have none), and only from phones that pass the reader filter and are on no server network. A line with no taps is left out. If the query fails, the report still goes, and the line says «📿 تعذّر عدّ ضغطات زر العدّ». `scripts/visits/worker.test.ts` runs the Worker at each report's hour against a stand-in for Cloudflare and Telegram, and checks the days each report asks, the sum, and the line when Cloudflare fails ([`exceptions.md`](exceptions.md#the-counter-tells-the-owner-how-often-it-is-tapped)).
- The shares are the link previews of the page that iMessage and WhatsApp make on the phone that sends the link, once a share. Facebook, Snapchat, X, and Telegram make theirs on their own servers, again and again, so they are left out.
- The daily report is followed by a second, silent message when readers asked for a missing path 3 times or more that day (the 5 most asked, leaving out paths with `.php`, `wp-`, or `/.`, which only scanners ask for), or when the site answered anyone with a 5xx error. A day with neither sends none.
- The month stops at 28 days so that it fits what Cloudflare gives: it refuses a query that reaches back more than 31 days ("cannot request data older than 4w3d", tried on 2026-11-30), and one query may span at most 30. The month has no month before it to compare, which would need 56 days.
- Cloudflare samples a long window: over 28 days at once it kept about 1 request in 10 (on 2026-11-30, 458 of 1,636 address and agent pairs came back), while a day or a week came back whole. So the weekly and monthly readers are asked one day at a time (`daysOf`, `readersByDayOf` in `scripts/visits/cloudflare.ts`) and joined, so a reader counts once in the week or the month and keeps the source of any day. A request may hold about 50 parts ("too many nodes" at 56, tried on 2026-11-30), and each day takes 5, so a request asks at most 10 days. A month of 28 days read that way gave 627 readers, against 251 read at once.
- If the hourly readers fail, the run fails and sends nothing. A daily, weekly, or monthly report that fails goes to the Worker's logs.
- Cloudflare samples a day too: on 2026-11-30 it kept about 2 requests in 3 (`sampleInterval` up to 1.5), and most readers make one request (75 of 133 address and agent pairs that day), so a reader can go unseen. The addresses on server networks come from a second sampled query, so a server can also pass as a reader. The same window does not always come back the same: the day up to 20:00 on 2026-11-30 gave 48 readers in its report and 70 the next day, and the morning of 2026-12-01 gave 77, then 69. Asked again within minutes, it gives the same answer. So every count is close, not exact. Each count is rounded to a whole number.
- Cloudflare's count lags a few minutes, so the last hour can come up a little short.
- Each query asks at most 10,000 rows. A day had about 200 to 350 readers in November 2026. The taps take a row a send, so a day of more than 10,000 sends would come up short.
- `bun run visits --silent` sends the hourly report from this machine, silently, for the last hour.
- The secrets: `CLOUDFLARE_API_TOKEN` (Zone, Analytics, Read, for wirdy.site only), `CLOUDFLARE_ZONE_ID`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, and `RECIPIENT_NAME`, the names a report greets, separated by underscores, as in `الأولى_الثانية` (each report picks one at random, and a name may hold spaces). Set each on the Worker with `bunx wrangler secret put <NAME> --config scripts/visits/wrangler.toml`. To run a report locally, put them in `.env`, which git ignores.
- The Worker logs no number. A failed run shows as an error in the Worker's logs (dashboard, Workers, `wirdy-visits`, Logs). No one is emailed.
- To try the Worker locally, run `bunx wrangler dev --test-scheduled --config scripts/visits/wrangler.toml` with the secrets in `scripts/visits/.dev.vars`, then open `http://localhost:8787/__scheduled`. It sends a real message.

## Git hooks

| Hook         | What it runs                                                                                    |
| ------------ | ----------------------------------------------------------------------------------------------- |
| `pre-commit` | The commit identity, the forbidden terms, and the format check.                                 |
| `commit-msg` | The forbidden terms in the message.                                                             |
| `pre-push`   | The identity and forbidden terms of each pushed commit, then `bun run lint` and `bun run test`. |

The guards are in `scripts/check/`. [`CONTRIBUTING.md`](../.github/CONTRIBUTING.md#keeping-your-email-private) explains the email guard and the forbidden terms.

## Generated files

Never edit these by hand. Run their script.

- `public/favicon.svg`, `favicon.ico`, the PNG icons, and `apple-touch-icon.png`: `bun run icons`. iOS still asks for old names such as `/apple-touch-icon-120x120-precomposed.png`, though the page links the one icon, so `public/_redirects` serves `apple-touch-icon.png` for every `/apple-touch-icon-*`.
- `public/opengraph/home-<fingerprint>.png` and `public/opengraph/<section>-<fingerprint>.png`: `bun run opengraph`.
- `public/og/<occasion>/<slug>-<fingerprint>.png`: `bun run opengraph:adhkar`.
- `public/posters/<slug>/<format>-<fingerprint>.png`: `bun run posters`.
- `.github/readme_banner_<paper>mode-<fingerprint>.webp`: `bun run readme:banner`. The README screenshots are taken by hand ([`imagery.md`](branding/imagery.md#the-readme-images)).
- `.astro/` and `dist/`: Astro writes them, and git ignores them.
