# Imagery

The section emblems, the sharing cards, and the promo films. Read it before you draw an emblem, change a card, or make a film. [`emblem-ideas.md`](../emblem-ideas.md) keeps the emblems drawn and not chosen.

## The emblems

Each section has one emblem in `src/lib/emblems.ts`. Every emblem is:

- A 240-unit square of flat geometric shapes.
- Dark shapes in black at a low opacity, and one lit shape in full eggshell.
- Drawn on its section's color. Only the lit shape moves on entry ([`code-conventions.md`](../code-conventions.md#motion)).

| Section                 | Emblem                                                                            |
| ----------------------- | --------------------------------------------------------------------------------- |
| `al-sabah-wa-al-masa`   | Two half suns on one line: a dark one sets under it, a lit one rises over it      |
| `al-adhan-wa-al-masjid` | Arches inside arches, with a lit door at the foot                                 |
| `athna-al-salah`        | A prayer mat from above, with a lit niche at its head                             |
| `bad-al-salah`          | 100 beads in rows: 99 in three shades of 33, and the hundredth lit                |
| `ind-al-nawm`           | A crescent among stars over a dark hill                                           |
| `ind-al-istiqaz`        | A sun rising at the foot, with its rays                                           |
| `kull-waqt`             | One unbroken line that turns inward, with no end                                  |
| `jawami-al-dua`         | A treasury's arched door, a chest inside, and a lit jewel over it: «من الخير كله» |
| `al-mawasim-wa-al-hajj` | Three rings around a lit square, as the طواف goes around the Kaaba                |
| `al-taam-wa-al-sharab`  | A bowl with a lit lid over it                                                     |
| `al-bayt-wa-al-ahl`     | A house with two windows, and a lit door at its foot                              |
| `al-khuruj-wa-al-safar` | A road that climbs and falls, lit at its highest pass                             |
| `al-nas-wa-al-majalis`  | Squares turned every way around one lit square that holds still                   |
| `al-hamm-wa-al-ghadab`  | Darkness inside darkness inside darkness, with a lit point at the heart           |
| `al-marad-wa-al-ruqyah` | A block with a round gap, and the lit piece that fits it                          |
| `al-mawt-wa-al-janaiz`  | Lives of different lengths from one edge, and one lit, ended at its term          |
| `al-matar-wa-al-rih`    | Clouds rising over the horizon, the lit one nearest                               |
| `sunan-al-jumuah`       | A faceted perfume bottle, its tall glass stopper lit                              |
| `al-tibb-al-nabawi`     | A honeycomb of hexagons, with the centre cell lit                                 |

## The sharing cards

Every page has a card for link previews: 1200 by 630, drawn at twice the scale (2400 by 1260), so it stays sharp after a chat app compresses it.

| Card           | File                                   | What it shows                                                                                                                            | Made by                    |
| -------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| Home           | `public/opengraph/home-<print>.png`    | «وِردي» set large on the paper, the mark in the corner, the tagline and the domain along the foot, inside a safe area twice the usual one | `bun run opengraph`        |
| A section      | `public/opengraph/<id>-<print>.png`    | The navbar's mark and name, the section `title`, its count, and its emblem, on its color                                                 | `bun run opengraph`        |
| A dhikr        | `public/og/<id>/<slug>-<print>.png`    | The section, the title, the count, the words, the moment, and the takhrij                                                                | `bun run opengraph:adhkar` |
| A hadith       | `public/og/<guide>/<slug>-<print>.png` | The section, the title, the words, the narrator, and the takhrij                                                                         | `bun run opengraph:adhkar` |
| Search and 404 | `public/opengraph/home-<print>.png`    | The home card                                                                                                                            |                            |

