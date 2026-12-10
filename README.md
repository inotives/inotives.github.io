# inotives.github.io

Personal portfolio, blog, and research reports site. Built with React 19 + Vite + Tailwind CSS. Content in Markdown via Obsidian, plus static HTML research reports. Deployed to GitHub Pages.

## Tech Stack

- **Frontend:** React 19, React Router 7, Vite 8, Tailwind CSS 4
- **Content:** Markdown with YAML frontmatter, rendered via react-markdown
- **Authoring:** Obsidian (open `content/` as a vault)
- **Research reports:** Static HTML generated offline, synced into the build
- **Hosting:** GitHub Pages (deployed from a GitHub Actions artifact; `docs/` is local build output, not committed)
- **CI:** GitHub Actions auto-builds on push to master

## Project Structure

```
├── content/                  # Obsidian vault — blog posts and pages
│   ├── posts/                # Blog articles (.md)
│   ├── pages/                # Static pages (about, portfolio)
│   └── assets/images/        # Images referenced in markdown
├── src/                      # React application source
│   ├── components/           # Reusable UI components
│   ├── pages/                # Route-level page components
│   ├── hooks/                # Custom React hooks
│   ├── utils/                # Content loading utilities, series metadata
│   ├── data/                 # Playground mocks and project listings
│   └── generated/            # content-index.json (auto-generated)
├── public/                   # Static files served as-is
│   ├── inotives_banks/       # Banking assets (unlisted)
│   ├── dashboards/           # Legacy freeboard dashboards
│   ├── mocks/                # Playground mocks (self-contained HTML)
│   └── reports/              # Research reports (committed source)
│       ├── stocks/daily      # Daily pre-open stock reports
│       ├── stocks/weekly     # Weekly stock market summaries
│       └── researches        # Adhoc research reports (HTML)
├── scripts/                  # Build-time scripts
│   ├── generate-content-index.js   # Indexes posts + reports
│   ├── sync-static-reports.js       # Copies docs/reports/ → public/reports/ if present
│   ├── copy-spa-fallback.js         # Copies index.html → 404.html after build
│   └── mocks/                       # Playground mock template and data capture scripts
├── docs/                     # Build output (gitignored)
└── notes/                    # Working notes: ideas/, paused drafts (not published)
```

## Local Development

```bash
npm install
npm run dev          # Dev server with hot reload on http://localhost:8551
npm run content      # Sync static reports + generate content index
npm run build        # Full production build
npm run lint         # ESLint check
```

## Content Authoring

**Blog posts:** Create `.md` files in `content/posts/` with frontmatter:

```yaml
---
title: "Post Title"
date: 2026-05-12
tags: [tag1, tag2]
summary: "Brief description"
---
```

**Research reports:** Place `.html` files in `public/reports/researches/` (or `stocks/daily`, `stocks/weekly`), then run `npm run content` to index them. Offline generators can instead drop files in `docs/reports/`, which `npm run content` copies into `public/reports/`; commit the `public/` copy, since `docs/` is gitignored and wiped by `vite build`.

## Pages

| Route | Description |
|---|---|
| `/` | Home: latest notes, series and report links |
| `/notes` | Notes index with search and tag filtering |
| `/notes/:slug` | Single note |
| `/series`, `/series/:slug` | Series index and series listing |
| `/certification-guides` | Certification guides |
| `/playground` | Interactive mocks and experiments |
| `/about` | About page (`/portfolio` redirects here) |
| `/resume` | Redirects to the About page's resume tab |
| `/projects` | Portfolio and research reports hub |
| `/projects/researches-adhoc` | Adhoc research report listing |
| `/projects/research-stocks-pre-open-price` | Daily pre-open reports |
| `/projects/research-stocks-weekly-summary` | Weekly stock summaries |

## Deployment

Push to `master` → GitHub Actions runs `npm run build` → the `docs/` output is uploaded as a Pages artifact and deployed.

No manual build step needed for content-only changes.

## Releases

The site uses Semantic Versioning. `package.json` is the canonical version, and the footer links to the matching GitHub release tag.

For a release:

1. Update `package.json` and `package-lock.json` with `npm version patch|minor|major --no-git-tag-version`.
2. Add a dated entry to `CHANGELOG.md` and run the relevant checks.
3. Commit the release changes and merge them into `master`.
4. Create an annotated tag from the merged `master` commit, for example `git tag -a v1.1.0 -m "Release v1.1.0"`.
5. Push the tag with `git push origin v1.1.0`.

## Features

- Blog with search, tag filtering, and pagination
- Markdown rendering with syntax highlighting and GFM
- Research reports hub (stock daily, weekly, adhoc)
- Static HTML reports served directly from the file tree
- Responsive design with mobile nav
- 404 catch-all page

## Agent Integration

Agent instructions are all in `AGENTS.md` (project context, writing, illustrations, mocks, git workflow); `CLAUDE.md` only imports it for Claude Code. A CodeGraph index (`.codegraph/`) is local and gitignored; run `codegraph init` to build one.

kq (`inotives-kq`) also works on this repo via GitHub pull requests, using the same branch naming as everyone else (see `AGENTS.md`).
