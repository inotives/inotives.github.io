---
title: "claude-code-best-practice, read closely: a 73k-star repo that Claude mostly writes, and what I'm taking from it"
date: 2026-12-19
tags: [claude-code, ai-engineering, developer-workflow, agent-skills, context-engineering, open-source]
series: ai-engineer-with-claude
summary: "shanraisshan/claude-code-best-practice has 73,580 stars and 7,145 forks after fourteen months. I cloned it and read all 466 files with three subagents. Its tips are good because each links to a dated primary source, but the best idea in it is barely mentioned: Claude writes most of the repo, on daily scheduled runs that check each doc against the official docs and grow an append-only checklist of past misses. Claude identities wrote 2,267 of its 3,129 commits. I list what holds up, where the repo contradicts itself, which practices my own setup already has, and the six I'm starting."
---

[shanraisshan/claude-code-best-practice](https://github.com/shanraisshan/claude-code-best-practice) went up on 31 October 2025. Fourteen months later it has 73,580 stars and 7,145 forks, which puts it ahead of five of the eleven workflow frameworks it lists. I kept seeing it linked as the place to start with Claude Code, so I cloned it and read the whole thing: 466 files, including 84 tips in the README, 20 reference docs and reports, nine tip write-ups from Anthropic engineers, eight raw video transcripts, two development workflows and the repo's own `.claude/` folder. Three subagents did the long reads in parallel, and I checked every claim below against the files myself.

I expected a well-maintained awesome-list. The tips are good, but the most useful thing in the repo is how it keeps itself current, and the README hardly mentions it.

Short version:

1. **The tips work because each one is sourced and dated.** Almost every line links to the X post or the video timestamp it came from. Read in order, they show Anthropic's own advice changing over the year.
2. **Claude writes most of the repo.** Claude identities wrote 2,267 of 3,129 commits. Since June, scheduled cloud routines check each doc every morning against the official docs and changelog.
3. **The append-only checklist is the idea to steal.** Each time a check misses something, a new rule is added with the date and the miss that caused it. Rules are never removed.
4. **Much of it is weaker than its star count.** Most "best-practice" pages are the official reference reformatted. Two pages contradict each other on permissions. A few reports are unedited model output, and three research agents are told "I'll tip you $200".
5. **My setup already covers most of the workflow advice** (plan, verify, worktrees, subagents). It has none of the config advice: this blog's repo has no `.claude/` folder at all.

## What's in it

The README is a table of contents with opinions attached. A concepts table maps each Claude Code feature (subagents, commands, skills, hooks, MCP, settings, memory) to the official docs, a "best practice" page and a working example in the repo. A second table compares 11 development-workflow projects, including Superpowers, Spec Kit, gstack, Matt Pocock's skills and BMAD, and points out that they all reduce to Research → Plan → Execute → Review → Ship. Then come the 84 tips, grouped by topic, each tagged with its source.

Behind that sit `best-practice/` (eight reference pages), `reports/` (12 longer pieces), `tips/` (full copies of tip threads by Boris Cherny and Thariq from the Claude Code team), `videos/` (auto-generated transcripts of talks), `development-workflows/` (an RPI workflow and a Claude-plus-Codex workflow) and a small worked example: a `/weather-orchestrator` command that calls a weather agent with a preloaded skill, then a second skill that draws an SVG card.

## Why the tips hold up

Every tip has a source tag, and the tip write-ups copy the original threads in full with their dates. That turns the collection into a record. You can watch Boris go from "Opus 4.5 with thinking for everything" in January to five effort levels in April, and plan mode go from "always start here" to "probably has a limited lifespan" in a February interview, though he still starts about 80% of sessions in it.

The best material is from people who build or run these tools every day:

- **Verification.** Boris's 3 January thread: "give Claude a way to verify its work. If Claude has that feedback loop, it will 2–3x the quality of the final result." He calls it probably the most important thing.
- **Sessions.** Thariq's April piece on the 1M-token window says context rot starts "around ~300-400k tokens", and that the model "is at its least intelligent point when compacting". His one habit: rewind (Esc Esc) to before a failed attempt and re-prompt with what you learned, rather than correcting in place and leaving the failed attempts in context.
- **Skills.** Thariq's March piece on how Anthropic uses skills: "The highest-signal content in any skill is the Gotchas section", built up from the places Claude actually fails. The description field is a trigger for the model, not a summary for people.
- **Reading code.** Dex Horthy of HumanLayer, in a March talk, takes back his own earlier advice: "We tried not reading the code for like six months… We had to rip out and replace large parts of that system." His target is now "2 to 3x", not 10x. That sits awkwardly next to [my own habit of reading summaries instead of diffs](/notes/2026-12-08-reading-summaries-not-code), and it's the most useful page in the repo for that reason.

The one report I'd send people to is `reports/why-harness-is-important.md`. Its argument is that skills, hooks and subagents don't all "just become prompts": the prompt you type is 6 to 60 tokens, while what the model sees is 5,000 to 50,000+, and the harness decides what goes in. Its rule of thumb is to "use features for what prompts categorically cannot do": hooks for anything that must always happen, subagents to keep context separate, `paths:` rules for lazy loading, memory for persistence.

## The repo maintains itself

This is what I didn't expect. The commit history splits into two eras.

![Stacked monthly commit bars for claude-code-best-practice from October 2025 to 18 December 2026. The author wrote almost every commit until May 2026: 6, 11 and 4 in late 2025, then 47, 42, 119 and 391 from January to April 2026, and 158 in May alongside 32 Claude Routine commits. From June Claude takes over: June 316 Claude, 63 routine, 55 human; July 317, 76, 16; August 238, 79, 2; September 273, 78, 2; October 230, 73, 1; November 240, 71, 5; December to the 18th 139, 37, 3. Totals: Claude 1,758, Claude Routine 509, human 862, and 518 of the human commits also carry a Claude co-author line.](/assets/images/ccb-commits-by-month.svg)

Until May, the author wrote nearly everything (391 commits in April alone). The first commit by "Claude Routine" landed on 6 May. From June onward, Claude and the routines write more than 95% of each month's commits, about ten a day, and the author's own count dropped to single digits. Even the 862 human commits aren't all by hand: 518 of them carry a Claude co-author line.

Most of those ten a day are drift checks. Each tracked doc (settings, subagents, skills, commands, the README concepts table, the workflow and collection tables) has its own command in `.claude/commands/workflows/` and a research agent to go with it. The commits arrive in fixed morning slots about an hour apart, and `.github/` contains only `FUNDING.yml`, so these are cloud routines rather than CI. The routine prompts live on claude.ai and aren't in the repo.

![One drift-check run in five steps. A cloud routine fires each morning, one per doc. Two research agents run in parallel: a dedicated read-only agent and the built-in claude-code-guide, both reading the official docs page, the CLI reference and the CHANGELOG, with a 0 to 1 confidence on each finding. The run executes every rule in an append-only checklist (32 rules for the settings doc, 18 for subagents), each rule recording the date added and the past miss that created it. It compares findings with the last 25 runs and tags them NEW, RECURRING with the first-seen date, or RESOLVED. Small fixes are applied, structural changes are held, and it commits the doc plus a dated changelog entry. A loop arrow: a miss that no rule caught becomes a new checklist rule.](/assets/images/ccb-drift-loop.svg)

The settings command (`workflow-claude-settings.md`, 243 lines) shows the pattern. Two agents research the same question separately, and where they disagree the run says so instead of quietly picking one. Then the run executes every rule in `changelog/best-practice/claude-settings/verification-checklist.md`. That file is the clever part. Each rule has a check, a depth (from "does this section exist" up to "does this value match across files"), the source to compare against, the date it was added and an **Origin** column saying which miss created it. Rule 1I, added 25 May, says it was written because two skill settings keys had been missing from the doc "across ~45 versions of audits". The command allows new rules and forbids removing or weakening old ones. The settings checklist has 32 rules and the subagents one 18.

The run then reads the last 25 entries of that doc's changelog and tags each finding NEW, RECURRING (with the date first seen) or RESOLVED. That's how a run with no memory of its own avoids flip-flopping on noisy data. The concepts log has 220 runs since 2 March. Its latest entry records Eval Builder as "RECURRING first seen 2026-12-12 — resolved after 6 days". The workflows log notes shields.io blocking requests "for 18th run" and keeps that item on hold rather than editing star counts from bad data. Small additions go in automatically, and structural changes such as renaming a whole section wait for the author. Across all the docs the changelogs add up to about 22,200 lines.

I've written about [instructions that rot as models improve](/notes/2026-12-14-your-claude-md-is-making-claude-worse) and about [how Claude Code's memory works](/notes/2026-12-03-how-claude-code-remembers). This is the most practical answer to both I've seen: a scheduled job that checks a document against its source, plus a list of past mistakes that only grows.