- Every card shows the mark, «وِردي», and `wirdy.site`.
- A dhikr card carries its takhrij, because an image travels without its page ([`exceptions.md`](../exceptions.md#each-dhikr-has-a-card-named-by-its-fingerprint)).
- Every card is named by its fingerprint, a hash of what it prints and of the site's inks, `PALETTE` (`src/lib/card.ts`), so a changed card gets a new URL that no chat app or cache has kept. A page links the name it computes, and the build test fails when that file is missing: run `bun run opengraph` when a section's title, color, count, or emblem, or an ink of the site, changes, and `bun run opengraph:adhkar` for a dhikr. Raise `SITE_TEMPLATE` or `TEMPLATE` when only the drawing changes.
- Every element sits 64 px from the sides and 56 px from the top and bottom (at 1x), so X's 2:1 crop and rounded corners cut nothing but color. The home card doubles it, to 128 px and 112 px, since it is the card shared most and its name is set large. It lines up each element by its ink, not its box, on four lines: the mark and the name on the top line, the mark and the domain on the left, the name and the tagline on the right, and the tagline's lowest ink on the bottom line, with the domain on the tagline's baseline. `NAME_INK`, `TAG_INK`, and `DOMAIN_INK` in `scripts/opengraph/build.ts` hold each font's side bearing and baseline, measured from the rendered card as fractions of its size: measure them again when a font, a size, or the text changes. A section card draws the mark as its navbar does, in cream, and counts the adhkar as the home page does, leaving out the evening-only forms.

## The posters

Each section has a poster: every dhikr of the page, or every hadith, in full, with its count and its takhrij, on one image to save, send, print, or show on a screen. A reader picks a format and a paper from the share icon in the section page's bar, then saves it: an iPhone opens the share sheet, and a computer downloads the file. `bun run posters` draws them all ahead of time, and the site only links the files.

| Format  | Ratio | File at 3x | For                                    |
| ------- | ----- | ---------- | -------------------------------------- |
| حالة    | 9:16  | 3240×5760  | Stories, status, a phone's wallpaper   |
| منشور   | 4:5   | 3240×4050  | Feed posts                             |
| مربع    | 1:1   | 3240×3240  | Chats, and anywhere                    |
| شاشة    | 16:9  | 5760×3240  | Screens in a masjid, slides, a desktop |
| للطباعة | A4    | 3720×5262  | Print, at 450 dpi                      |

- A poster is the dhikr card at the size of a page: the band in the section's color with its emblem, title, and count, the mark, «وِردي», and `wirdy.site`; the words in columns under the group titles; and a foot that names the section's page. The words take the largest size that fills the frame, in as many columns as that needs, and the space between adhkar grows until the columns reach the foot.
- A poster is drawn at three times its size and saved as a 256-color PNG, so a reader can zoom into the smallest takhrij and the file stays near a megabyte.
- Each item has its number, and its name only when its words do not open with it (`isOpening`), as on a card.
- «الصباح والمساء» has two posters, `sabah` and `masaa`, with each time's words, as the switch on the page gives them. The menu follows the switch.
- Every format comes on two papers, «فاتح» (the day paper) and «داكن» (the night paper), except print, which is always on the day paper, because a dark page wastes ink. So a section has nine files, and «الصباح والمساء» eighteen. The menu starts on the paper the site is showing.
- The Quran is in full, except a folded سورة longer than 3,000 letters (in «النوم», الإسراء والزمر and السجدة والملك), which shows the opening the page shows, then «وتتمتها في» and the page's address.
- `src/lib/poster.ts` decides what a poster says and names its file by its fingerprint, `public/posters/<slug>/<format>-<paper>-<print>.png`. A test fails when a poster is missing or left over: run `bun run posters`. It draws only what changed, and refuses a poster that does not fit its frame. Raise `POSTER_TEMPLATE` when only the drawing changes ([`exceptions.md`](../exceptions.md#each-section-has-posters-named-by-their-fingerprint)).

## The README images

The README opens with a banner and three screenshots, each in light and dark, so it shows the site in the reader's mode on GitHub.

- The banner is the mark and «وِردي» in the site's ink, on no paper, so it sits on GitHub's own background. `bun run readme:banner` draws it (`scripts/readme/banner.ts`) at 2560 by 1280, saves it as WebP, and points the README at the new name. `src/lib/banner.ts` names each file by a fingerprint of what it draws, and `src/lib/branding.test.ts` fails when the README shows another name: run the script when the mark, the name, or an ink changes, and raise `BANNER_TEMPLATE` when only the drawing changes.
- The screenshots are the home page, the morning and evening section in its morning form, and search for «النوم». Take them on the iPhone 17 Pro Max simulator, with the site added to the Home Screen as a web app, so no Safari bar shows, and the status bar set to 9:41 with full signal and battery (`xcrun simctl status_bar <udid> override`). Switch the mode with `xcrun simctl ui <udid> appearance dark`. Save each at half size, 660 px wide, with the screen's rounded corners, as `.github/readme_screenshot_<page>_<mode>mode.webp`.
- Take the screenshots again when a page they show changes in a way a reader sees. The test fails when the README shows an image that is not in `.github/`, or `.github/` holds one the README does not show.

## The promo films

A promo film is a short vertical video of the site, or one of its features, for X, TikTok, and Snapchat: 1080 by 1920, 30 fps, 15 to 30 seconds, with no music and no voice.

- Every screen in it is the real site, recorded on an iPhone simulator.
- Its titles, colors, emblems, mark, fonts, and motion are the site's own, drawn from `src/lib/` and `src/styles/tokens.css` by `scripts/promo/`.
- Its words follow [`identity.md`](identity.md): they say what a thing is and never claim more.
- The `making-a-promo` skill (`.claude/skills/making-a-promo/SKILL.md`) is the procedure, and [`exceptions.md`](../exceptions.md#promo-films-render-from-html-in-a-headless-browser) says why it renders from HTML.
