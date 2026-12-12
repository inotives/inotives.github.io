---
title: "My Agentic Development Stack: The Seven Tools That Actually Work Together"
date: 2026-06-19
tags: [agentic-stack, ai-agents, mattpocock-skills, context-mode, codegraph, agent-reach, playwright-mcp, strata-memory, git-conveyor, developer-tools, mcp]
summary: "After months of experimenting with AI coding agents, I've settled on a seven-tool stack that covers every layer of the workflow: engineering discipline, context optimization, code intelligence, internet access, browser automation, persistent memory, and multi-agent orchestration. Here's what each tool does and why they compose."
---

Everyone's building agents now. But most people's agents are flying blind — no memory, no context management, no internet access, no engineering discipline. They're just LLMs with a terminal attached.

I spent months assembling a stack that actually works. Not a wishlist. Not a "this would be nice." A real, daily-driver setup that handles every layer of agentic development. Here are the seven tools and why they matter together.

> **Update, December 2026:** several of these tools have changed since June. context-mode's README no longer lists `ctx_fetch_and_index` or the 315 KB / 56 KB / 59 KB examples quoted below. CodeGraph re-measured its benchmark on 2026-08-05: 62% fewer tokens, 53% faster and 88% fewer tool calls, against the ~47% / ~22% / ~58% here. agent-reach now installs with `uv tool install` and lists 14 channels, 5 of them on by default. git-conveyor's `conveyor:init` runs from a clone of git-conveyor itself, and its README marks reviewer hooks and failure logs as unfinished. The rest of the post is as written in June.

## The Stack at a Glance

```
┌─────────────────────────────────────────────────────────────┐
│                 Task Orchestration Layer                     │
│  git-conveyor (multi-agent pipeline + SQLite Kanban)        │
├─────────────────────────────────────────────────────────────┤
│                    Agent Interface Layer                     │
│  mattpocock/skills (discipline + workflows)                 │
├─────────────────────────────────────────────────────────────┤
│                    Context Management                        │
│  context-mode (98% reduction)  │  codegraph (code intel)    │
├─────────────────────────────────────────────────────────────┤
│                    External Access                           │
│  agent-reach (13+ platforms)   │  playwright-mcp (browser)  │
├─────────────────────────────────────────────────────────────┤
│                    Persistent Memory                         │
│  strata-memory (3-tier wiki + SQLite index)                 │
└─────────────────────────────────────────────────────────────┘
```

Each tool operates at a different abstraction level. Together, they reduce friction in AI-assisted development.

The figure below follows the data: what ends up in the agent's context window, and which tool brings it there.

![Four sources feed one coder or reviewer agent. The web, 13+ platforms, via agent-reach, and live pages via playwright-mcp send raw output through context-mode, which runs the call in a sandbox, indexes the full output with SQLite FTS5 and lets only the result into context: a 315 KB web fetch becomes 5.4 KB, a Playwright snapshot is 56 KB raw, 20 GitHub issues are 59 KB raw, a 98% reduction. The codebase arrives through codegraph, one codegraph_explore call instead of a grep/Read loop. Past sessions arrive through strata-memory, strata search over markdown notes. On top, git-conveyor's SQLite Kanban (Backlog, Ready, In Progress, Review) hands the agent a task it claims atomically. Inside the agent, mattpocock/skills sets how it works: /grill-me aligns before any code, /tdd runs red-green-refactor, /diagnosing-bugs debugs with discipline, /to-prd turns a conversation into a PRD, /handoff turns the session into a handoff doc, which loops back into strata-memory. Session length is about 30 minutes without context-mode and about 3 hours with it, the author's estimate.](/assets/images/ads-context-flow.svg)

---

## 1. mattpocock/skills — The Discipline Layer