## Where it's weaker than it looks

A lot of the repo is reference material. `best-practice/claude-subagents.md`, `claude-commands.md`, `claude-skills.md`, `claude-cli-startup-flags.md` and most of the 1,482-line `claude-settings.md` are official doc tables, reformatted and version-tagged. That's useful, but the "best practice" label overstates it.

It contradicts itself, and the daily checks don't catch it because each check covers one doc. `best-practice/claude-mcp.md` line 100 puts `"mcp__*"` in `permissions.allow`. `best-practice/claude-settings.md` line 345 says an unanchored allow glob like `"mcp__*"` "is skipped with a startup warning and does not auto-approve anything". All six agents in `.claude/agents/` declare their tool limits under `allowedTools:`, while the repo's own CLAUDE.md lists the field as `tools`. If Claude Code ignores the unknown name, the weather agent's "no network tools" limit isn't enforced. I didn't test that.

Some of it is model output that nobody edited. `reports/learning-journey-weather-reporter-redesign.md` still contains the model thinking aloud ("Wait — let me recount:"). The browser-tools report addresses "the two tools from your screenshots". Three research agents open with a line out of 2023: "I'll tip you $200 for a flawless, zero-drift report… This is critical to my career." The same repo includes Thariq's advice to give skills goals and constraints rather than pressure.

