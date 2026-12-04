# Metadata

What each page tells search engines and link previews: the title, the description, the card, the section it belongs to, and the files around them. Read it before you add a page or change a title. `src/layouts/Paper.astro` writes every head, and `src/build.test.ts` checks it.

## Each page

| Page               | Title                     | Description                                           | Card        | Part of (structured data)           | Indexed |
| ------------------ | ------------------------- | ----------------------------------------------------- | ----------- | ----------------------------------- | ------- |
| `/`                | `tagline` \| وِردي         | `description`                                         | Home        | The site                            | Yes     |
| `/<id>/`           | section `title` \| وِردي   | The title, the count, and what the page holds         | The section | The site, breadcrumb وِردي › `title` | Yes     |
| `/<id>/<slug>/`    | dhikr `headline` \| وِردي  | Its lead, its first words, count, virtue, and takhrij | The dhikr   | Its section, no breadcrumb          | Yes     |
| `/<guide>/`        | guide `title` \| وِردي     | The count of its hadiths, and their topics            | The section | The site, breadcrumb وِردي › `title` | Yes     |
| `/<guide>/<slug>/` | hadith `headline` \| وِردي | Its first words, its narrator, and its takhrij        | The hadith  | Its guide, no breadcrumb            | Yes     |
| 404                | الصفحة غير موجودة \| وِردي | A way back to the sections                            | Home        | The site                            | No      |

A dhikr or hadith page stands alone: its title is its `headline`, the words of the dhikr or hadith, with a name only when it is known by one, and never a section, nor a time or place of the site, so a search result or a share shows only what was searched for ([Content](../content.md#the-file)). Adhkar of the same text, such as آية الكرسي in the morning and evening, before sleep, and after the prayer, share one headline, and every one of their pages names one of them as its `canonical`: the page `CANONICAL_PAGES` in `src/lib/permalink.ts` lists for that headline. The list is written, not taken from the site order, so moving a section never moves a canonical page. The build fails on a shared headline with no page in the list, or with two, and on a listed page whose headline no other page shares. Only the listed page is in the sitemap. `og:url` stays the page itself, so a share opens where it was shared from. The section stays in the structured data, the banner, and the way back, but not in a breadcrumb: Google shows a `BreadcrumbList` under a desktop result, and a searcher looks for the dhikr, not its section. `bun run seo:check` holds every page in the sitemap to this.

A dhikr or hadith description quotes its first words in «», so a search for the words finds the page (`src/lib/description.ts`). The words stop at a clause end near 110 letters, or between words when no clause ends in time, and a cut ends in «…». A قرآن quote keeps whole آيات, as the card does, and cuts a single long آية between words. A dhikr whose phrases each have a count gives them in the count instead, with no count for a phrase said once. No description passes 200 characters: when the whole runs longer, the words, or the counted phrases, are cut shorter, and the lead, the virtue, and the takhrij stay whole.

On a dhikr or hadith page, the line over the title is the way back to its place in its section, in a `<nav>` named «مسار الصفحة». It is the visible trail: the bar's mark leads home, and the title is the page itself, so the name shows once.

## The head of every page

- `<html lang="ar" dir="rtl" translate="no">`, and `<meta name="google" content="notranslate">`, so neither Chrome nor Safari offers to translate a page.
- `<title>`: the topic, then « | وِردي». No two indexed pages share a title.
- `description`: one or two sentences in the voice of [Identity](identity.md). A section page keeps it between 90 and 160 letters.
- `canonical`: the page's absolute URL, with its trailing slash, on an indexed page only. An unindexed page has `<meta name="robots" content="noindex">` and no canonical.
- `og:title`, `twitter:title`, `og:image:alt`, and `twitter:image:alt` are the title. `og:description` and `twitter:description` are the description. `og:url` is the page's own URL, even when its canonical is another page.
- `og:image` and `twitter:image` are the card's absolute URL, with `og:image:width` 2400 and `og:image:height` 1260. `twitter:card` is `summary_large_image`, and `twitter:site` is Raaqim's account, `@raaqimorg`.
- `og:type` is `website`, `og:locale` is `ar_AR`, and `og:site_name` is «وِردي».
- `theme-color` is `paper` in light mode and `paperDark` in dark mode. The theme script changes both when the reader picks a mode.
- Every page links the icons and the manifest ([Logo](logo.md#the-icons)), each with `?v=` and `ICON_VERSION` (`src/lib/mark.ts`), a hash of the mark and the touch-icon cream. `_headers` lets Cloudflare and browsers keep an icon for a week, so a changed mark needs a new URL, or the old icon stays.

## Structured data

An indexed page has one JSON-LD graph with:

- `WebSite`: `@id` `https://wirdy.site/#website`, the `name`, the `title` as `alternateName`, the `description`, and `inLanguage` `ar`.
- `WebPage`, or `CollectionPage` on a section or guide page: the URL, the title as `name`, the description, the card as `primaryImageOfPage`, and `isPartOf`: the site, or on a dhikr or hadith page its section.
- On a dhikr or hadith page, a `CollectionPage` for its section: the section's URL as `@id` and `url`, its `title` as `name`, and `isPartOf` the site. `Paper.astro` takes it as `partOf`.
- `BreadcrumbList`, on a section or guide page only (`collection` in `Paper.astro`): «وِردي» (`/`), then the page. A dhikr or hadith page has none, so its search result shows no section.

## The files around the pages

- `sitemap.xml` lists every indexed page that is its own canonical page, and no other. Each has a `lastmod`: the last commit to its file in `content/`, the newest of its entries for a section, and the newest of all for the home page (`src/lib/revisions.ts`). A file git does not have yet, or with changes not committed, is dated the day of the build ([`exceptions.md`](../exceptions.md#the-sitemap-dates-come-from-git)).
- `robots.txt` allows every page and points at the sitemap.
- `site.webmanifest`: `name` is `title`, `short_name` is `name`, the colors are `paper`, the icons are 192 and 512 (and 512 maskable), and the shortcuts are the sections by `title`.
- `public/_headers` caches the dhikr cards and the search index for a year, the icons for a week, and the home and section cards for a day.
