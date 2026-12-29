# inoTives Design Direction

The site reads as a **research notebook**: dark, quiet, text first, built around notes, series, projects, research reports and playground mocks. It should feel like a working notebook kept over time, not a product landing page.

It started from a field-manual reference (uppercase mono headings, cyan everywhere). The current design moved away from that: sentence-case condensed headings, a serif reading face, and cyan held back for interaction only. This file describes the site as built; the source of truth for values is `src/index.css`.

## Principles

- Text, structure and scanability before decoration.
- Sections are separated by thin rules and spacing, not boxed in cards.
- Colour carries meaning: cyan is interaction, amber is "new or selected". Everything else is ink on dark.
- 3D is used where it shows the data (publishing history, series, projects, about), never as background decoration, and every scene has a flat fallback.
- Compact enough for repeated use; metadata (dates, counts) stays visible, not hidden in hover states.

## Tokens

All tokens live in `:root` in `src/index.css`. Use them; don't add literal colours in components.

```css
:root {
  --font-brand: "VT323", "Source Code Pro", ui-monospace, monospace;      /* wordmark only */
  --font-head: "IBM Plex Sans Condensed", "Arial Narrow", system-ui, sans-serif; /* UI + headings */
  --font-read: "Source Serif 4", Georgia, "Times New Roman", serif;        /* long-form reading */
  --font-mono: "Source Code Pro", ui-monospace, Consolas, monospace;      /* code, toggles */

  --bg: #15171b;     /* page */
  --raise: #1d2026;  /* inputs, cards that need a surface, drawer */
  --line: #2b2f37;   /* every rule and border */
  --ink: #e4e1d8;    /* warm off-white text */
  --ink-2: #b8b5ac;  /* secondary text, hover borders */
  --fog: #8b9099;    /* metadata, labels, placeholders */
  --signal: #1fefd7; /* links, focus, active state only */
  --amber: #f6c453;  /* new or selected items, role dates, blockquote rule */
}
```

- Fonts load from Google Fonts at the top of `index.css`.
- Radius: **3px** on controls, tags, records and panels (2-4px at most). No pills, no soft cards.
- Styling is written as component classes in `index.css`. Tailwind is installed (plus `@tailwindcss/typography`) but utility classes are rare in JSX; keep it that way rather than mixing systems.

## Typography

- **Wordmark**: VT323, used only for the `inoTives` brand in the header and the Home hero. Nowhere else.
- **Page and article titles**: Plex Condensed 600, sentence case, `clamp()` sized (2.2-3.2rem pages, 2-3rem articles), tight line-height, `text-wrap: balance`.
- **Section titles**: Plex Condensed 600, 1.5rem, ink colour (not cyan).
- **Labels and metadata**: Plex Condensed, `--fog`, ~0.9rem, tabular numerals for dates and counts. Not uppercase.
- **Deks, section copy, record copy, prose**: Source Serif 4. Prose is 1.12rem / 1.68 line-height at 68ch; article standfirsts are italic serif.
- **Code and toggles**: Source Code Pro.
- Hierarchy comes from size, weight 600 and spacing; avoid bold as the default signal.

## Layout

- Content width **1120px** (`.site-main`, header and footer share it), padding 48px 32px on desktop.
- Reading column **68ch**; article pages pair it with a **230px** sticky table of contents.
- Header: sticky, **60px** (56px on mobile), translucent `--bg` with blur and a bottom rule.
- Page scaffold: `.page-stack` with 56px gaps; consecutive `.manual-section`s are split by a top rule.
- Section pattern: `.section-head` (title left, text link right, e.g. "All 214 notes"), optional serif `.section-copy`, then a list, grid or prose.
- Avoid nested cards. Lists are rows divided by rules (`.ledger`, `.project-card`, `.rail-item`).

## Shell

- **Nav** (`Navbar.jsx`): Notes, Series, Projects, Playground, About. Plain text links; active link turns cyan with a 2px cyan underline.
- **Mobile (<768px)**: nav links hide behind a square 40px menu button; a panel slides in from the right (`min(78vw, 300px)`), translucent with blur over a dimmed page. Active row gets a cyan left border. Transitions switch off under `prefers-reduced-motion`.
- **Footer**: one line in `--fog`, three.js credit and a link to the current release (`package.json` version).

## Components

### Records and lists

- `.record`: 1px `--line` border, 3px radius, 18px padding, no fill. Hover turns the border `--ink-2` and the title cyan. No scale, no shadow.
- `.ledger`: the notes list. Each row is a date column (4.6rem) plus title and dek, rows split by rules. `PostCard.jsx` renders it.
- `.rail-item`: compact link rows in the Home side rail (bold name, fog note).

### Tags, filters and inputs

- `.tag`: bordered 3px chip, `--ink-2` text; clickable tags are `<button>`s. Active tag gets a cyan border and text. Counts sit inside in `--fog`.
- `.topic-button`: the larger filter chips on the Notes index.
- `.input`: `--raise` fill, `--line` border, cyan border on focus, max 420px.

### Links and focus

- Links are cyan, no underline until hover (3px offset).
- `:focus-visible` is a 2px cyan outline with 3px offset everywhere. Never remove it.
- Text selection is cyan on `--bg`.

### Publishing heatmap

`PublishingHeatmap.jsx` on Home: a contribution-style map of notes per day with a 2D/3D toggle (remembered in `localStorage`) and year blocks (`YearBlocks.jsx`): one per year with its note total, oldest first, tinted by share of the busiest year; picking one shows that year. The 3D view (`Heatmap3D.jsx`) falls back to 2D when WebGL is missing, and the 3D button is disabled with a title saying why. Selected days are amber.