The RPI workflow under `development-workflows/rpi/` runs product-manager, UX, CTO and "constitution" agents through command files of 12 to 17 KB each. Dex's talk, also in the repo, explains why they moved away from that: their planning prompt had grown past 85 instructions, models reliably follow about 150 to 200, and they split it into prompts of fewer than 40. Nothing in the repo reconciles the two. The weather and time examples show the wiring, but the task is one HTTP call, so they don't show why you'd split real work that way.

## What my setup already does

I compared the advice with this blog's repo and my global Claude Code config.

| Practice from the repo | My setup |
|---|---|
| CLAUDE.md under 200 lines | `AGENTS.md` is 182 lines; `CLAUDE.md` is a one-line import of it; global `CLAUDE.md` is 42 |
| Give Claude a way to verify | `npm run build`, CI lint and build on every PR, `check.mjs` for mocks, a dev-server check, SVGs rendered with `qlmanage` before commit |
| Interview, plan, then an independent review | `grilling`, trinary-rapid and trinary-agents with checks fixed at plan time, `/code-review`, [/ship measured](/notes/2026-11-26-claude-code-ship-measured) |
| Subagents for context | 64% of all my tool calls in [a month of counted work](/notes/2026-11-28-claude-code-30-days-of-tool-usage) |
| Worktrees for parallel sessions | This post is being written in a second worktree while another session writes a different post |
| After a mistake, add a rule | `AGENTS.md` rules carry their cause, like "relative paths… the browser gets a 404" |
| Auto mode configured in user settings, keeping `$defaults` | Yes |
| Agentic search over RAG | CodeGraph and grep, no vector index |

That's most of the workflow half. The config half is where I'm behind.

## What I'm starting

**1. Move the commit-attribution rule into settings.** `AGENTS.md` says in prose "Do not add Co-Authored-By lines in commits". The repo's tip, credited to Dani Avila, is that harness behaviour belongs in `settings.json`, where `attribution.commit: ""` is enforced on every commit, rather than in an instruction the model may weigh against others. I have exactly that conflict today: the harness tells the session to add the line, and `AGENTS.md` tells it not to. This is a five-minute change.

**2. Add a project `.claude/settings.json`.** The repo has none, so every session asks again for `npm run build`, `npm run lint` and `node scripts/mocks/template/check.mjs`. I'll check in an allowlist and generate the rest from history with `/fewer-permission-prompts`.

**3. Split `AGENTS.md` with path-scoped rules.** At 182 lines it's close to the 200-line guideline, and most sessions don't need all of it. Writing rules can load only under `content/posts/**` and mock rules only under `public/mocks/**`. The catch is that `.claude/rules/` is Claude-only, and other agents read `AGENTS.md`, so it keeps short pointers to the rule files.

