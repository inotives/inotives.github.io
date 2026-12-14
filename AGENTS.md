# AGENTS GUIDELINES

## Project Context

### User
- GitHub: inotives / inotives@gmail.com (personal account)
- SSH config: `github-personal` host alias for personal GitHub SSH key (~/.ssh/id_ed25519_inotives)
- Interests: crypto dashboards, real-time data from public APIs, portfolio/blog site
- Prefers practical, no-waste approach

### Project Stack
Site rebuilt in April 2026 from Python static generator to React 18 + Vite + Tailwind CSS.

- Content in `content/` (Obsidian vault) — posts and pages as markdown with YAML frontmatter
- Build: `npm run build` (prebuild generates content-index.json, then Vite bundles)
- Local dev/testing: `npm run dev` serves on http://localhost:8551 (set in `vite.config.js`; `npm run preview` uses the same port)
- Deploy: GitHub Actions workflow builds and deploys to GitHub Pages (source: GitHub Actions, not branch)
- Legacy freeboard dashboards in `public/dashboards/` served as-is
- `inotives_banks/` in `public/` — intentionally unlisted, accessible only by direct URL
- Git remote uses `github-personal` SSH host alias

### Preferences
- Do not add Co-Authored-By lines in commits

### Web Fetching
- `webfetch`/`websearch` are preferred for simple lookups but fail on paywalled/bot-protected sites (Bloomberg, Fortune, etc.)
- When they fail with 403/429, fall back to `playwright-cli open --browser=chromium` to load the page and extract content via `eval "document.body.innerText"`

---

## Writing Guidelines

### Article Notes Writing 

All articles notes should go in `content/posts/`. Filename format: `YYYY-MM-DD-<short-topic-title>.md`.

Required frontmatter fields:
```yaml
---
title: "Post Title"
date: YYYY-MM-DD
tags: [tag1, tag2, tag3]
summary: "One-paragraph description of the post."
---
```

Optional series fields for articles that belong to a series:
```yaml
series: building-ai-systems
series_order: 5
```
- When writing articles for a series, include the `series` field in frontmatter. This auto-populates the series listing page at `/series/<slug>`.
- Current series: `building-ai-systems`, `data-engineering`, `data-engineering-in-30-days`, `ai-engineer-with-claude`, `building-motherduck-warehouse`, `llm-model-labs`, `cryptocurrency-blockchain`. The list lives in `SERIES_META` in `src/utils/series.js`.
- `series_order` (optional number) orders posts in a series that share a date; higher means later. `llm-model-labs` numbers every new lab.
- To create a new series, add its slug, `title` and `description` to `SERIES_META` in `src/utils/series.js`. `SeriesPage.jsx` serves every series at `/series/<slug>`, so no new route or page component is needed.

