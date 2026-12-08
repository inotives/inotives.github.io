---
title: "I read the summary, then I run it: how AI labs check code nobody reads line by line"
date: 2026-12-08
tags: [ai-agents, claude-code, codex, code-review, developer-workflow, ai-engineering, verification]
series: ai-engineer-with-claude
summary: "I stopped reading my agents' code line by line some months ago. I read the summary, then I run the thing and watch it work. It turns out the teams building the models got there first: Anthropic's Claude Code team lets a classifier decide whether a change needs zero, one or two human reviewers, and an OpenAI team shipped about a million lines with no hand-written code and optional human review. What they check instead of reading, what my own repos do, where reading by hand still matters, and what the switch costs."
---

A post on Level Up Coding caught me this week: [I Barely Read My AI's Code Anymore. Here's What I Check Instead](https://levelup.gitconnected.com/i-barely-read-my-ais-code-anymore-here-s-what-i-check-instead-d0ca8e4573af). The author is a lead principal data scientist who used to read every line their AI wrote and gradually stopped. They hadn't stopped thinking, they said. Their thinking had moved: they now sketch the program's flow as boxes and arrows, because a misplaced piece jumps out of a picture faster than out of a diff, and they see their job as reviewing results and steering.

That's my week too. When an agent finishes a change, I read the summary it writes, then I run what I call a human check: I open the page, run the command, query the table, and see with my own eyes whether it does what the summary says. I haven't read most of the diffs behind my last month of merged PRs.

That felt like a confession, so I went looking for how the people who build these models work. They're further along than I am, and they've written it down.

Short version:

1. **The labs didn't stop reviewing. They changed who reads.** Anthropic's Claude Code team runs automated review on every PR and lets a classifier decide whether a change needs zero, one or two humans. An OpenAI team built about a million lines with zero written by hand, and human review was optional.
2. **Running it replaced reading it.** OpenAI's agents drive the app in a browser and record a video of the bug and the fix. Simon Willison's rule: if you haven't seen the code do the right thing yourself, it doesn't work.
3. **Reading by hand survives where mistakes are expensive.** Billing, auth, CI config, migrations, and code that sets a pattern others will copy.
4. **My own repos already work this way**, I just hadn't drawn it. Subagents made 64% of my tool calls last month. I read plans and reports, and I run the result.
5. **It costs something real.** Developers who learned a library with AI scored 50% on a comprehension quiz against 67% by hand. Reading was how you learned the codebase.

## The speed problem

The old loop worked because I could read about as fast as code arrived. Autocomplete gave me a few lines, I read them, I kept going. An agent hands me four hundred lines across nine files in the time it takes to make coffee, and it'll do that six times today.

![Two flows. Before: I write with AI suggestions, I read every line, tests run, I merge. Now: I state intent and acceptance checks, the agent writes hundreds of lines in minutes, the agent checks with tests, lint and a reviewer agent, it writes a summary with evidence, I run a human check by using the thing, and I merge. Line-by-line reading moved to machines; my time moved to the two ends. The summary is written by the same agent that wrote the code.](/assets/images/rv-old-vs-new-loop.svg)

Werner Vogels, Amazon's CTO, has a name for the gap: **verification debt**. When you write code, you understand it as you type. When a machine writes it, that understanding has to be rebuilt during review, and rebuilding is slower than writing. You can pay the debt down by reading everything, which caps your speed at your reading speed. Or you can change what "checked" means.

Everyone I found changed what checked means. They did it in different ways.

## What the labs actually do

![Comparison table. Anthropic Claude Code team: Claude writes about 90%; automated review on every PR and a classifier sets 0, 1 or 2 human approvers; humans keep whether to build, billing, auto-updater, CI and pattern-setting architecture; merged PRs roughly doubled and reverts fell over 40%, self-reported. OpenAI harness team: Codex wrote about a million lines with zero by hand; agent-to-agent review with human review optional; humans keep intent, acceptance criteria and the harness; 3.5 PRs per engineer per day and human QA became the bottleneck. Perplexity: AI tools compulsory; the CTO reportedly said stop looking at code; humans keep architecture, review and production sign-off. Simon Willison: no longer reviews every line, even for production; keeps seeing it work himself. This blog: subagents make 64% of tool calls; I keep plan approval, the report, the human check and the merge.](/assets/images/rv-lab-workflows.svg)

The table is the summary. A few details didn't fit in it and are worth knowing.

**Anthropic.** In October the Claude Code team published how they review code when Claude writes about 90% of Claude Code. I couldn't open the original, so these details come from [InfoQ](https://www.infoq.com/news/2026/10/anthropic-code-review/) and other write-ups. The bit that stuck with me: nobody on the team holds a complete mental model of the codebase, and they don't think anyone needs to. Before changing something, an engineer asks Claude to explain that slice. They call "did a human read the code?" a weak proxy for the real question, which is what could go wrong with this change and which check, automated or human, should catch it. They're honest about the failures too. One PR went through more than fifty automated review rounds overnight, and about 59% of what the reviewer kept flagging was code that was already there. They also don't yet have a circuit breaker that tightens approvals automatically when review metrics get worse.

Boris Cherny, who leads Claude Code, told a Fortune audience in June he hadn't written a line of code by hand in about eight months. He uninstalled his IDE. Company-wide, Anthropic puts the AI-written share at 70–90%. Its own survey of 132 engineers from a year earlier is the more sobering read: they used Claude in about 60% of their work but could *fully* hand off only 0–20% of it. What they handed off was work that's easy to verify. That's the whole trick, really.

**OpenAI.** Ryan Lopopolo's [Harness engineering](https://openai.com/index/harness-engineering/) post is the most detailed account anyone has published. Three engineers, growing to seven, built an internal product in five months: about 1,500 merged PRs, roughly a million lines, none typed by a person. They treated writing code by hand as a failure. If a human had to step in, the harness was missing something, and fixing the harness was the job.

What replaced reading is concrete. Codex boots the app per worktree, drives it through Chrome DevTools, and for a bug fix records a video of the failure and another of the fix. Each worktree has its own logs, metrics and traces the agent can query, so a prompt can say "make sure startup takes under 800 ms" and the agent can check. Custom linters print fix instructions into their error messages. A short `AGENTS.md`, about 100 lines, points into a `docs/` folder that a doc-gardening agent keeps current. Agents review each other's PRs. "Humans may review pull requests, but aren't required to."

Two admissions in that post matter more than the million lines. Before they automated cleanup, the team spent every Friday, a fifth of the week, cleaning up what they called AI slop. And as throughput went up, "our bottleneck became human QA capacity." They stopped reading the code, but checking whether the product worked still took human time, and that's where the time went.

**Perplexity.** CEO Aravind Srinivas made AI coding tools compulsory in 2025 and talked about tasks dropping from "three, four days" to "one hour". In the same breath he admitted the tools add bugs engineers don't know how to fix. The CTO reportedly told engineers to stop looking at code; that's second-hand and Perplexity hasn't confirmed it. Their research report on agent-built search infrastructure is more careful: two engineers and hundreds of agents in two months, with humans still owning architecture, review and the decision to put it in production.

**Simon Willison.** The most honest account is his, from May: [Vibe coding and agentic engineering are getting closer than I'd like](https://simonwillison.net/2026/May/6/vibe-coding-and-agentic-engineering/). He admits he no longer reviews every line, "even for my production level stuff". He treats the agent like another team's service: a black box he trusts until it does something odd, and only then does he go and read its code. What he wants as evidence is use: "I want somebody to have used the thing." He also names the worry I have. This is normalisation of deviance, and "there's a risk that I'll trust it at the wrong moment in the future and get burned." Polished tests and tidy code used to tell you someone cared. Now he can't tell from looking, even on his own projects.

His older rule from December is the one I'd pin above a desk: [your job is to deliver code you have proven to work](https://simonwillison.net/2025/Dec/18/code-proven-to-work/). Two steps, neither optional. A manual test, with the commands and output (or a screen recording) pasted into the PR, and an automated test that fails if you revert the change.

None of these people stopped checking. Reading the diff just stopped being the main way they check.

## Not every line is equal

Every account above draws a line somewhere. Anthropic draws it with a classifier, OpenAI with merge gates and linters, Willison by instinct. Put side by side, they draw it in roughly the same place.

![Three risk bands. Read it by hand: money such as billing and balances; auth, secrets and permissions; irreversible data like migrations and deletes; CI, deploy and release config; a new pattern others will copy; anything the agent can't undo. Skim it then run it: business logic and calculations; new dependencies; public APIs and data contracts; diffs much bigger than the ask; error handling on hot paths; anything touching user data. Run it, don't read it: UI and copy; docs and blog posts; internal tools and scripts; tests the agent added; refactors behind passing checks; prototypes.](/assets/images/rv-risk-tiers.svg)

The top band is about blast radius and undo. A wrong button colour costs a redeploy. A wrong migration on a balances table costs a weekend and an apology. CI config sits up there for a less obvious reason: it's the thing that checks everything else, so a bad change there quietly turns off your safety net. Anthropic keeps humans on its CI workflows even when the classifier says a change is low risk.

"A new pattern others will copy" is the one I'd have missed. OpenAI found that Codex copies whatever patterns already exist in the repo, good or bad. One sloppy abstraction the agent invents today becomes the template for the next twenty changes. That's worth five minutes of reading even when the change itself is harmless.

## How it actually works here

I wanted to know whether my own habit was a real workflow or just laziness with good excuses. So I looked at what my repos actually do, using the month of transcripts I counted for [30 days of Claude Code](/notes/2026-11-28-claude-code-30-days-of-tool-usage) and the runs from [/ship, measured](/notes/2026-11-26-claude-code-ship-measured).

![Nine steps in two rows. 1 Prompt: one paragraph, the goal, me. 2 Interview: about 11 questions a session that I answer. 3 Plan and acceptance checks with commands, I approve. 4 Subagents build: about 21 per session and about 580 tool calls. 5 Reviewer agent that didn't write the code runs the checks itself. 6 Report: checks table with command, result and evidence. 7 Human check: npm run dev on port 8551 and click through, me. 8 /ship: push, code-review and watch CI lint and build. 9 Merge: me, Claude is blocked from merging. What I read: the plan and the report. What I run: the thing itself.](/assets/images/rv-our-pipeline.svg)

Most planned work goes through my trinary skills. `trinary-agents` handles bigger features with a project manager, workers and a reviewer; `trinary-rapid` handles the one-sitting ones. Either way, the shape is the same, and the human parts sit at the ends:

- **Before any code exists**, the agent interviews me, about 11 questions per session, and writes a plan with acceptance checks. Each check carries a command where possible. Approving that plan is the most important review I do, because it decides what "done" means before anyone can fudge it.
- **In the middle, I'm mostly absent.** A trinary-agents session launches about 21 subagents and they make roughly 580 tool calls between them. Across the month, subagents made 64% of all 69,808 tool calls. Then a reviewer subagent that wrote none of the code gets the plan, the diff and the checks, and reruns the checks itself.
- **After**, I get a report: a table with each acceptance check, the command or method, the result and the evidence, plus a list of pending issues the agent found but didn't fix. That table is what I read instead of the diff.
- **Then the human check.** For this blog that means `npm run dev`, opening `localhost:8551` and clicking through the change. For a data job it means running the query against real data and eyeballing the numbers. If what I see doesn't match the report, it goes back with a description of what I saw.
- **Then `/ship`** pushes the branch, opens the PR, runs `/code-review` and watches CI, which for this repo is `npm run lint` and `npm run build` on every PR. When I tested it with planted bugs, the review caught all three and fixed them before I'd opened the PR.
- **I merge.** Claude Code blocks merge, approve and force-push commands while it acts on its own, and in a repo without branch protection, like this one, that block is the only thing stopping it.

Looking at the list, there's more machinery in it than I'd have guessed. Two details do most of the work.

The first is that **the summary is a trust surface**. The report is written by the same system that wrote the code, and it'll describe its own work generously if you let it. The trinary skills carry a rule I'd forgotten writing: "Never report self-verified work as independently reviewed." The report says whether an independent reviewer ran the checks or the main agent checked itself, and which checks were rerun versus taken on faith. When I read a report, the evidence column is the bit I trust. The prose summary I mostly skim.

The second is that **the browser is my most-used tool for exactly this reason**. Claude in Chrome made 64% of all MCP calls last month, nearly 3,000 of them. That's the agent doing its own version of the human check, taking screenshots of the page it just built and reading the console, before I do mine. Two passes of "does it actually work", one by the agent and one by me, catch more than one careful read of a diff ever did for me on UI work.

Where I still read: anything in the top band. A schema change in a data platform, anything touching credentials, the GitHub Actions workflows. And when a diff comes back much larger than what I asked for, I read the file list before anything else. Size is the cheapest signal there is that the agent went somewhere I didn't send it.

## What it costs

None of this is free, and it'd be dishonest to write the upbeat half only.

![Three cards. Understanding: developers learning a new library scored 50% on a quiz with AI versus 67% by hand, biggest gap in debugging; Anthropic randomized trial, 52 developers, January 2026. Discipline: 96% don't fully trust AI code but only 48% always check it before committing; Sonar State of Code survey of over 1,100 developers. Review noise: 59% of what a reviewer bot kept flagging was pre-existing code, and one PR went through more than 50 rounds overnight; Claude Code team, as reported.](/assets/images/rv-costs.svg)

**Understanding.** Anthropic ran a randomised trial in January: 52 mostly junior developers learning Trio, an async Python library. The AI group finished barely faster and scored 50% on the follow-up quiz against 67% for the group that coded by hand, with the biggest gap on debugging questions. The subgroup detail is the useful part. People who asked the AI to explain what it generated scored 86%. People who just delegated scored 39%. Not reading the code is fine. Not understanding the system is a different thing, and Anthropic's own team plugs that gap by asking Claude for an explainer before touching a slice. I've started doing the same in an unfamiliar repo, and the boxes-and-arrows diagram from the Level Up post is a good format for it.

**Discipline.** Sonar's survey of 1,100 developers found 96% don't fully trust AI-written code, yet only 48% always check it before committing. (Sonar sells code-checking tools, so take the framing with salt; the gap still rings true.) Not reading is a decision. Not checking happens by default, and in practice the two blur together quickly.

**Review noise.** Automated review isn't free attention. The Claude Code team's reviewer burned fifty rounds on one PR and spent most of its energy flagging code nobody had touched. When the checks are noisy, people learn to ignore them, and an ignored check is worse than none because it still looks like coverage.

**Identity.** Annie Vella's essay on the [software engineering identity crisis](https://leaddev.com/career-development/engineers-grieve-a-job-that-no-longer-exists) found 77% of engineers write less code than before and about half worry their core skills are becoming secondary. Anthropic's own engineers said much the same in its internal survey, including one who described "coming to work to put myself out of a job". I don't feel that yet. I do notice I enjoy a different part of the work now: designing the checks, and the satisfaction of a human check that passes first time.

## Where the thinking went

The Level Up author said they hadn't stopped thinking, and that matches what I see. The thinking moved to places that are easy to miss because nothing gets typed there:

- **What done means.** Acceptance checks with commands, written and approved before the code. This is most of my review now.
- **Which check catches what.** The risk bands. Deciding a change belongs in the top band is a judgement call no classifier makes perfectly.
- **The harness.** OpenAI's engineers spent their time on linters, docs and observability so the agent could check itself. My version is smaller: skills that encode a repo's process, a CI that lints and builds every PR, a report template with an evidence column.
- **Reading the evidence, not the prose.** A screenshot, a command's output or a test that fails on revert counts. "All checks pass" in a summary doesn't, until something backs it up.
- **Using the thing.** Willison's line again: somebody has to have used it. Usually that somebody is me, for two minutes, in a browser.

So yes, I barely read my AI's code anymore. I read more plans than I used to, I read every report, and I run everything. I'm not sure that's less work. It's different work, and it scales with how many things I can check rather than how fast I can read.

## Caveats

- **The lab accounts are self-reported.** Anthropic's review numbers come from secondary coverage of a post I couldn't open, and teams write up what worked. OpenAI's post gives no defect rates or incident data.
- **The Perplexity CTO quote is unconfirmed.** It comes from reporting, not from Perplexity.
- **The labs are a favourable case.** They have the best models first, repos built for agents, and people who wrote the tools. Anthropic and OpenAI both say their results may not generalise without similar investment.
- **My numbers are one person's month.** The 64% and the per-session figures come from my own transcripts, counted for an earlier post.
- **I haven't read the full Level Up article.** It's behind Medium's paywall; I've described only what's visible publicly.

## References

- [I Barely Read My AI's Code Anymore. Here's What I Check Instead](https://levelup.gitconnected.com/i-barely-read-my-ais-code-anymore-here-s-what-i-check-instead-d0ca8e4573af), Level Up Coding (paywalled)
- [Anthropic Says Nobody Needs a Mental Model of Claude Code. Practitioners Are Testing That](https://www.infoq.com/news/2026/10/anthropic-code-review/), InfoQ, on the Claude Code team's review process
- [How the Claude Code Team Does Code Review: Risk Tiers and Round Caps](https://www.developersdigest.tech/blog/claude-code-team-code-review-risk-tiers-2026), Developers Digest
- [Boris Cherny on no longer writing code by hand](https://fortune.com/2026/06/11/anthropic-claude-boris-cherny-doesnt-write-code-by-hand-anymore/), Fortune
- [How AI is transforming work at Anthropic](https://www.anthropic.com/research/how-ai-is-transforming-work-at-anthropic), Anthropic
- [How AI assistance impacts the formation of coding skills](https://www.anthropic.com/research/AI-assistance-coding-skills), Anthropic, and the paper [arXiv 2601.20245](https://arxiv.org/abs/2601.20245)
- [Harness engineering: leveraging Codex in an agent-first world](https://openai.com/index/harness-engineering/), OpenAI
- [Perplexity CEO says AI coding tools cut work from four days to one hour](https://www.entrepreneur.com/business-news/perplexity-ceo-ai-coding-tools-transformed-the-way-we-work/494663), Entrepreneur
- [Perplexity Teammates and agent orchestration](https://thenewstack.io/perplexity-teammates-agent-orchestration/), The New Stack
- [Vibe coding and agentic engineering are getting closer than I'd like](https://simonwillison.net/2026/May/6/vibe-coding-and-agentic-engineering/), Simon Willison
- [Your job is to deliver code you have proven to work](https://simonwillison.net/2025/Dec/18/code-proven-to-work/), Simon Willison
- [Most devs don't trust AI-generated code, but fail to check it anyway](https://www.theregister.com/2026/01/09/devs_ai_code/), The Register, on Sonar's survey
- [You can't verify all the AI-generated code](https://leaddev.com/ai/you-cant-verify-all-the-ai-generated-code), LeadDev, on verification debt
- [Engineers grieve a job that no longer exists](https://leaddev.com/career-development/engineers-grieve-a-job-that-no-longer-exists), LeadDev, on Annie Vella's essay
- On this site: [30 days of Claude Code, counted](/notes/2026-11-28-claude-code-30-days-of-tool-usage) and [/ship, measured](/notes/2026-11-26-claude-code-ship-measured)