### Contribution map and pagination

Report archives use a bordered contribution map of available report dates and a centred `.pagination` row under a rule.

## Pages

- **Home** (`/`): VT323 wordmark with the pixel logo and a serif dek, a hero stat ("N notes since …"), the publishing heatmap, then a two-column split: latest 7 notes as a ledger, and a 300px rail with Series, Projects and "Also here" links.
- **Notes** (`/notes`): topic filter chips, tag filters and search over the ledger.
- **Note** (`/notes/:slug`): breadcrumbs, title, italic serif standfirst (from `summary`), meta row, prose with sticky "On this page" TOC beside it (stacks above on narrow screens), previous/next note links at the end. Content is markdown from `content/posts`, indexed at build time.
- **Series** (`/series`, `/series/:slug`): the `/series` index opens with a 3D bookshelf (`SeriesShelf.jsx`): one bound volume per series, thickness by note count, one page per note with the newest page amber and the title on the spine. Books slide onto the shelf once on load, a hovered book slides out, a hovered page lifts and shows its note; clicking a page opens the note and a spine opens the series. Without WebGL it falls back to a flat CSS shelf of spines. A single series page keeps the block-chain model (`SeriesModel.jsx`), one block per note, highlighting the note under the pointer in the list. The index follows the shelf with a two-column grid of `.record` cards, most notes first: title and note count, serif description, small year blocks with the series' total per year, a per-series publishing heatmap for one year (one column per week on a timeline shared by all cards, latest note's day in amber; the year blocks above the grid switch every card), then the latest note and the first note to start with. Series metadata is `SERIES_META` in `src/utils/series.js`.
- **Projects** (`/projects`): "Building now" as project cards with a 240px 3D emblem (`ProjectEmblems.jsx`, one shared fixed canvas drawing into each emblem box) and a numbered three-step "how it works"; a project with a `site` also links to it, and kq's emblem plays her own sprite sheet; then "Teaching", "Earlier projects" as a quiet list, and "Research reports". Data is in `src/data/projects.js`.
- **Research report archives**: `/projects/research-stocks-pre-open-price` (alias `…-pro-open-price`), `/projects/research-stocks-weekly-summary`, `/projects/researches-adhoc`. Each explains the workflow, links methodology notes, shows the contribution map, and lists dated reports linking to the static HTML.
- **Playground** (`/playground`): search plus a two-column grid of mock cards with 2:1 preview images, listed from `src/data/playground.js`. Mocks themselves follow `scripts/mocks/template/README.md`, not this file.
- **About** (`/about`): tabs in `?tab=` (About me, Resume, Personalities). "About me" is a 64ch text column scrolling past a sticky WebGL scene (`AboutScene.jsx`) that re-forms per section; role dates under headings are amber. `/resume` and `/portfolio` redirect here.
- **Resume** (`/about?tab=resume`): markdown-backed, with a side rail; `Export PDF` uses browser print.
- **Certification guides** (`/certification-guides`): not in the nav, linked from Home's "Also here".

## 3D scenes

- three.js loads from jsDelivr at runtime through `loadThree()` in `src/utils/three.js`, so only pages with a scene download it, once per visit.
- Every scene needs a non-WebGL fallback (flat view, panel or caption) and must not block reading the page.
- Scenes use the same palette: `--signal` and `--amber` as the only accents on dark.

## Reports pipeline

- Static report HTML lives in `public/reports/stocks/daily/` (`YYYY-MM-DD-pre-market-summary.html`), `public/reports/stocks/weekly/` and `public/reports/researches/`.
- `scripts/generate-content-index.js` scans those folders and writes report metadata into `src/generated/content-index.json`. `scripts/sync-static-reports.js` copies any reports left under `docs/reports` back into `public/reports` first, because the Vite build clears `docs/`.

## Responsive

- **≤900px**: two-column layouts collapse to one (Home split, article TOC, series hero, project cards, about scene, resume rail); grids drop to one column.
- **≤768px**: 56px header, 16px page padding, drawer nav, single-column record grids.
- **≤560px**: hero and ledger rows tighten; project emblems shrink.
- Tap targets at least 40px. Long titles wrap; never force horizontal scroll (the contribution map scrolls inside its own panel).

## Print

`@media print` swaps the tokens to a light palette (white page, dark ink, teal `#0f766e` for signal, dark amber `#92600a`), sets `color-scheme: light`, and hides the header, footer, About tabs, resume actions, timeline and rail. Resume export depends on this.

## Content tone

Plain, specific labels: "Latest notes", "All projects", "Building now", "Also here", "On this page". No promotional copy, oversized hero claims or feature explanations inside the UI. Copy in counts and dates beats adjectives.

## Runtime and CI

- Node 24 LTS; `.nvmrc` is the single source of truth, `package.json` `engines` matches, and GitHub Actions reads `node-version-file: .nvmrc`.
- `npm run dev` and `npm run build` both sync static reports and regenerate the content index first. Dev and preview serve on port 8551.
- Build output goes to `docs/`; `postbuild` copies `index.html` to `404.html` for the GitHub Pages SPA fallback.

## Do not

- Use VT323 anywhere except the wordmark.
- Use uppercase display headings or cyan headings; cyan is for links, focus and active state.
- Add gradient hero sections, pill buttons, drop shadows or hover scaling.
- Add colours outside the tokens, or a second accent beyond amber.
- Add a 3D scene without a fallback, or bundle three.js into the main build.
- Hide useful metadata in hover states.