- Use inline array format for tags: `[tag1, tag2]` (not multi-line YAML list)
- `summary` is the meta description, not `description`
- Do not include `status` or other extra fields
- Add a `## References` section at the end with links to relevant resources (GitHub repos, articles, docs, posts, etc.) mentioned in the post
- Link to other posts with `/notes/<slug>`, where the slug is the filename without `.md` (e.g. `/notes/2026-12-07-inkling-2-mini-looped-moe-mac-mini-m6`)
- After writing or updating an article note, always run `npm run build` to rebuild the site. The build regenerates `src/generated/content-index.json`; commit it with the post.
- Check the post in the dev server (`npm run dev`, http://localhost:8551) before opening a PR.

#### Adding Images to Articles

Store images in `public/assets/images/`. Use absolute paths in markdown:

```markdown
![Alt text](/assets/images/filename.jpeg)
```

Do NOT use relative paths like `assets/images/...` — Vite/GitHub Pages will resolve them incorrectly and the browser will 404. The `content/` directory is not served; only `public/` is.

#### Illustrations

Most posts explain with hand-written SVG illustrations (charts and diagrams) rather than screenshots.

- One file per figure in `public/assets/images/`, named with a short prefix shared by the post's figures (e.g. `wp-retention.svg`, `nl-opacity.svg`). Check the prefix isn't already taken.
- Match the house style: `viewBox` 1200 wide, dark navy gradient background (`#142337` → `#0b1522`, `rx="24"`), `system-ui` text, white `#f6f9fc` titles, `#a9bdd0` body text, `#2a3f58` gridlines, and `#f0a35e` / `#6cb6ff` / `#c9a2ff` as accent colours. Copy an existing figure as the starting point.
- Every SVG has `role="img"`, a `<title>` and a `<desc>` that states the figure's data in words. The markdown alt text does the same: every number a reader would see in the figure.
- Label illustrative numbers as illustrative, and put the source of real numbers in the figure's footer.
- Before committing, check each SVG parses as XML and look at it rendered (e.g. `qlmanage -t -s 1200 -o <dir> file.svg`) for overflowing text.

#### Sources and fact-checking

- Check claims against the primary source (paper, official post, dataset), not only news coverage, and link the primary source.
- If a source can't be read (403 or paywall), say in the post where a quote came from second-hand, or drop it. The fallback for blocked pages is under "Web Fetching" in Project Context.

### Writing Style

When writing articles or notes, remove AI-generated writing patterns using these rules:
- Delete filler phrases ("In order to", "It is worth noting")
- Break formulaic structures (binary contrasts, dramatic reveals)
- Vary sentence length and rhythm
- Trust the reader — state facts directly, skip softening
- Delete quotable lines — if it sounds like a pull quote, rewrite it
- Add genuine personality and voice, not just removal of bad patterns
- Use specific details instead of vague claims
- Limit em dashes to max 2 per 500 words
- Avoid rule of three, negative parallelism, synonym cycling

### Notes Writing 

Store working notes in the `notes/` folder (committed, not published on the site). Notes filename format: `YYYY-MM-DD--<short-topic-title>.md`.
Depend on the notes type, use the appropriate folder: `ideas/` (post ideas and paused drafts), `researches/`, `social_posts/`, etc. Create the folder if it doesn't exist yet.
For example a linkedin post notes would go into `social_posts/` folder.

Required frontmatter for social posts:
```yaml
---
title: "Platform Post: Title"
date: YYYY-MM-DD
platform: linkedin
status: draft
---
```
For social post like linkedin, include hashtags at the end of the post.


---

## Playground Mocks

Playground mocks are single, self-contained HTML files in `public/mocks/`, listed on `/playground` from `PLAYGROUND_MOCKS` in `src/data/playground.js`.

**Before starting or changing a mock, read `scripts/mocks/template/README.md`.** It is the design guide: stack and pinned CDN versions, brand tokens, layout, panel and stage conventions, data rules, preview image and a pre-commit checklist.

- Start a new mock by copying `scripts/mocks/template/playground.html` to `public/mocks/<id>.html`, then follow "Start a new mock" in the README.
- Layout standard: from 900px the side panel floats on the left; below 900px it is a drawer that slides in from the left (closed by default) with the stage legend folded into it. Keep the marked `<pg-layout v1>` CSS and `<pg-layout-js v1>` script blocks identical to the template; never edit them in a single mock.
- To change the standard, edit the template, then run `node scripts/mocks/template/check.mjs --write`. Before committing any mock, `node scripts/mocks/template/check.mjs` must report `ok` for it.
- Data: bundle captured data in `public/mocks/data/<id>.json` with its capture script in `scripts/mocks/<id>/`. Anything a mock stores goes in IndexedDB, and live data syncs into it; the bundled file is only the fallback.
- Every new mock needs a `playground.js` entry (with `sources` for real data) and a 1200 × 601 JPEG preview in `public/mocks/previews/<id>.jpg`.

### Refreshing mock data

| Mock | Command | Updates |
|---|---|---|
| ToTo stats (`sg-toto.html`), each draw | `npm run toto:latest` | `public/mocks/data/sg-toto.json` |
| ToTo stats (`sg-toto.html`), backfill or reset | `npm run toto -- path/to/ToTo.csv` (no path: `~/Downloads/ToTo.csv`) | `public/mocks/data/sg-toto.json` |
| Block explorer 3D (`block-explorer.html`) | `node scripts/mocks/block-explorer/capture.mjs` | `public/mocks/data/block-explorer.json` |
| Fertility extinction clock (`world-fertility.html`) | `node scripts/mocks/world-fertility/capture.mjs` | `public/mocks/data/world-fertility.json` |
| US macro regimes (`fred-macro.html`) | `npm run fred` (or `npm run fred -- files…` for downloaded FRED files) | `public/mocks/data/fred-macro.json` |
| Pokémon specimen lab (`pokemon-viewer.html`) | `npm run pokemon` | `public/mocks/data/pokemon-viewer.json` |
| Next open signals (`stock-signals.html`) | `npm run stocks` (or `npm run stocks -- NVDA AMD ^GSPC`) | `public/mocks/data/stock-signals.json` |

- **ToTo, each draw (default):** draws are Monday and Thursday evenings (SGT). When asked to update the ToTo data, run `npm run toto:latest` (`scripts/mocks/sg-toto/latest.mjs`). It reads the latest few draws from Singapore Pools' results page ([toto_results.aspx](https://www.singaporepools.com.sg/en/product/pages/toto_results.aspx), via its `toto_result_top_draws_en.html` data file), adds new draws, fills in prize figures missing from earlier draws, and checks overlapping draws against the file. It ends with `changed=true|false`; commit only when changed. It exits with an error on a `Gap` (the file is missing draws older than the page shows) or a `MISMATCH` (a past draw's numbers differ): show the human and fall back to the CSV below.
- **ToTo, backfill or reset only:** when draws are missing beyond what the results page lists, the data needs rebuilding, or a human gives a newer Singapore Pools ToTo results CSV, run `npm run toto` with the full historical CSV. Don't edit the JSON by hand. The script reports new draws, prize figures filled in for earlier draws, and any `CHANGED` or `MISSING` draws. Show the human `CHANGED` or `MISSING` lines before committing: they usually mean a wrong or older CSV. The CSV parser lives in the mock between the `// <toto-csv>` markers and is shared with the page's "Update data" import, so change the CSV format handling there, not in the script.
- Test at desktop width and at 390px phone width. Mocks in `public/` open from the dev server at `/mocks/<id>.html`; preview the template itself with `python3 -m http.server -d scripts/mocks/template`, because Vite rewrites HTML outside `public/`.