GitHub: [mattpocock/skills](https://github.com/mattpocock/skills)

This is the foundation. Without it, your agent is just vibes.

Matt Pocock's skills encode real engineering practices into composable markdown files. The agent reads them and follows the workflow. Key skills I use daily:

- `/grill-me` — relentless interview session before implementation. Forces alignment on design before a single line of code.
- `/tdd` — red-green-refactor loop. The agent writes a failing test first, then makes it pass.
- `/diagnosing-bugs` — disciplined diagnosis loop instead of random guessing.
- `/to-prd` — turns conversations into PRDs for planning.
- `/handoff` — compacts a session into a handoff document for the next agent.

**Why it matters**: The #1 failure mode of AI agents is misalignment. They write the wrong thing because nobody asked the right questions. The grilling sessions fix this.

**Install**: `npx skills@latest add mattpocock/skills`

---

## 2. context-mode — The Context Saver

GitHub: [mksglu/context-mode](https://github.com/mksglu/context-mode)

Your context window is a finite resource. Without context-mode, every MCP tool call dumps raw data into it. A Playwright snapshot costs 56 KB. Twenty GitHub issues cost 59 KB. After 30 minutes, 40% of your context is gone.

Context-mode sandboxes tool output. It runs code in a sandbox and only lets results enter context. A 315 KB web fetch becomes 5.4 KB. That's a 98% reduction.

Key capabilities:
- `ctx_execute` — run code in sandbox, only results enter context
- `ctx_fetch_and_index` — fetch web pages, index content, return summary
- `ctx_search` — search previously indexed content via FTS5
- Session continuity — survives compaction

**Why it matters**: Without this, long sessions are impossible. Context-mode extends sessions from ~30 minutes to ~3 hours.

**Install**: Plugin marketplace for Claude Code, or MCP server for other platforms.

---

## 3. codegraph — The Code Intelligence Layer

GitHub: [colbymchenry/codegraph](https://github.com/colbymchenry/codegraph)

Without codegraph, agents spawn Explore subagents that scan files with grep/glob/Read — burning tokens on every call. Codegraph gives them a pre-indexed knowledge graph instead.

It auto-syncs on file changes and provides instant access to symbol relationships, call graphs, and code structure. 20+ languages, framework-aware routes.

Key capabilities:
- `codegraph_explore` — answer any code question in one call
- `codegraph_node` — one symbol's full source + caller/callee trail
- `codegraph_search` — find symbols by name across codebase
- `codegraph_callers` — every call site of a function

**Why it matters**: ~47% fewer tokens, ~22% faster, ~58% fewer tool calls compared to no CodeGraph. For codebases with any complexity, it's a multiplier.

**Install**: `codegraph install` auto-configures for Claude Code, Cursor, Codex, etc.

---

## 4. agent-reach — The Internet Access Layer

GitHub: [Panniantong/Agent-Reach](https://github.com/Panniantong/Agent-Reach)

When your agent needs to research something, browser automation is the wrong tool. It's slow, brittle, and wastes tokens on raw HTML parsing.

Agent-reach is a capability layer — not a browser automation tool. It routes to platform-specific CLIs that already handle auth, parsing, and rate limiting. One command for 13+ platforms:

- Twitter/X: `twitter search "query"`
- Reddit: `opencli reddit search "query"`
- YouTube: `yt-dlp --dump-json "URL"`
- Bilibili: `bili search "query"`
- Plus RSS, GitHub, LinkedIn, V2EX, XiaoHongShu, and more.

**Why it matters**: Multi-backend routing with automatic failover. If yt-dlp gets blocked, agent-reach switches to bili-cli automatically. Zero configuration for 6 platforms.

**Install**: `pip install agent-reach` + `agent-reach install`

---

## 5. playwright-mcp — The Browser Automation Layer

GitHub: [microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp)

Agent-reach handles reading. Playwright handles interacting.

When you need to fill out a form, click through a multi-step flow, test a SPA, or take a screenshot — that's browser automation territory. Playwright MCP gives AI agents full browser control through structured accessibility snapshots.

**Why it matters**: For UI testing and complex browser interactions, nothing else works. Agent-reach + Playwright is the hybrid approach — CLI tools for research, browser automation for interaction.

**Install**: `npx @playwright/mcp@latest`

---

## 6. strata-memory — The Memory Layer

GitHub: [inotives/strata-memory](https://github.com/inotives/strata-memory)

This is my own tool, born from a simple observation: agents need memory that persists across sessions, and markdown is the perfect format for it.

Strata-memory is a 3-tier wiki-like system:

```
1_draft → 2_knowledge → 3_intelligence
```

Markdown files are canonical. SQLite is a rebuildable derived index. No external database dependency.

Key capabilities:
- Three-tier lifecycle with safe promotion via `strata promote`
- SQLite FTS5 full-text search
- Templates for research drafts and entity pages
- Link review, tag review, privacy review

**Why it matters**: Agents interact naturally with markdown — it's their native format. You can read, edit, and version the vault directly. If the SQLite index corrupts, rebuild from markdown. Fully local-first.

**Install**: `./install.sh` from the strata-memory repo. `~/.strata-memory` is the vault; `strata search` for retrieval.

---

## 7. git-conveyor — The Orchestration Layer

GitHub: [inotives/git-conveyor](https://github.com/inotives/git-conveyor)

The missing piece for multi-agent workflows.

Without git-conveyor, agents don't know what to work on, can't claim tasks atomically, and don't advance through a pipeline. It orchestrates a human PM with autonomous Coder and Reviewer agents.

```
┌─────────────────────────────────────────┐
│         Project Manager (human)         │
│  Scopes issues, prioritizes backlog    │
├─────────────────────────────────────────┤
│         SQLite Kanban (WAL mode)        │
│  Backlog → Ready → In Progress → Review │
├─────────────────────────────────────────┤
│  Coder Agent    │    Reviewer Agent     │
│  Claims tasks   │    Reviews PRs        │
│  Writes code    │    Runs hooks         │
│  Advances stage │    Approves/Blocks    │
└─────────────────────────────────────────┘
```

**Why it matters**: SQLite Kanban with WAL mode for race-condition safety across agents. Atomic task claiming. Stack-agnostic engine adapters for Claude, Codex, OpenCode, or custom agents.

**Install**: `npm run conveyor:init` scaffolds `.conveyor/` into any project.

---

## How They Compose: A Real Workflow

Here's what a typical day looks like:

1. PM scopes issues via git-conveyor, adds to SQLite Kanban
2. Coder agent polls Kanban, claims task atomically
3. Coder uses `/grill-me` (mattpocock) to align on requirements
4. Coder uses `agent-reach` to research the problem across platforms
5. Coder uses `context-mode` to sandbox web fetches (98% savings)
6. Coder uses `codegraph` to understand existing code
7. Coder writes code, pushes to branch
8. Reviewer agent claims review task, runs hooks (lint, test, build)
9. Reviewer uses `playwright-mcp` to verify UI changes
10. Reviewer approves or blocks with failure log
11. `/handoff` writes session to strata-memory for continuity
12. Next agent picks up from handoff log if needed

![Swimlane of the twelve steps across five lanes: PM (human), git-conveyor Kanban, coder agent, reviewer agent, strata-memory. 1, the human PM scopes issues and fills the Kanban (Ready). 2, the coder polls the Kanban and claims a task atomically (In Progress). 3, /grill-me aligns on requirements. 4, agent-reach researches the problem. 5, context-mode sandboxes web fetches. 6, codegraph reads the existing code. 7, git: write code, push branch (Review). 8, the reviewer claims the review and runs hooks: lint, test, build. 9, playwright-mcp verifies UI changes. 10, the verdict: approve, or block with a failure log (approved or Blocked), with the human approval gate above it. 11, /handoff writes the session into the strata-memory vault. 12, the next agent picks up from the handoff.](/assets/images/ads-day-workflow.svg)

No human intervention except step 1 and approval gates.

---

## What I'd Do Differently

The stack isn't perfect. The missing pieces:

- **No unified auth**: Each tool has its own auth model
- **No team sharing**: Memory and code graphs are local, not shared
- **No visual regression**: Playwright-MCP doesn't do visual diff
- **No CI/CD integration**: Everything is local-first

But for a solo developer working with agents daily, this stack covers 90% of what I need. The other 10% is edge cases I'd rather not optimize for yet.

---

## References

- [mattpocock/skills](https://github.com/mattpocock/skills) — Engineering discipline and workflows for coding agents
- [context-mode](https://github.com/mksglu/context-mode) — MCP server for context window optimization (98% reduction)
- [codegraph](https://github.com/colbymchenry/codegraph) — Pre-indexed code knowledge graph for AI agents
- [Agent-Reach](https://github.com/Panniantong/Agent-Reach) — AI agent capability layer for multi-platform internet access
- [Playwright](https://github.com/microsoft/playwright) — Cross-browser automation framework
- [playwright-mcp](https://github.com/microsoft/playwright-mcp) — Playwright MCP server (`@playwright/mcp`)
- [strata-memory](https://github.com/inotives/strata-memory) — Local-first 3-tier persistent memory for agentic work
- [git-conveyor](https://github.com/inotives/git-conveyor) — Multi-agent task orchestration with SQLite Kanban
- [Loop Engineering: Stop Prompting Agents, Start Building Systems That Prompt Them](https://inotives.github.io/notes/2026-06-12-loop-engineering-patterns) — Background on the loop engineering pattern git-conveyor implements
