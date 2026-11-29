# Explicit UI system: plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task by task. `AGENTS.md` forbids subagents unless the owner asks in that request. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** Phases A to D built. Every component stylesheet takes type, color, and surfaces only from the primitives, held by `styles.test.ts`; each batch was checked pixel for pixel against a drift baseline in Chromium, and the whole branch against main in WebKit. Every board's props are narrowed to the shapes the pages use, and no board has a problem: the `legacy` flag is gone. Open: `StatusButton` (the copy and share buttons are still written out by hand), `Icon` sizes, `Control` owning the line and ring properties a parent still sets (`--line-hover`, `--line-pressed`, `--ring-color`), the canvas's live mode and its problems per cell, and a link from the gallery to the canvas. Branch `feat/explicit-ui-system`, worktree `../wirdy-explicit-ui`.

**Goal:** Make every component's look a pure function of typed props and named runtime states, make every valid combination visible on one dev canvas, and make an undefined combination fail `astro check`, `bun run lint`, or `bun run test`.

**Architecture:** Keep the three layers Wirdy has (tokens, base, one stylesheet per component) and add the missing middle: five primitives that own typography, surfaces, spacing, and press feedback. Each component declares its props as an Effect `Schema` and its state matrix in a `*.states.ts` file beside it. A dev-only Astro route renders every matrix; `bun run drift` captures it in Chromium and WebKit.

**Tech stack:** Astro 7, Effect 4.1.5 (`Schema`, `Arbitrary`), stylelint 17, Vitest 5 with the Astro container API, `playwright-core` (drift). No new runtime dependency. No new dev dependency.

**Spec:** the owner's request of 2026-11-29 (state inventory, layered architecture, constraints, prior art, plan, canvas).

## Global constraints

