# AGENTS GUIDELINES

## Project Context

### User
- GitHub: inotives / inotives@gmail.com (personal account)
- SSH config: `github-personal` host alias for personal GitHub SSH key (~/.ssh/id_ed25519_inotives)
- Interests: crypto dashboards, real-time data from public APIs, portfolio/blog site
- Prefers practical, no-waste approach

### Project Stack
React, Vite and Tailwind CSS. Versions are in `package.json`.

- Content in `content/` (Obsidian vault) — posts and pages as markdown with YAML frontmatter
- Build: `npm run build` (prebuild generates content-index.json, then Vite bundles)
- Local dev/testing: `npm run dev` serves on http://localhost:8551 (set in `vite.config.js`; `npm run preview` uses the same port)
- Deploy: GitHub Actions workflow builds and deploys to GitHub Pages (source: GitHub Actions, not branch)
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
- Current series: `building-ai-systems`, `data-engineering`, `data-engineering-in-30-days`, `ai-engineer-with-claude`, `building-motherduck-warehouse`, `llm-model-labs`, `cryptocurrency-blockchain`, `game-dev-with-ai`. The list lives in `SERIES_META` in `src/utils/series.js`.
- `series_order` (optional number) orders posts in a series that share a date; higher means later. `llm-model-labs` numbers every new lab.
- To create a new series, add its slug, `title` and `description` to `SERIES_META` in `src/utils/series.js`. `SeriesPage.jsx` serves every series at `/series/<slug>`, so no new route or page component is needed.

- Use inline array format for tags: `[tag1, tag2]` (not multi-line YAML list)
- `summary` is the meta description, not `description`
- Do not include `status` or other extra fields
- Add a `## References` section at the end with links to relevant resources (GitHub repos, articles, docs, posts, etc.) mentioned in the post
- Link to other posts with `/notes/<slug>`, where the slug is the filename without `.md` (e.g. `/notes/2026-12-07-inkling-2-mini-looped-moe-mac-mini-m6`)
- After writing or updating an article note, run `npm run build`. It regenerates `src/generated/content-index.json`, which the site reads its post list from, so commit it with the post.
- Check the post in the dev server (`npm run dev`, http://localhost:8551) before opening a PR.

#### Adding Images to Articles

Store images in `public/assets/images/`. Use absolute paths in markdown:

```markdown
![Alt text](/assets/images/filename.jpeg)
```

Relative paths like `assets/images/...` don't work: Vite/GitHub Pages resolve them incorrectly and the browser gets a 404. The `content/` directory is not served; only `public/` is.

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

Posts should read as one engineer's notes, not as generated text. For the voice, read the opening of a recent post such as `content/posts/2026-12-08-reading-summaries-not-code.md`: first person, concrete numbers, claims stated plainly without softening.

Remove these patterns from articles and notes, because they make a post read as AI-written:
- Filler phrases ("In order to", "It is worth noting")
- Formulaic structures: binary contrasts, dramatic reveals, rule of three, negative parallelism, synonym cycling
- Lines written to be quoted. If it sounds like a pull quote, rewrite it
- Vague claims where a number, name or example would do
- More than 2 em dashes per 500 words

Vary sentence length and rhythm.

After drafting or rewriting a post, note or social post, run the `humanize-post` skill (`.agents/skills/humanize-post/SKILL.md`) before asking for approval, and show its report: the edits, and the claims for the author to confirm. Reading the checklist isn't enough; the pass was skipped that way once. It is the full version of this list, and it never adds or changes facts.

Project skills live in `.agents/skills/`. `.claude/skills` is a symlink to that folder, because Claude Code only loads project skills from `.claude/skills/`. Add new skills to `.agents/skills/` and keep the symlink.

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

- **ToTo, on every PR:** the `toto` job in `pr-check.yml` runs the update below and commits any new draws to the PR branch as `github-actions[bot]`, so run `git pull --rebase` before pushing again. It fails when the file's data is wrong, and only warns when the results page can't be read. The deploy does the same check and stops on wrong data.
- **ToTo, by hand:** draws are Monday and Thursday evenings (SGT). When asked to update the ToTo data, run `npm run toto:latest` (`scripts/mocks/sg-toto/latest.mjs`). It reads the latest few draws from Singapore Pools' results page ([toto_results.aspx](https://www.singaporepools.com.sg/en/product/pages/toto_results.aspx), via its `toto_result_top_draws_en.html` data file), adds new draws, fills in prize figures missing from earlier draws, and checks overlapping draws against the file. It ends with `changed=true|false`; commit only when changed. It exits with 2 when the file is wrong: a `GAP` (draw numbers missing or repeated inside the file) or a `MISMATCH` (a past draw's numbers differ from the official result). Show the human, then restore the file from git or fall back to the CSV below. It exits with 1 when the page can't be read, or when the file is more than 60 draws behind (use the CSV).
- **ToTo, backfill or reset only:** when draws are missing beyond what the results page lists, the data needs rebuilding, or a human gives a newer Singapore Pools ToTo results CSV, run `npm run toto` with the full historical CSV. Don't edit the JSON by hand. The script reports new draws, prize figures filled in for earlier draws, and any `CHANGED` or `MISSING` draws. Show the human `CHANGED` or `MISSING` lines before committing: they usually mean a wrong or older CSV. The CSV parser lives in the mock between the `// <toto-csv>` markers and is shared with the page's "Update data" import, so change the CSV format handling there, not in the script.
- Test at desktop width and at 390px phone width. Mocks in `public/` open from the dev server at `/mocks/<id>.html`; preview the template itself with `python3 -m http.server -d scripts/mocks/template`, because Vite rewrites HTML outside `public/`.

---

## Coding Guidelines

Before changing site UI, read `design.md`.

### Scope

Deliver what was asked, at the scope intended. If a better approach exists, say so in a sentence, then do the task as asked. Leave unrelated code, comments and formatting alone, and mention dead code you notice instead of deleting it: PRs here are reviewed by reading the diff, and stray edits hide the real change.

### Git: One Working Branch at a Time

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
- Open a PR into `master` for every branch. CI (`pr-check.yml`) runs `scripts/check.sh` (lint, build, and the post rules in `scripts/check-posts.py`), updates the ToTo draws, and lists in the job summary every published post, figure and data file the PR edits or deletes, plus any change to the checks themselves (`scripts/whatwent.py`). Read that list before asking for a merge, and repeat any change to the checks in the PR description, because the human reads the code only when the summary flags something. Don't merge PRs yourself; a human does.
- In Claude Code, a Stop hook runs `scripts/check.sh` when there is uncommitted work, and `.claude/settings.json` denies commands that can't be undone (discarding uncommitted work, force pushes, merging a PR, which publishes the site). If one is blocked, tell the human instead of finding another way to run it.
- After a merge: switch to `master`, pull, and delete the merged local branch with `git branch -d`.
- One task, one commit. When a human approves a finished task, commit it on the working branch. Each commit is a save point the branch can return to, so don't hold several tasks in one uncommitted pile, and don't commit a task before it is approved.

---