---

## Coding Guidelines

Behavioral guidelines to reduce common LLM coding mistakes and LLM coding pitfalls.

Before changing site UI, read `design.md`.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

### 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:
- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

### 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

### 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:
- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:
- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

### 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:
- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:
```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

### 5. Git: One Working Branch at a Time

**Branch off `master` once, then keep working on that branch until it is merged.**

- On `master`: create a branch before committing. Do not commit straight to `master`.
- On a branch that is not merged yet: keep committing new tasks to it. Do not create another branch per task or per feature. Branches built in parallel end up editing the same files (e.g. `src/data/playground.js`) and need merge conflicts fixed by hand.
- On a branch that is already merged into `master`: switch to an up-to-date `master` and create one new branch from it.
- Check before branching: `git branch --merged master` (or the PR state on GitHub) tells you whether the current branch is merged.
- Create extra branches, or switch between unmerged ones, only when a human explicitly asks.
- Branch names follow `<type>/<short-title>` in kebab-case, whoever (human or agent) creates the branch:
  - `feat/<title>`: new site feature or playground mock (e.g. `feat/stock-signals-mock`)
  - `fix/<title>`: bug fix
  - `docs/<title>`: README, AGENTS.md and other repo docs
  - `post/<title>`: new article or note in `content/posts/` (e.g. `post/neuralese`)
  - `chore/<title>`: dependencies, config, cleanup
  - `refactor/<title>`: code restructuring with no behaviour change
- Do not use agent names (e.g. `kq/`) or other ad-hoc prefixes in branch names.
- Open a PR into `master` for every branch. CI (`pr-check.yml`) runs `npm ci`, `npm run lint` and `npm run build`. Don't merge PRs yourself; a human does.
- After a merge: switch to `master`, pull, and delete the merged local branch with `git branch -d`.
- One task, one commit. When a human approves a finished task, commit it on the working branch. Each commit is a save point the branch can return to, so don't hold several tasks in one uncommitted pile, and don't commit a task before it is approved.

---
