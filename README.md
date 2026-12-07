<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme_banner_darkmode-b1d89e6a.webp">
    <source media="(prefers-color-scheme: light)" srcset=".github/readme_banner_lightmode-4118a17d.webp">
    <img alt="وِردي, Wirdy" src=".github/readme_banner_lightmode-4118a17d.webp" width="560">
  </picture>
</p>

<h3 align="center" dir="rtl">أذكار اليوم والليلة</h3>
<p align="center">The daily adhkar authentic from the Prophet ﷺ, each with its source</p>

<p align="center">
  <a href="https://wirdy.site"><img alt="Live site" src="https://img.shields.io/website?url=https%3A%2F%2Fwirdy.site&label=wirdy.site"></a>
  <a href="https://github.com/raaqimorg/wirdy/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/raaqimorg/wirdy/actions/workflows/ci.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="Code: MIT" src="https://img.shields.io/badge/code-MIT-blue.svg"></a>
</p>

Wirdy is an open-source site of the adhkar of the day and the night: the morning and the evening, sleep, prayer, food, travel, worry, and illness. Every dhikr is in Sahih al-Bukhari or Sahih Muslim, or graded صحيح or حسن by al-Albani or by two other scholars. Every dhikr carries its takhrij, linked to its page on [dorar.net](https://dorar.net/hadith), and a proof in this repo of the pages that show it. Read it at [wirdy.site](https://wirdy.site). It has no ads, no accounts, and no tracking.

| Sections | Adhkar | Proofs | Source pages read | Guides | Hadiths |
| -------: | -----: | -----: | ----------------: | -----: | ------: |
|       17 |    317 |    317 |             1,302 |      2 |     128 |

<sub>Counted from <code>content/</code> and <code>verification/</code>. A test keeps this table equal to them.</sub>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme_screenshot_home_darkmode.webp">
    <img alt="The home page: one line of what the site holds, then a card for each section" src=".github/readme_screenshot_home_lightmode.webp" width="32%">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme_screenshot_occasion_darkmode.webp">
    <img alt="The morning and evening section: the switch between the two forms, the groups, and Ayat al-Kursi" src=".github/readme_screenshot_occasion_lightmode.webp" width="32%">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme_screenshot_search_darkmode.webp">
    <img alt="Search for «النوم»: the results, grouped by section" src=".github/readme_screenshot_search_lightmode.webp" width="32%">
  </picture>
</p>

## What it does

- **One page for the morning and the evening.** The page shows the form that is due, and a switch shows the other.
- **The source of every dhikr.** Each card shows its takhrij. The copy button copies the words with it, so a dhikr never travels without its source.
- **A counter under the thumb.** On a phone, a button at the bottom right counts each repetition and shows the count, with a smaller reset below it on the diagonal. When the reader leaves the page, it sends the number of taps and the page's path, and nothing else, to an empty file of the site, so the owner sees how often it is used.
- **Search on every page.** It reads Arabic as people type it, finds a dhikr by the name it is known by («سيد الاستغفار», «تاج الذكر»), and groups the results by section.
- **Offline.** The home page, its sections, and search stay on the phone, and each other page stays once it opens.
- **Images to share.** Each dhikr has a card, and each section has posters in five formats.
- **Light and dark.** The site follows the device, and a button in the footer changes it.
- **No requests to other sites.** The fonts and every file are served from wirdy.site. A build test enforces it.

## How a dhikr gets in

[`docs/content.md`](docs/content.md) is the full standard. In short:

1. A dhikr is in Sahih al-Bukhari or Sahih Muslim, or al-Albani grades it صحيح or حسن, or two scholars call it صحيح or حسن in their own words, one of them early, even when al-Albani grades it ضعيف. The rulings of al-Hakim, صدر الدين المناوي, and شعيب الأرناؤوط do not count. A dhikr that al-Albani grades ضعيف جدا, منكر, موضوع, or لا أصل له never goes in.
2. Its text, count, time, and virtue match the hadith, phrase by phrase.
3. Its proof, `verification/<section>/<slug>.json`, holds the words of each claim, cut from the pages that show it: dorar.net for the ruling, Shamela for the wording in the books, hdith.com and sunnah.com for the primary collections, and Tanzil for the Quran.
4. `bun run test` refuses a dhikr with no proof, and a dhikr that changed after its proof.

Found a mistake? [Open a Dhikr correction](https://github.com/raaqimorg/wirdy/issues/new?template=dhikr-correction.yml) with the dorar.net page that shows it.

## Run it locally

You need [Bun](https://bun.sh) 1.4.4.

```bash
git clone https://github.com/raaqimorg/wirdy.git
cd wirdy
bun install
bun run dev
```

The site is then at http://localhost:4321. `bun install` also turns on the git hooks. For every command, see [`docs/development.md`](docs/development.md).

## How it works

Markdown goes in, and static HTML comes out. Each dhikr is one Markdown file. An Effect `Schema` decodes its frontmatter strictly, so malformed content stops the build. Astro builds every page, the search index, and a service worker. Cloudflare Pages serves the result. There is no server and no client framework.

```mermaid
flowchart LR
    content["content/<br/>one Markdown file per dhikr"] --> schema["Effect Schema<br/>strict decoding"]
    schema --> astro["Astro<br/>static build"]
    astro --> dist["dist/<br/>pages, search index,<br/>service worker"]
    dist --> pages["Cloudflare Pages<br/>wirdy.site"]
    pages --> reader["Reader"]
    verification["verification/<br/>one proof per dhikr"] --> tests["bun run test"]
    content --> tests
    scripts["scripts/<br/>cards, posters, icons"] --> public["public/"]
    public --> astro
```

| Part                                                           | Role                                                                               | Built with                     |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------ |
| [`content/adhkar/`](content/adhkar)                            | One Markdown file per dhikr. The folder is the section, and the file name its link | Markdown, YAML frontmatter     |
| `content/sunan-al-jumuah/`, `content/al-tibb-al-nabawi/`       | The two guides, one file per hadith                                                | Markdown                       |
| [`verification/`](verification)                                | One proof per dhikr: every page read, with its text                                | JSON                           |
| [`src/lib/`](src/lib)                                          | The schema, the collections, search, the proofs, the cards, and the posters        | TypeScript, Effect             |
| `src/pages/`, `src/components/`, `src/layouts/`, `src/styles/` | The pages and the design system                                                    | Astro, CSS                     |
| [`src/scripts/`](src/scripts)                                  | The search module and the service worker                                           | TypeScript, JavaScript         |
| [`scripts/`](scripts)                                          | The image generators, the proof tools, the visit reports, and the git guards       | Bun, Effect, headless Chromium |

Each page has one inline script, for the morning and evening switch, the theme, the menus, copying, sharing, and the counter. Search is the one module script. [`docs/exceptions.md`](docs/exceptions.md) lists every choice that differs from the usual way, and why.

## Contributing

Report a wrong word, count, or ruling with the [Dhikr correction](https://github.com/raaqimorg/wirdy/issues/new?template=dhikr-correction.yml) form, and a problem with the site with the [Bug report](https://github.com/raaqimorg/wirdy/issues/new?template=bug-report.yml) form. To change code:

1. Open an issue.
2. Fork the repo, and branch off `main`.
3. Run `bun run ci`.
4. Open a pull request into `main`, with `Closes #<issue>` in its description.

[`CONTRIBUTING.md`](.github/CONTRIBUTING.md) gives the full steps. An AI agent follows [`AGENTS.md`](AGENTS.md), and never adds or changes a dhikr from memory.

<details>
<summary><b>What <code>bun run ci</code> checks</b></summary>
<br>

It runs the format check (oxfmt, and Prettier for `.astro`), the lint (oxlint with type information, and stylelint), the type check (`astro check`), the unit, content, and proof tests (Vitest), the script tests (Bun), and the build test. The build test builds the whole site and checks the shipped pages: the HTML, the inline scripts, the links, the cards, and that no page requests another site.

The pre-commit hook checks the commit identity, the forbidden terms, and the format. The pre-push hook runs the lint and the tests. GitHub Actions runs `bun run ci` and gitleaks on every push and pull request. For more, see [`docs/testing.md`](docs/testing.md).

</details>

<details>
<summary><b>Documentation map</b></summary>
<br>

- [`docs/content.md`](docs/content.md): what goes in and stays out, the sections, the file, the text, and the proof.
- [`docs/branding/`](docs/branding/README.md): the name, the words, the mark, the colors, the type, the emblems, the cards, and each page's metadata.
- [`docs/design-system.md`](docs/design-system.md): the tokens, a section's color, the CSS names, and the components.
- [`docs/code-conventions.md`](docs/code-conventions.md), [`naming.md`](docs/naming.md), [`testing.md`](docs/testing.md), and [`writing.md`](docs/writing.md): how to write code, tests, docs, and commits.
- [`docs/exceptions.md`](docs/exceptions.md): the unusual choices, and why each stays.
- [`docs/development.md`](docs/development.md): the setup, the commands, the git hooks, and the generated files.
- [`AGENTS.md`](AGENTS.md): the repo layout and the rules, written for AI agents and useful to anyone.

</details>

## Contact

[Raaqim](https://raaqim.org) maintains Wirdy. Raaqim builds Arabic and Islamic digital projects.

| For                                                             | Use                                                                                                      |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| A wrong word, count, or ruling                                  | The [Dhikr correction](https://github.com/raaqimorg/wirdy/issues/new?template=dhikr-correction.yml) form |
| A problem with the site                                         | The [Bug report](https://github.com/raaqimorg/wirdy/issues/new?template=bug-report.yml) form             |
| A security report, kept private ([policy](.github/SECURITY.md)) | **Report a vulnerability** on the repository's Security tab                                              |
| Anything else                                                   | contact@raaqim.org                                                                                       |

## License

The code is [MIT](LICENSE). The Quran text is under [Tanzil's terms](NOTICE). IBM Plex Sans Arabic is under the SIL Open Font License 1.1. The KFGQPC faces are the King Fahd Glorious Quran Printing Complex's, used under its license, unchanged (see [`NOTICE`](NOTICE)). The code of conduct is in [`.github/CODE_OF_CONDUCT.md`](.github/CODE_OF_CONDUCT.md).

<br>

<p align="center" dir="rtl">لا ذكر هنا إلا ما صح عن النبي ﷺ، بدرجته ومصدره</p>
