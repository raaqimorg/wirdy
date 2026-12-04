---
name: auditing-wirdy-search
description: Use when the owner asks why wirdy.site is weak in search, about SEO, AEO, GEO, or AI search (Google, Bing, ChatGPT, Perplexity, Claude, AI Overviews), about indexing, titles, snippets, structured data, the sitemap, robots.txt, or crawlers, or before a change to a page's head, URL, or JSON-LD.
---

# Auditing wirdy.site search

Find why a searcher does not reach a dhikr on wirdy.site, prove each cause, and hand the owner numbered decisions. Distilled from seven skills.sh skills (coreyhaines31 `seo-audit`, `ai-seo`, `programmatic-seo`; addyosmani `seo`; sanity `seo-aeo-best-practices`; resciencelab `seo-geo`; anthropic `seo-audit`), cut to what fits one static Arabic site with no product to sell.

## The search face

A searcher types the words of a dua, not a section name. So every dhikr and hadith page meets the search engine with its own face:

- **Title**: the dhikr's own words, then `| وِردي`. Never the section.
- **Description and the first text on the page**: the dhikr's words, its count, its virtue, its ruling. Never the section. Google builds most snippets from the page text and uses the description only when it fits the query better.
- **What Google shows under the result**: the domain, then the breadcrumb on desktop (mobile shows only the domain since January 2025). A `BreadcrumbList` puts the section there, so only section pages have one; a dhikr or hadith page has `isPartOf` its section instead. With no `BreadcrumbList`, Google may still show the URL's section folder.
- **After the click**: the section is fully present: the link above the title, the section menu, the previous and next dhikr.

The machine-readable link between a page and its section stays (`isPartOf`, `about`, the visible links). Only what the result shows is the dhikr alone. `bun run seo:check` enforces the title and description half of this rule on every page in the sitemap.

## The pass

Work in this order. Each step can end the audit: a site Google has not indexed has no title problem.

1. **The index.** Ask the owner for Search Console's Pages and Performance reports (export or screenshot) and Bing Webmaster Tools' Site Explorer. You cannot sign in for them. Note the site's age (`git log --reverse | head -1`): a site under three months old with few links is slow to rank whatever its markup. ChatGPT and Copilot search Bing's index, Claude searches Brave's, so a site only Google knows is absent from them.
2. **The build.** `bun run build`, then `bun run seo:check`. It fails on a page in the sitemap with no title, description, or single `h1`, a canonical that is not itself, `noindex`, no link to it, a repeated title, or a title, description, or `BreadcrumbList` that names its section.
3. **The live site.** Compare it with the build, because Cloudflare can change both:
   - `curl -s https://wirdy.site/robots.txt` equals `dist/robots.txt`.
   - A live page equals its `dist` file byte for byte (Cloudflare once injected `agent:*` meta tags).
   - Each crawler's answer, by purpose. A spoofed user agent shows the zone's rule, not a verified bot's view, so say so:

     ```sh
     for ua in Googlebot/2.1 bingbot/2.0 OAI-SearchBot/1.0 ChatGPT-User/1.0 PerplexityBot/1.0 Perplexity-User/1.0 Claude-SearchBot/1.0 Claude-User/1.0 GPTBot/1.1 ClaudeBot/1.0 CCBot/2.0 Applebot/0.1; do
       printf '%-22s' "$ua"; curl -s -A "$ua" -o /dev/null -w '%{http_code}\n' https://wirdy.site/
     done
     ```

     | Purpose          | Crawlers                                                                     | Blocked means                                                      |
     | ---------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------ |
     | Search           | Googlebot, bingbot, OAI-SearchBot, PerplexityBot, Claude-SearchBot, Applebot | Gone from that engine's answers                                    |
     | A user's request | ChatGPT-User, Perplexity-User, Claude-User                                   | The assistant cannot open a link it was given                      |
     | Training         | GPTBot, ClaudeBot, CCBot, Google-Extended                                    | Absent from what future models know; the owner's choice, not a bug |

     For a 403, read the zone's firewall events (`firewallEventsAdaptive` in the GraphQL API: `source` and `description`) before changing a setting. The `ai_training: "disallow"` bot management preference blocks PerplexityBot with the training crawlers, even with `ai_bots_protection` off and Bot Preference Sync off.

4. **The face.** Read a dhikr page's head and first screen in `dist` the way a result shows them: title, description, the breadcrumb a `BreadcrumbList` gives, the URL path. Then search Google and Bing in the user's browser for three dhikr by their opening words, and the section names, and record who ranks.
5. **The page itself.** Is the dhikr text real text in the HTML (not an image, not drawn by a script)? Is the takhrij a sentence with a link to dorar.net? Is the virtue whole? Is there one page per dhikr text, with the repeats canonical to it?

## What not to bring here

The upstream skills are written for SaaS and shops. On this site each of these is wrong or harmful:

- `FAQPage` or `HowTo` markup for rich results: Google shows FAQ results only for government and health sites, and dropped HowTo. A dhikr is not a question.
- Keyword lists, `meta keywords`, a keyword "in the first 100 words", or a section name added to a title for reach. The words of the dhikr are the keyword.
- `pricing.md`, buyer journeys, competitor pages, review sites, Reddit campaigns.
- Writing separate text for AI, or cutting pages into fragments. Google names both as spam risks.
- Ranking lifts in percent from the GEO study or vendor reports. Say a fix is likely to help, never by how much.
- Any change to a dhikr's text, count, virtue, or ruling. That goes through `verifying-a-dhikr`, never through an SEO fix.

## The report

The owner reads HTML, not the terminal. Write one page, fully in Arabic, and open it:

1. One sentence: the main reason the site is weak, and how sure you are.
2. The evidence, each line with its source: a command and its output, a file and line, a page you opened. Mark a check you could not run as «لم يُقَس», never as passed.
3. Numbered decisions (١، ٢، ...), each with lettered options (أ، ب، ج), one marked «مقترح», what each changes on the result page, and what it costs.
4. A reply line the owner can copy, such as «١أ ٢ب ٣أ».

Change nothing before the owner answers. A head, URL, or redirect change needs a fresh `bun run build`, `bun run seo:check`, `bun run ci`, and, after the owner asks for a deploy, `bun run urls:check https://wirdy.site`.