- No client framework. Ship HTML and CSS. The canvas is dev-only and never reaches `dist/`.
- Every TypeScript module uses Effect ([`exceptions.md`](../../exceptions.md#the-code-is-written-with-effect)).
- Code has no comments. No em-dashes anywhere.
- No page makes a third-party request.
- Never write a dhikr's text by hand, even as a fixture. The canvas shows real entries from `src/content/`, picked by shape.
- Each change updates `README.md` and `docs/` in the same commit, and adds an [`exceptions.md`](../../exceptions.md) entry for anything unusual.
- `bun run ci` passes after every task.
- A visual change ships only after `bun run drift:check` shows it and the owner accepts it.

## Review focus

The five failure modes most likely to bite, that no task below would catch without an extra test. Each line names the task that owns its test.

1. **Right to left.** A primitive written with physical sides breaks Arabic layout. Stack and Surface use logical properties only, and the canvas renders every frame with `dir="rtl"` (Task 6, Task 9).
2. **Forced colors.** A surface set apart only by its fill vanishes in Windows contrast themes. Surface draws a `canvastext` hairline under `forced-colors: active` for every kind with a fill, and the canvas has a forced-colors toggle (Task 9).
3. **No JavaScript.** A runtime state (copied, evening, open) must have a defined look with scripts off. Each board lists its no-script cell, and the matrix test renders it (Task 4).
4. **Semantics under primitives.** `<Text as>` must not put a `<p>` in a `<dt>` or a `<div>` in an `<ol>`. `as` is a closed union per variant, and the build test runs the HTML validity rule it runs today on every canvas cell (Task 7).
5. **The two dark paths.** Dark from the device and dark from a saved choice must look alike. The canvas mode switch sets `data-theme` the way the inline script does, and drift captures both (Task 2).

---

## 1. Audit

Wirdy already enforces the first layer well. `stylelint` refuses any raw color, space, corner, type size, weight, line height, or duration outside `tokens.css`. `bun run drift` reads the computed style of every element in 73 page states (24 of them a hover, focus, or press), in two engines, four widths, and two modes, and lists each value that resolves to no token. So the problem the owner describes does not come from raw values. It comes from three gaps above the tokens.

### Gap 1: tokens combine freely

The component stylesheets declare **38 different combinations** of type size, weight, and color, each one made of valid tokens. Examples:

| Size, weight, ink             | Where                                              |
| ----------------------------- | -------------------------------------------------- |
| `note`, bold, `ink-muted`     | `entry.css`, `search-head.css`, `search.css`       |
| `note`, medium, (inherit)     | `banner.css`, `group-index.css`, `wird-switch.css` |
| `note`, regular, `ink-muted`  | `entry.css`, `search.css`                          |
| `note`, medium, `ink-muted`   | `group.css` only                                   |
| `small`, medium, `ink-muted`  | `occasion-card.css`, `poster-menu.css`             |
| `small`, regular, `ink-muted` | `poster-menu.css` only                             |
| `small`, medium, `ink-faint`  | `entry.css` only                                   |

"Give it a smaller font and move on" is exactly this: `stylelint` accepts `small` where `note` was, because both are tokens. Nothing names the role («a label», «a field name») that should decide the style. [`design-system.md`](../../design-system.md#the-labels-of-a-card) defines four card labels in a table, but only prose and review hold the other 34.

The same holds, less sharply, for gaps (nine distinct values, five of them used once or twice) and corners (eight values, one a `calc`).

### Gap 2: boolean flags allow combinations nobody defined

| Component         | Props that combine                                                                 | Shapes the type allows | Shapes the pages use |
| ----------------- | ---------------------------------------------------------------------------------- | ---------------------- | -------------------- |
| `Bar`             | `menu`, `stage`, `home` (3 booleans)                                               | 8                      | 2                    |
| `Banner`          | `evening`, `lede`, `kicker`, `eveningKicker`, `up`, `emblem`, `turns` (7 optional) | 128                    | found by Task 5      |
| `Entry`           | 12 optional props, `single` and `nested` both booleans, two slots                  | thousands              | found by Task 5      |
| `CardGrid`        | `variant` × `lead`                                                                 | 4                      | 2                    |
| `OccasionCard`    | `variant` (3) × `motion` (2)                                                       | 6                      | found by Task 5      |
| `GuideHadithPage` | `previous`, `next` (optional)                                                      | 4                      | 3                    |

Some of these shapes render wrongly today, with no error:

- `Entry` with a `name` and no `heading` drops the name. The template renders the name only inside `Heading`.
- `Entry` with `single` drops its `actions` slot even when a caller fills it.
- `Bar` with both `stage` and `home` is legal, and no one has seen it.
- `Banner` with `eveningKicker` and no `kicker` is legal, and means nothing.

### Gap 3: parents restyle children through `class`

`Button`, `Icon`, `Mark`, and `Emblem` take a `class` prop. **28 call sites** pass one, and the parent's stylesheet then styles the child (`<Button variant="icon" class="bar__search">` is styled by `bar.css`). `Button` also takes `[attribute: string]: unknown`, so any attribute, `style` included, type-checks. Four custom properties are set from outside as a second channel: `--icon-size` (14 sites), `--ring-inset` (14), `--ring-offset` (13), `--ring-color` (8).

One pattern repeats by hand five times: the idle, done, and failed icons of a copy or share or save button (`Dhikr`, `Hadith`, `DhikrActions` twice, `PosterMenu`). It is a component that does not exist yet.

### What does not apply

The owner's example lists empty, loading, error, disabled, and overflow for a card. A static site has fewer states, and the plan does not invent them:

- **Loading** exists only in search (the index arrives) and the poster menu (the file arrives on iOS). Nothing else loads.
- **Error** exists in copy, share, and save (`data-copied="failed"`) and in search with no results. Content errors fail the build, not the page.
- **Empty** exists in search (no query, no history) and in nothing else: an occasion always has adhkar, and a test holds it.
- **Disabled** exists in one place: «داكن» when «للطباعة» is chosen.
- **Overflow** exists everywhere text does: long titles (over 24 letters), long adhkar, the group index row, and every width down to 390.

Each board in the canvas lists the states its component has, and only those.

### The inventory

Today's components, their implicit states, and the target API. "Runtime" means a state an attribute or a pseudo-class sets after render.

| Component                                                         | Today                                      | Implicit or undefined                                                       | Target                                                                                                                                                             |
| ----------------------------------------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Icon`                                                            | `name`, `class`                            | size set from outside by `--icon-size`; 18 callers pass a class             | `name`, `size: 'text' \| 'control' \| 'large'`. No `class`                                                                                                         |
| `Mark`, `Emblem`                                                  | `inks` or `motion`, `class`                | parent sizes and places them                                                | Same variants, no `class`. Runtime: `data-shown`                                                                                                                   |
| `Button`                                                          | 4 variants, `href`, `class`, any attribute | icon button without a label type-checks                                     | Union on `variant`; `icon` requires `label` and `icon`. `href` picks the element. No `class`                                                                       |
| (new) `StatusButton`                                              | five hand copies                           | three icons and three labels per copy                                       | `action: 'copy' \| 'share' \| 'save'`. Runtime: `data-copied` idle, yes, failed                                                                                    |
| `Badge`                                                           | `label \| count`                           | none                                                                        | Keep                                                                                                                                                               |
| `Takhrij`, `SkipLink`, `ThemeToggle`, `Closing`, `Hero`           | small                                      | `ThemeToggle` restyles a `Button` by class                                  | Built from primitives. Runtime: `aria-pressed`                                                                                                                     |
| `WirdSwitch`                                                      | none                                       | form set by `data-wird` on `<html>`                                         | Runtime: `data-wird` s, m; no-script cell                                                                                                                          |
| `Entry`                                                           | 12 optional props, 2 booleans, 2 slots     | see Gap 2                                                                   | Union on `where: 'list' \| 'page' \| 'choice'`, then content props grouped into `labels` (name, lead, how, rawi) typed as one object. Runtime: `[open]`, `:target` |
| `Dhikr`, `Hadith`                                                 | data plus flags                            | pass flags through to `Entry`                                               | Take `where` and pass it through                                                                                                                                   |
| `Surah`, `Phrase`, `VariantText`                                  | text parts                                 | `rest` optional means folded                                                | `Surah` union on `fold: 'none' \| 'rest'`. Runtime: `[open]`, `data-wird`                                                                                          |
| `EntryList`, `Group`, `GroupIndex`, `Choices`                     | lists                                      | `Group` `title` optional changes the list variant                           | Keep variants; `GroupIndex` gets an overflow cell                                                                                                                  |
| `OccasionCard`, `CardGrid`, `Related`                             | variants                                   | `lead` with `compact`                                                       | `CardGrid` union: `featured` (with `lead`) or `compact` (no `lead`)                                                                                                |
| `Bar`                                                             | 3 booleans                                 | 6 shapes no page uses                                                       | `where: 'home' \| 'section'`                                                                                                                                       |
| `Banner`                                                          | 7 optional                                 | 128 shapes                                                                  | Union on `where: 'section' \| 'dhikr' \| 'guide'`, each with its own required fields. Runtime: scroll-driven corners                                               |
| `Neighbours`                                                      | `links` array                              | 0, 1, or 2 links                                                            | Union: `previous`, `next`, or both                                                                                                                                 |
| `PageTools`, `SiteFooter`, `ReadingProgress`, `DhikrActions`      | few props                                  | `DhikrActions` repeats the status icons                                     | Use `StatusButton`                                                                                                                                                 |
| `SectionMenu`, `PosterMenu`                                       | none or `posters`                          | open, expanded, dragging, disabled row                                      | Runtime: `[open]`, `data-size`, `data-dragging`, `aria-checked`, `:disabled`                                                                                       |
| `Search`, `SearchField`, `SearchHead`, `SearchRow`, `SearchSheet` | template plus module                       | empty, history, results, none, loading are built by `src/scripts/search.ts` | Board drives the real module with fixed queries                                                                                                                    |
| `GuidePage`, `GuideHadithPage`                                    | page shells in `components/`               | `previous` and `next` optional                                              | Treat as templates. Board shows the four neighbour cases                                                                                                           |

## 2. Prior art and the decision

### Effect UI: borrow the ideas, do not adopt it

[Effect UI](https://ui.effect.website/article.md) (public preview since 2026-11-26) is a client-side framework on the Elm Architecture: each component has a Model, Messages, a pure `update`, and a `view`. It ships a 52-module headless kit, DevTools, and `Story` and `Scene` tests.

Wirdy should not adopt it:

- It is a client runtime: 52.8 kB compressed in its own benchmark, against 2.5 kB for plain JavaScript. Wirdy ships no client framework, and its client state is a few attributes.
- It is not on npm. Builds come from `pkg.pr.new` snapshots, and the authors call it experimental.
- It does not solve the problem at hand. Its views style with plain class strings (`h.div.class("counter")`), and its kit is headless: it leaves visual variants to the app. Its rigor is about state transitions, and Wirdy's visual states are not transitions.

Wirdy should borrow three of its ideas:

1. **State is a Schema.** Effect UI types each Model with `Schema`. Here each component's props become an Effect `Schema`, so the set of valid shapes is data, not a TypeScript interface the tools cannot walk.
2. **`given` a state, render it.** A `Story` test starts from a state you supply. A board cell is the same thing: a named props value and its runtime attributes, rendered alone.
3. **Generate the states, do not list them.** `Story.check` generates Message sequences from Schemas. Here the matrix comes from the props Schema: every literal union and every optional field is enumerated, and Effect's `Arbitrary` module generates string content for a property test. A matrix too large to review is a sign the component is too open, and the test refuses it.

### The other approaches

| Approach                                                                                   | What it gives                                                                           | Fit here                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CVA, Tailwind Variants                                                                     | A typed `variants` map and compound variants, with slots in Tailwind Variants           | Its value is merging utility classes. Wirdy's variants map one to one to BEM modifiers, and Astro's `class:list` already does that at build time. No dependency needed                                                                                                                                                                                  |
| vanilla-extract recipes, Panda                                                             | Typed variants compiled to CSS                                                          | A build plugin and a second way to write CSS beside plain stylesheets and `stylelint`. Too much for the gain                                                                                                                                                                                                                                            |
| State machines (XState)                                                                    | Explicit transitions                                                                    | The runtime states are few and flat (idle, done, failed; open, closed). A union of attribute values says it all                                                                                                                                                                                                                                         |
| Slots                                                                                      | Composition without props                                                               | Astro has named slots. But Astro does not type them, so a slot cannot make a combination impossible. Rule: structure is props, free text is the default slot                                                                                                                                                                                            |
| [Braid](https://seek-oss.github.io/braid-design-system/guides/development-workflow) (SEEK) | `Box`, `Stack`, `Text` primitives; high-level components take no `className` or `style` | The closest model, and the source of the "no `class`" rule. Its `Box` takes any token prop at the call site. That is still styling at the point of use, so this plan has no `Box`                                                                                                                                                                       |
| [Every Layout](https://every-layout.dev)                                                   | Stack, Cluster, Sidebar as CSS primitives                                               | Plain CSS, fits a static site. `Stack` follows it                                                                                                                                                                                                                                                                                                       |
| Storybook                                                                                  | A component catalog                                                                     | Needs a renderer for Astro components and a large dev tree. Astro's container API and a dev route render the real components with the real CSS for less. From Storybook, borrow its [pseudo-states](https://storybook.js.org/addons/storybook-addon-pseudo-states) trick: copy each `:hover` rule to a class selector so a static frame shows the hover |

**Decision:** Effect `Schema` for props, `class:list` for variants, a small closed set of primitives, and an Astro dev route for the canvas.

## 3. The hierarchy

### Layer 1: tokens (`src/styles/tokens.css`)

No change to the atomic tokens. Add no composite token: a role is a primitive's variant, not a custom property, because CSS has no mixins.

### Layer 2: primitives (`src/components/`, prefix-free)

Five primitives, closed. Adding a sixth needs an owner decision and an [`exceptions.md`](../../exceptions.md) entry. Only a primitive's stylesheet may set the properties it owns.

| Primitive | Owns                                                                    | Props                                                                                                                                          |
| --------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `Text`    | `font-*`, `line-height`, `letter-spacing`, `color` of text              | `variant` (the roles below), `ink` (only the inks that variant allows), `as` (only the elements that variant allows)                           |
| `Stack`   | `gap`, flow direction, alignment                                        | `as`, `gap: 'tight' \| 'snug' \| 'base' \| 'loose' \| 'section'` (space 1, 2, 3, 4, 6), `axis: 'block' \| 'inline'`, `wrap` only with `inline` |
| `Surface` | `background`, `border-radius`, `box-shadow`, the forced-colors hairline | `as`, `kind: 'paper' \| 'panel' \| 'card' \| 'sheet' \| 'tone'`, `tone` (a `ToneColor`, only with `kind: 'tone'`)                              |
| `Control` | `data-hover` feedback, the focus ring, the press                        | `as: 'a' \| 'button' \| 'summary'`, `feedback: 'fill' \| 'lift' \| 'tone' \| 'line' \| 'dim' \| 'self'`, `ring: 'outside' \| 'inside'`         |
| `Icon`    | icon size and stroke                                                    | `name`, `size`                                                                                                                                 |

`Mark` and `Emblem` stay drawings, not primitives: they have no variants a caller styles.

**Text roles.** The census maps 38 combinations onto about twelve roles, taken from the card label table and the census. The exact list comes out of Task 6, where each current combination is mapped and every merge is a visual change shown on the canvas for the owner to accept:

`display`, `title`, `heading`, `reading`, `body`, `row`, `label`, `note`, `control`, `caption`, `field`, `fine`.

Each role fixes size, weight, line height, and the default ink, and lists the inks it allows. `label` allows `muted` and `tone`, so a count is `<Text variant="label" ink="tone">`, and `<Text variant="label" ink="faint">` fails `astro check`.

### Layer 3: composites (`src/components/`)

Every other component. A composite's stylesheet keeps layout only: `display`, `grid-*`, `position`, `inset-*`, `margin-*` and `padding-*` from tokens, sizes in `rem` where `stylelint` allows them today, and animation. It sets no type, color, surface, gap, or press feedback: it uses a primitive.

### Layer 4: templates (`src/layouts/`, the two guide pages)

Unchanged in role. They compose composites and set the page `tone`.

## 4. Conventions for props and states

1. **Props are a Schema.** `Name.states.ts` exports `nameProps` (the Schema) and `NameProps` (its type). The `.astro` file declares `type Props = NameProps`.
2. **A discriminant, not booleans.** A prop that changes the layout is a literal union named for what it chooses (`where`, `variant`, `fold`). A visual boolean is refused by a test. A boolean that is data (`aria-pressed` starting value) is allowed and named as data.
3. **Fields belong to their case.** When one case needs a field another must not have, the Schema is a union of structs on the discriminant, so the field is required in one case and absent in the other.
4. **No `class`, no `style`.** No component accepts `class`, `class:list`, or `style`. Attributes pass through as `Omit<HTMLAttributes<'button'>, 'class' | 'class:list' | 'style'>`, which still allows `aria-*` and `data-*` for scripts. The one sanctioned custom property is `--tone`, set by `Surface` and `Paper` from a typed `tone` prop.
5. **Structure is props, free text is a slot.** Astro does not type slots, so a slot never decides layout. The default slot carries text or a child list. A named slot is allowed only when its presence does not change the parent's layout.
6. **Runtime states are attributes with typed values.** Each board lists them: the element, the attribute, and its values (`data-copied: 'idle' | 'yes' | 'failed'`). CSS selects only those values. A test reads every attribute selector in the CSS and refuses one no board lists.
7. **Every case has a cell.** The board is generated from the Schema (Task 3), so a new variant appears on the canvas without anyone adding it.
8. **A small matrix.** A board has at most 48 cells per width and mode. A component over it is split, or its axes are made dependent.

## 5. Enforcement

| Rule                                                                | Tool                                                                                                                                                                                        | Where                            |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| No `class` or `style` on a component                                | `astro check` (the Props type has no such field and no index signature)                                                                                                                     | every `.astro`                   |
| Undefined combinations                                              | `astro check` (union Schemas)                                                                                                                                                               | every call site                  |
| Typography, color, surfaces, gaps, feedback only in their primitive | `stylelint` `overrides` with `property-disallowed-list` per file group                                                                                                                      | `src/styles/components/*.css`    |
| Migration only shrinks                                              | `src/styles/legacy.json` lists the stylesheets not yet migrated, and a git guard refuses a commit that adds a line, as `scripts/check/pending-list.ts` does for `verification/pending.json` | pre-commit                       |
| Every component has a board, every board renders                    | Vitest, Astro container API                                                                                                                                                                 | `src/components/boards.test.ts`  |
| Matrix size cap, no visual booleans                                 | Vitest                                                                                                                                                                                      | same                             |
| Every state attribute in CSS is on a board                          | Vitest                                                                                                                                                                                      | `src/styles/styles.test.ts`      |
| Each text role is the only way to set type                          | Vitest census: the type combinations in the CSS equal the `Text` variants                                                                                                                   | `src/styles/styles.test.ts`      |
| Visual regression                                                   | `bun run drift` and `drift:check` on the canvas boards, two engines, four widths, two modes, plus the 73 page states                                                                        | `.drift/` (not in git, as today) |
| No canvas in production                                             | build test: no `/canvas` path in `dist/`                                                                                                                                                    | `src/build.test.ts`              |

## 6. Migration

Canvas first, so every later change is visible before and after. Then primitives. Then composites, leaves before parents, one component per commit. A component is done when its stylesheet leaves `legacy.json`.

**Per-component recipe** (every task in Phase C follows it):

1. Write `Name.states.ts`: the props Schema as the component is used today, narrowed to the shapes the pages use (Gap 2), and its runtime states.
2. Run `bun run test`: `boards.test.ts` renders the new board, and `astro check` shows each call site that now fails. Fix each call site.
3. Replace the component's type, color, surface, gap, and feedback rules with primitives. Remove its stylesheet from `legacy.json`.
4. Run `bun run drift:check --only <name>` and the canvas. Each changed pixel is either the same (accept) or a merged text role (show the owner).
5. Run `bun run ci`. Commit `refactor: build <Name> from primitives, with its states typed` (or `feat:` when the look changes).

**Order:**

- Phase A (no visual change): canvas, tokens board, board contract, a board for each of the 40 components as they are today. The as-is boards are the audit made executable, and the first drift baseline.
- Phase B (primitives): `Text`, `Stack`, `Surface`, `Control`, `Icon` sizes, `StatusButton`, and the `stylelint` rules with `legacy.json` holding all 36 component stylesheets.
- Phase C (composites): `Button`, `Badge`, `Takhrij`, `SkipLink`, `ThemeToggle`, `Closing`, `Hero`, `WirdSwitch`; then `Phrase`, `VariantText`, `Surah`, `Entry`, `Dhikr`, `Hadith`, `EntryList`, `Choices`, `Group`, `GroupIndex`; then `OccasionCard`, `CardGrid`, `Related`, `Banner`, `Bar`, `Neighbours`, `PageTools`, `DhikrActions`, `SiteFooter`, `ReadingProgress`; then `SectionMenu`, `PosterMenu`, `SearchField`, `SearchRow`, `SearchHead`, `Search`, `SearchSheet`; then `GuidePage`, `GuideHadithPage`.
- Phase D (lock): `legacy.json` is empty and deleted, with its guard. [`design-system.md`](../../design-system.md) describes the four layers.

---

## 7. Deliverable 2: the canvas

`bun run canvas` serves it at `http://localhost:4401`, beside the gallery at `4400`. Each links to the other.

**How it runs.** An Astro integration, `src/canvas/integration.ts`, injects the canvas routes when `WIRDY_CANVAS=1`. `bun run canvas` runs `astro dev --port 4401` with it set. The production build never sets it, and the build test proves `dist/` holds no canvas page. The canvas renders the real components with the real stylesheets, so it cannot drift from the site.

**What it shows.**

- **The board.** One page, a Figma-like surface that pans and zooms (CSS `transform`, a small dev script). Frames sit in four columns: Tokens, Primitives, Composites, Templates. A side list jumps to any frame. A bar sets the mode (light, dark by device, dark by choice), forced colors, and the width.
- **Tokens.** Every color by role, by day and night, with each text-on-fill contrast ratio. The tone of every occasion and guide at both depths. The type scale, set in Arabic in both faces. Spacing as rulers. Corners, lines, rings, shadows, opacities. Each duration and easing, with a button that plays it.
- **Primitives.** Every `Text` role with each allowed ink and element. Every `Stack` gap and axis. Every `Surface` kind on paper and on a tone. Every `Control` feedback in rest, hover, focus, press, and disabled where defined.
- **Composites.** Each component's generated matrix: rows are the Schema's cases, columns are the interaction states its `Control`s declare, then its runtime states (copied yes and failed, open, evening, expanded, dragging, no script). Hover, focus, and press show statically through the pseudo-state copy of each rule. Each frame is an iframe at a chosen width (390, 820, 1180, 1440, as drift), so media queries apply, with a handle to drag the width for overflow.
- **Content.** Real entries picked by shape from the collections: the shortest and longest dhikr, a قرآن, one with phrases, a choice, one with an evening form, one with a فضل, a hadith with a narrator, the longest title. No text is written for the canvas.
- **Motion.** A replay button per frame resets `data-shown` and `[open]` so emblem entrances, chevrons, and sheets run again. A frame can switch to live mode, where the real inline script runs.
- **Problems in place.** Each cell runs the drift census in the page and marks a value that resolves to no token, a class with no rule, and two cells that render the same pixels (a variant that does nothing).

---

## 8. Tasks

Phase A in full. Phases B to D as tasks with their interfaces; each Phase C component follows the recipe in section 6.

### Task 1: Canvas route and server

**Files:**

- Create: `src/canvas/integration.ts`, `src/canvas/pages/index.astro`
- Modify: `astro.config.ts`, `package.json` (`canvas` script), `src/build.test.ts`, `docs/development.md`, `docs/exceptions.md`, `docs/naming.md` (the `src/canvas/` folder), `AGENTS.md` (layout)

**Interfaces:**

- Produces: `canvas(): AstroIntegration`, which calls `injectRoute` for `/canvas/` and `/canvas/frame/[board]/` when `process.env.WIRDY_CANVAS === '1'`.

- [ ] **Step 1:** In `src/build.test.ts`, add `it('ships no canvas page')`: no file under `dist/canvas/`, and no `href` that starts with `/canvas` in any page. Run `bun run test:build`. Expected: PASS (nothing exists yet), and it stays the guard.
- [ ] **Step 2:** Write the integration and an index page that lists nothing yet. Add `"canvas": "WIRDY_CANVAS=1 astro dev --port 4401"`.
- [ ] **Step 3:** Run `bun run canvas` and open `http://localhost:4401/canvas/`. Expected: the empty board with the site's fonts and tokens. Run `bun run test:build`. Expected: PASS.
- [ ] **Step 4:** Add the [`exceptions.md`](../../exceptions.md) entry (a dev route by an env flag, the ordinary way being Storybook), the command to `development.md`, the folder to `naming.md` and `AGENTS.md`. Run `bun run ci`. Commit `feat: serve a design system canvas in dev at localhost:4401`.

### Task 2: Tokens board

**Files:** Create `src/canvas/tokens.ts`, `src/canvas/tokens.test.ts`, `src/canvas/pages/frame.astro`. Modify `src/canvas/pages/index.astro`.

**Interfaces:**

- Consumes: the token reader in `src/lib/palette.ts`.
- Produces: `tokensOf(css: string): ReadonlyArray<Token>`, with `Token = { name: string; group: 'color' | 'tone' | 'font' | 'text' | 'leading' | 'space' | 'size' | 'radius' | 'border' | 'ring' | 'opacity' | 'shadow' | 'motion'; light: string; dark: Option<string> }`.

- [ ] **Step 1:** Test `it('reads every token in tokens.css into one group')`: the count equals the number of `--` declarations in `:root`, and no token has no group. Test `it('reads the dark value of each color')`. Run: FAIL.
- [ ] **Step 2:** Implement `tokensOf`. Run: PASS.
- [ ] **Step 3:** Render the tokens frame. The mode switch sets `data-theme="dark"` for a saved choice and emulates the device for the other path (Review focus 5). Check both by eye at 390 and 1440.
- [ ] **Step 4:** `bun run ci`. Commit.

### Task 3: The board contract

**Files:** Create `src/lib/board.ts`, `src/lib/board.test.ts`.

**Interfaces:**

- Produces:
  - `type Interaction = 'rest' | 'hover' | 'focus' | 'press' | 'disabled'`
  - `type RuntimeState = { readonly selector: string; readonly attribute: string; readonly values: ReadonlyArray<string> }`
  - `type Board<S extends Schema.Top> = { readonly name: string; readonly props: S; readonly samples: Samples; readonly interactions: ReadonlyArray<Interaction>; readonly runtime: ReadonlyArray<RuntimeState>; readonly script: 'none' | 'inline' | 'search' }`
  - `cellsOf<S>(board: Board<S>): ReadonlyArray<Cell<S['Type']>>`, with `Cell<P> = { readonly name: string; readonly props: P }`
  - `MAX_CELLS = 48`
  - `boardProblems(board): ReadonlyArray<string>`

`cellsOf` walks the Schema's AST: a literal union gives each literal, a union of structs gives each member, an optional field gives absent and present, a boolean gives both, a string gives the samples named by its annotation (`{ sample: 'title' }`). It takes the product per member, not across members.

- [ ] **Step 1:** Tests, each on a small Schema written in the test:
  - `it('gives one cell per literal')`: `Schema.Literals(['a', 'b', 'c'])` field gives 3 cells.
  - `it('keeps a field inside its own case')`: a union of `{ place: 'page', title }` and `{ place: 'list' }` gives no `list` cell with a `title`.
  - `it('gives absent and present for an optional field')`.
  - `it('names each cell by its choices')`: `"place=list, fold=rest"`.
  - `it('refuses a board over 48 cells')`: `boardProblems` returns one sentence naming the count.
  - `it('refuses a visual boolean')`: a `Schema.Boolean` field with no `{ data: true }` annotation is a problem.
  - Run: FAIL.
- [ ] **Step 2:** Implement. Run: PASS. `bun run ci`. Commit.

### Task 4: Composite frames and the boards test

**Files:** Create `src/canvas/pages/board.astro`, `src/canvas/pseudo.ts`, `src/canvas/samples.ts`, `src/components/boards.test.ts`. Modify `scripts/drift/states.ts`.

**Interfaces:**

- Consumes: `Board`, `cellsOf` (Task 3); `readAdhkar` and the guide readers in `src/lib/`.
- Produces: `samplesOf(entries): Samples` (the shortest, longest, quran, phrases, choice, evening, fadl, hadith, and longest title, each from real content); `BOARDS` in `src/components/boards.ts`, the list of every board; the drift states `canvas/<board>`.

- [ ] **Step 1:** In `boards.test.ts`: `it('has a board for every component')` (each `src/components/*.astro` has a `*.states.ts` in `BOARDS`); `it.each(BOARDS)('renders every cell of %s')` with the container API, and no cell renders an empty root; `it.each(BOARDS)('renders the no-script cell of %s')` for each board with runtime states (Review focus 3). Run: FAIL.
- [ ] **Step 2:** `pseudo.ts`: on load, copy each rule that has `:hover`, `:focus-visible`, or `:active` to a rule that matches `[data-force~="hover"]`, `focus`, or `press` on the cell, unwrapping `@media (hover: hover)` for the copy only. Dev only, loaded only by canvas pages.
- [ ] **Step 3:** Render each board: rows from `cellsOf`, columns from `interactions` then `runtime` values, each frame an iframe at the chosen width with `dir="rtl"`.
- [ ] **Step 4:** Add a drift state per board in `states.ts`, built with `WIRDY_CANVAS=1` into a separate out dir.
- [ ] **Step 5:** `bun run ci`. Commit.

### Task 5: As-is boards for all 40 components

One commit per family (drawings and small parts, entry, cards and page parts, sheets and search, templates). Each `*.states.ts` types today's props as a Schema without narrowing them, so `cellsOf` shows today's full surface, undefined shapes included. Boards over 48 cells are allowed here by a `legacy: true` flag that Phase C removes.

- [ ] **Step 1:** Write the boards. Run `bun run test`. Expected: PASS.
- [ ] **Step 2:** `bun run drift`. This is the baseline for every later diff. Review the canvas with the owner: each undefined shape it shows becomes a line in that component's Phase C task.
- [ ] **Step 3:** `bun run ci`. Commit.

### Task 6: `Text`

**Files:** Create `src/components/Text.astro`, `Text.states.ts`, `src/styles/components/text.css`. Modify `src/styles/styles.test.ts`, `src/styles/index.css`, `docs/design-system.md`.

**Interfaces:** Produces `textProps`, a union on `variant` of the twelve roles, each with its own `ink` and `as` literals; `TextProps`.

- [ ] **Step 1:** In `styles.test.ts`: `it('maps every type combination in the CSS to a text role')`, reading the census of Gap 1 and a table `ROLE_OF` in the test from combination to role. Run: FAIL on each combination with no role.
- [ ] **Step 2:** Build `Text` and fill `ROLE_OF`. Each merge of two combinations into one role is listed in the commit message and shown on the canvas.
- [ ] **Step 3:** `it('sets type only in text.css and base.css')` joins after Phase C, through `legacy.json` (Task 11).
- [ ] **Step 4:** `bun run ci`. Commit.

### Task 7: `Text` semantics

- [ ] **Step 1:** In `boards.test.ts`, `it.each(BOARDS)('keeps valid HTML in every cell of %s')`: no block element inside `<p>`, `<dt>`, `<summary>`, or a heading; only `<li>` in `<ol>` and `<ul>` (Review focus 4). Run, fix, commit.

### Task 8: `Stack`

Props `as`, `gap`, `axis`, `wrap` (only with `axis: 'inline'`). Stylesheet owns `gap`, `flex-*`, `align-*`, `justify-*`. Test: the board has one cell per gap and axis, under 48.

### Task 9: `Surface`

Props `as`, `kind`, `tone` (only with `kind: 'tone'`). Stylesheet owns `background*`, `border-radius`, `box-shadow`, and the forced-colors hairline. Test: `it('draws a hairline in forced colors for every kind with a fill')` in `styles.test.ts` (Review focus 2). The canvas gets a forced-colors toggle (Chromium emulation in drift).

### Task 10: `Control`, `Icon` sizes, and `StatusButton`

`Control` takes `as`, `feedback`, `ring`, and passes the omitted HTML attributes. It replaces `data-hover` and the four outside custom properties. `Icon` takes `size`, and `Icon`, `Mark`, and `Emblem` lose `class`. `StatusButton` takes `action` and replaces the five hand copies. Test: `it('gives every control one feedback')`, and the existing `styles.test.ts` contrast checks on `fill`, `tone`, and `dim` stay green.

### Task 11: The lint rules and the guard

**Files:** Modify `.stylelintrc.json`, `src/styles/styles.test.ts`. Create `src/styles/legacy.json`, `scripts/check/legacy-list.ts`, `scripts/check/legacy-list.test.ts`. Modify `.githooks/pre-commit`, `docs/design-system.md`, `docs/development.md`.

- [ ] **Step 1:** In `styles.test.ts`, prove each refusal on a sample stylesheet, as the file does for the raw values: `font-size` in a composite, `background` in a composite, `gap` in a composite. Run: FAIL.
- [ ] **Step 2:** Add `overrides` in `.stylelintrc.json`: the primitive files may set their properties, composite files may not, and files in `legacy.json` keep today's rules. Run: PASS.
- [ ] **Step 3:** `legacy-list.test.ts`, in a temporary repository as `pending-list.test.ts` does: `it('refuses a commit that adds a stylesheet to the legacy list')`, `it('allows a commit that removes one')`. Run: FAIL. Implement. Run: PASS.
- [ ] **Step 4:** `bun run ci`. Commit.

### Tasks 12 to 48: one per component, in the Phase C order

Each follows the recipe. Each removes its stylesheet from `legacy.json`, removes `legacy: true` from its board, and fixes the problems Task 5 found for it. The entry family task also replaces `Entry`'s `single` and `nested` with `where`, and makes a `name` without a `heading` impossible. The `Bar` task replaces its three booleans with `where`. The `Banner` task makes `eveningKicker` require `kicker`.

### Task 49: Lock

Delete `legacy.json` and its guard. Rewrite [`design-system.md`](../../design-system.md) around the four layers and the conventions in section 4. `bun run ci`, `bun run drift:check` with no change. Commit.

---

## 9. Decisions for the owner

1. **No `Box`.** This plan has five closed primitives and no free `Box` with token props (as Braid and Chakra have), because a `Box` moves ad hoc styling into props. Agree?
2. **Props as Effect `Schema`.** It lets the canvas generate every case and lets a test cap the matrix. The cost is a `*.states.ts` file beside each of the 40 components. Agree, or keep TypeScript interfaces and list the cells by hand?
3. **Merged text roles change pixels.** About 38 combinations become about 12 roles, so some labels move by one weight or one ink step. Review each merge on the canvas (planned), or keep every current combination as its own role first and merge later?
4. **Scope.** All 40 components (Tasks 12 to 48), or stop after Phase B plus the five components with undefined shapes (`Entry`, `Bar`, `Banner`, `CardGrid`, `Neighbours`)?