**4. Turn the post checklist into a skill with a Gotchas section.** I run the same steps for every post: frontmatter, series, figure prefix, SVG check and render, `npm run build`. A `new-post` skill would hold them. Its Gotchas would start from rules `AGENTS.md` already spells out: image paths must be absolute or the browser gets a 404, alt text has to state every number in the figure, a new figure prefix has to be checked against the existing ones, and notes filenames use two dashes where posts use one. A PostToolUse hook can check every SVG written for valid XML, which is a check the model shouldn't have to remember.

**5. Drift-check my own Claude Code posts.** This series had 16 posts before this one, about a tool that ships a new version most days. I measured [Code Mode](/notes/2026-11-25-claude-code-mode-tokens-and-time) on 2.1.323 and [/ship](/notes/2026-11-26-claude-code-ship-measured) on 2.1.332. Claude Code is at 2.1.353 today. A weekly routine could compare each post's claims with the Claude Code changelog and file what's stale, with an append-only checklist of what it missed before. This is the biggest item on the list, and the one most directly lifted from the repo.

**6. Use a second model to review plans.** The repo's cross-model workflow is low-tech: Claude writes a phased plan, Codex reviews it against the code and adds "Codex Finding" sections without rewriting the original, then fresh sessions implement and verify, with a commit at each step. Orca can already run Codex as a worker next to Claude, so the plumbing exists. What I haven't done is point it at a plan before work starts.

## What I'm skipping

- **One commit per file.** The repo's CLAUDE.md requires it. With a badge bump and a changelog append on every run, the history is mostly noise. One commit per task suits me better.
- **Small squash-merged PRs.** Boris's numbers are impressive (141 PRs in a day, median 118 lines), but I review my own PRs by hand and [keep several commits on one branch](/notes/2026-12-18-anthropic-prs-doubled-review-vs-mine) as save points. Squashing would throw those away.
- **Sound effects on every hook event.** The repo wires all its hook events to ElevenLabs voice clips. It's a good reference for the event list, but the hooks don't block or check anything.
- **The permissions.** `Bash(*)`, `WebFetch(domain:*)` and Codex at full access with no approvals are reasonable for a docs repo that runs unattended. They aren't a template.
- **Persona workflows.** I already [found that kind of structure costing me more than it caught](/notes/2026-12-14-unhobbling-trinary-agents).

## What it's worth

Read the repo as a dated, sourced index of what the Claude Code team and a handful of heavy users have said, and as a working example of documentation that Claude keeps current on a schedule. Don't read it as a set of checked recommendations: the checking is per document, and the contradictions between documents get through. Its own How to Use section says to read it "as a course, not as a workflow or skill", which is about right.

The first three items on my list are config changes I can make this week. The fourth and fifth are the ones I expect to change how the blog runs, and if the drift check finds stale claims in my older posts, that'll be the next post.

## References

- [shanraisshan/claude-code-best-practice](https://github.com/shanraisshan/claude-code-best-practice) (cloned 19 December 2026, at commit `8836a535`)
- [Settings drift-check command](https://github.com/shanraisshan/claude-code-best-practice/blob/main/.claude/commands/workflows/best-practice/workflow-claude-settings.md) and [its verification checklist](https://github.com/shanraisshan/claude-code-best-practice/blob/main/changelog/best-practice/claude-settings/verification-checklist.md)
- [Why the harness is important](https://github.com/shanraisshan/claude-code-best-practice/blob/main/reports/why-harness-is-important.md)
- [Cross-model (Claude Code + Codex) workflow](https://github.com/shanraisshan/claude-code-best-practice/blob/main/development-workflows/cross-model-workflow/cross-model-workflow.md)
- Boris Cherny, [13 tips from a surprisingly vanilla setup](https://x.com/bcherny/status/2007179832300581177), 3 January 2026
- Thariq, [Lessons from building Claude Code: how we use skills](https://x.com/trq212/status/2033949937936085378), 17 March 2026
- Thariq, [session management and the 1M context window](https://github.com/shanraisshan/claude-code-best-practice/blob/main/tips/claude-thariq-tips-16-apr-26.md), 16 April 2026 (the repo's copy of the thread)
- Dex Horthy, [Everything we got wrong about Research-Plan-Implement](https://youtu.be/YwZR6tc7qYg), MLOps Community, 24 March 2026
- Dani Avila on [attribution in settings.json](https://x.com/dani_avila7/status/2036182734310195550)
- Claude Code docs: [settings](https://code.claude.com/docs/en/settings), [memory and rules](https://code.claude.com/docs/en/memory), [routines](https://code.claude.com/docs/en/routines)
