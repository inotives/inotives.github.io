---
title: "Unhobbling my own agent workflow: what trinary-agents gets wrong by Anthropic's playbook"
date: 2026-12-14
tags: [claude, claude-code, ai-agents, agent-harness, code-review, verification, trinary-agents]
summary: "My trinary-agents skill runs every task through a project manager, a worker and an independent reviewer. Read against three Anthropic engineering posts, on unhobbling harnesses, code review and verification, most of that structure is the kind they now call an anti-pattern. My own records agree: 34 handoffs and 16,824 words of paperwork for 7 tasks, 53% of it project-manager bookkeeping, and 6 of 7 tasks approved on the first review. What the three posts say, where trinary breaks their advice, what stays, and the revamp I plan for trinary-agents and trinary-rapid."
series: ai-engineer-with-claude
series_order: 1
---

# Unhobbling my own agent workflow: what trinary-agents gets wrong by Anthropic's playbook

This is the ninth note in the **AI engineer with Claude** series. The [eighth](/notes/2026-12-14-your-claude-md-is-making-claude-worse) took Anthropic's [Unhobbling agent harnesses](https://claude.dev/blog/unhobbling-agent-harnesses/) to my CLAUDE.md files and cut 15% of this site's `AGENTS.md`. That was the easy target. The harder one is [trinary-agents](https://github.com/inotives/trinary-agents), the skill pack I use for most planned work, because it isn't a file of hints. It's a whole workflow, and nearly every rule in it was written to stop a model from cutting a corner.

Two more posts from the Claude Code team sharpened the question: [How the Claude Code team does code review](https://claude.dev/blog/solving-code-review-at-anthropic/) and [How the Claude Code team thinks about verification](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/). Read together, the three describe how Anthropic builds and checks code with agents today. Trinary was designed around how agents behaved a year earlier.

Short version:

1. **Anthropic reviews every PR with AI, but sizes human review by risk and caps the rounds.** Most Claude Code PRs merge with at most one human, who can be the author. Review rounds are capped at three.
2. **Verification means running the change**, with checks the change itself can't edit, run once and stamped on the commit. Stacking extra reviewers is worse than tuning one.
3. **trinary-agents breaks six of the patterns they warn about.** A reviewer on every task, checks run twice, fixed roles that mirror an org chart, a prescribed state machine, 68 unexplained "never / do not / only", and acceptance checks the worker could change.
4. **My own records show the cost.** 34 handoffs and 16,824 words of records for 7 tasks. 53% of the handoffs are project-manager bookkeeping. 6 of 7 tasks passed review on the first try.
5. **The approvals at both ends stay.** Plan approval, human acceptance, no push or merge without asking, and one fresh-context review of the finished work all match what Anthropic still does. The per-task ceremony in the middle goes.

## What trinary is

I've written about trinary [before](/notes/2026-10-20-from-agent-rig-to-trinary-agents), so briefly. `trinary-agents` handles bigger features: the main agent acts as project manager, interviews me one question at a time until the plan is decision-complete, waits for my approval, breaks the plan into a dependency graph of tasks, and dispatches them one at a time. Each task goes to a worker subagent, then to a reviewer subagent that didn't write the code, and every step leaves an append-only Markdown handoff. `trinary-rapid` is the small-change version: the same interview and approval, the main agent implements, one independent review, a rendered report, my acceptance.

In my [30-day tool count](/notes/2026-11-28-claude-code-30-days-of-tool-usage), a trinary-agents session launched about 21 subagents making roughly 580 tool calls. I [described that](/notes/2026-12-08-reading-summaries-not-code) as the system doing the reading so I don't have to. This post asks how much of that reading was needed.

## Three posts, one direction

**[Unhobbling agent harnesses](https://claude.dev/blog/unhobbling-agent-harnesses/)** (Lance Martin, 8 December) I covered last time. The short form: structure written for weaker models now over-constrains stronger ones. On Anthropic's toy support desk, a reviewer on every tool call raised cost per ticket by 89%, a mandated specialist sub-agent by 55%, and a re-check after every refund by 23%. None improved accuracy. The post's advice is to give the goal, the reasons and the completion criteria, run one check on finished work, and "avoid fixed roles that mirror the org chart."

**[How the Claude Code team does code review](https://claude.dev/blog/solving-code-review-at-anthropic/)** (Addy Osmani, Morgan Westlee Lunt and Qing Wang, 15 October) starts from a reframing I like: "did a human read the code?" is the wrong question. The right one is "what could go wrong with this change, and which check, automated or human, is the right one to catch it?" Their setup:

- Every PR gets AI review. Several agents hunt bugs in parallel, a separate group votes on each finding, and only findings with enough agreement get posted, tagged **Important**, **Nit** or **Pre-existing**. A separate security pass runs too.
- Human review is tiered by risk, and a classifier sets the tier from the change, not the author. Docs and flagged additive changes need no human approval. Ordinary changes need one person; the riskiest paths need two. "An agent's approval never counts as a person's."
- They hit the failure mode every agent-reviews-agent loop hits: one PR went through "more than fifty rounds of review and fixes overnight." About 59% of what the reviewer kept flagging was code that had been there since its first pass. The fixes were a three-round cap, diff-only re-review after the first passes, flagging a bug class instead of one line, and never repeating a posted finding. Passing after one round went from 65% to 78%, and mean reviews to pass from 2.08 to 1.32.

From June to September, merged PRs to Claude Code more than doubled while the share reverted fell by more than 40%.

**[How the Claude Code team thinks about verification](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/)** (Addy Osmani, 16 November) argues that verification loops are what let you delegate at all: without them "you can really only run one or two Claudes at a time, because you have to check everything yourself." Its rules:

- **Verification means running the change**, end to end, in the real app. Unit tests are faster, but "it's possible to pass them and still break the feature."
- **"Changes can't modify their own checks."** Their reviewer config is read from the base branch, never from the PR.
- Every commit is stamped with how it was verified, and "none" is a valid stamp.
- After three failed rounds, Claude stops and brings in a human.
- "We don't try to improve reviews by stacking on more reviewers." Tuning the primary reviewer beats adding a second.
- "Test suites, verification steps and .md files only grow if you let them, so we tidy them up on a routine."

All three are Anthropic describing its own internal practice, mostly with internal numbers. They point the same way, though: check the finished work properly, once, with evidence, and spend human attention where the risk is.

## Where trinary-agents breaks the advice

![Table. Review at every step: a reviewer subagent on every task; change to one feature-level review, with per-task review only on risky paths. Redundant verification: the reviewer re-runs the worker's checks; change to one verify command run once, with the reviewer reading the evidence. Fixed roles and forced delegation: project manager, worker and reviewer, every task sent to a worker; change to the main agent building and delegating for context or parallel work. Prescribed process: 7 statuses, 4 handoff templates and a 5-branch loop; change to goal, reasons and done-criteria with one progress log. Boosters without reasons: 68 uses of never, do not or only in 5,293 words; change to plain rules with reasons, under 2,000 words. Checks the change can edit: acceptance checks live on the working branch; change to checks fixed at the plan commit and read from there.](/assets/images/tv-map.svg)

**Review at every step.** Step 5 of the skill starts a reviewer for every task that a worker completes. That's the "redundant review steps" pattern almost word for word: the unhobbling post describes Anthropic's own harness moving from an evaluator after each build stage (Opus 4.5) to one final completion check (Opus 4.6).

**Checks run twice.** I was proud of this rule when I wrote it: "The reviewer treats the worker's 'Checks run' as claims: it runs the checks that prove the acceptance criteria itself." It came from a real problem. Older models claimed tests passed when they hadn't run them. The verification post solves the same problem differently: checks run automatically, from a place the agent can't edit, and the result is stamped. Then nobody needs to re-run anything on trust.

**Fixed roles.** Project manager, worker, reviewer is an org chart. Every task goes to a worker, even a ten-line one, and only one task runs at a time even when three are ready. `trinary-rapid` already dropped this: the main agent implements and delegates only for parallel or heavy-reading work. Both rapid runs in my records delivered, and both were stamped `self-verified`, with no independent reviewer at all.

**Prescribed process.** The skill is 5,293 words. It defines 7 task statuses, 5 feature statuses, 4 handoff templates, a 5-branch dispatch loop, and a rule to rebuild the dashboard after every status change. A lot of that is the "telling Claude how to solve problems" pattern. The model has to follow my state machine instead of planning its own work.

**Rules without reasons.** The skill uses "never", "do not" or "only" 68 times. Some are hard limits I want: never merge without asking. Others, like "Dispatch only one task at a time, even when multiple tasks are ready", give no reason, so a newer model can't tell when the rule no longer applies.

**Checks the change can edit.** Acceptance checks live in the plan README on the feature branch, the same branch the worker commits to. Nothing in the skill stops a worker from adjusting a check to match what it built. I've never seen it happen, but the verification post treats this as a broken check by definition.

## What my own records say

The skill repo is public and keeps its own workflow records, so I counted them. There are two trinary-agents features with 7 tasks between them, both run in October on the skill's own codebase.

![Stacked squares per task showing handoff files by role across two trinary-agents features. IP-0002 T-0001 and T-0002: 3 project-manager, 1 worker, 1 reviewer handoff each, approved. IP-0003 T-0001: 4 project-manager, 2 worker, 2 reviewer, one rework round then approved. IP-0003 T-0002 to T-0005: 2 project-manager, 1 worker, 1 reviewer each, approved. In total 34 handoffs over 7 tasks: 18 project-manager (53%), 8 worker, 8 reviewer; 16,824 words of workflow records, about 2,400 per task. 6 of 7 tasks passed review on the first try.](/assets/images/tv-records.svg)

Thirty-four handoff files, and 18 of them are the project manager writing down that it dispatched something or changed a status. The records total 16,824 words, about 2,400 per task. For comparison, the `trinary-rapid` skill that one of those features built is 3,172 words.

Six of the seven reviews approved on the first try. On its own that says the per-task review was mostly a rubber stamp. The seventh is the interesting one. IP-0003 T-0001 was the scaffold for `trinary-rapid`: the templates and rules every later task built on. The reviewer sent back three blocking findings. The report template had an undefined `reviewer` value for self-verified work. Resuming a run with every step ticked skipped the review. And the final commit step didn't handle a git-ignored workspace. All three were gaps in the spec, and all three would have spread into tasks 2 to 5 if they'd gone through.

So review earned its keep exactly once, on the task that set the pattern for the rest. That's an argument for review by risk, not for no review. It matches where Anthropic draws the line: code that others will copy, and the high-risk paths, get the closer look.

## What stays

A fair amount of trinary matches what Anthropic still does, and I'm keeping it:

- **Plan approval before any code, and explicit human acceptance at the end.** The unhobbling post says to keep required approvals. The code review post keeps humans for "deciding whether to build it" and reading the evidence.
- **No push, merge or acceptance without asking.** These are hard limits, not crutches.
- **One fresh-context review of the finished work.** Anthropic runs AI review on every PR. The anti-pattern is reviewing every step, not reviewing at all.
- **The three-round cap.** Trinary already escalates to me after the third rework round, the same number Anthropic landed on.
- **Durable records for resuming.** A fresh session has to be able to pick up an interrupted feature. That needs a record, just a smaller one.
- **The one-question-at-a-time interview.** That's how I want to be asked, not a patch for a model weakness. Its 300-word description can shrink to its goal and reason.

## The revamp

![Two flow diagrams. Today: plan and approval, then each task runs project manager, worker and reviewer in turn, with the reviewer re-running checks and up to three rework rounds, one task at a time, about five handoffs per task, seven statuses and a dashboard rebuilt after each change, then the human. Planned: plan and approval with the checks fixed at that commit, then the main agent builds the tasks and uses subagents for context or parallel ready tasks, then one verification run of the feature end to end with the evidence stamped, then one review of the whole feature with findings tagged Important, Nit or Pre-existing, diff-only re-review and at most three rounds, then the human. Per-task review stays only for risky paths named in the plan.](/assets/images/tv-flow.svg)

For **trinary-agents**:

1. **One review per feature, sized by risk.** One fresh-context review of the whole feature diff before acceptance. Per-task review only for paths the plan names as risky: auth, CI workflows, migrations, release scripts, and the first task that sets a pattern. Findings are tagged Important, Nit or Pre-existing, and only Important blocks. After the first round, re-review only the new diff.
2. **Verify once, with checks the work can't edit.** The plan's acceptance checks become a runnable verify command, fixed in the plan commit. The reviewer reads the checks from that commit, not the branch. Wherever possible the command runs the feature end to end. The report stamps what was run, including "none".
3. **Drop the org chart.** The main agent builds. It delegates when a task needs its own context, or runs ready tasks in parallel when they don't touch the same files. The project manager stops being a role and becomes the main agent's own bookkeeping.
4. **One progress log instead of handoff files.** Keep the task list and dependencies, cut the per-role handoff files and most of the statuses, and generate the dashboard on demand.
5. **Rewrite the skill as goals, reasons and done-criteria.** Aim for under 2,000 words, and give every hard rule its reason.

For **trinary-rapid**, which is already closer:

1. **Review when the change needs it.** A docs-only or low-risk change can rely on the verify command and the `self-verified` stamp the report already supports; my two rapid runs used that stamp already. Code changes keep the independent review.
2. **Fix the verify command at the plan commit,** as above.
3. **Loosen the report validator.** Today it checks section names and table columns exactly, so the agent spends turns fixing format. It only needs the outcome, the checks, the review stamp and the pending issues.
4. **Shorten the interview and fit-check text** to their goals.

For both, prune on a schedule, the way the verification post describes. Every rule the revamp keeps should say why it exists, so the next model upgrade can be audited the same way.

## How I'll know it worked

The unhobbling post ends on "measure your own harness with evals before and after", and so do I. The plan is to run the same small feature through the current version and the revamped one, and compare:

- tokens and wall-clock time per feature
- review rounds, and how many findings were Important versus Nit
- whether either version lets a bug through to my acceptance check

The records above are the "before". The follow-up post will have the "after".

## Caveats

- **A small sample.** Two trinary-agents features, 7 tasks, and both built the skill pack itself. A different codebase with riskier code may need more review.
- **Anthropic's numbers are internal.** The convergence figures, revert rates and support-desk costs come from Anthropic describing its own systems. None has been reproduced outside.
- **The revamp is a plan.** Nothing here is built or measured yet. The one real review catch in my records is a reminder that cutting review has a cost, which the measurement has to show is worth paying.

## References

- Lance Martin, [Unhobbling agent harnesses](https://claude.dev/blog/unhobbling-agent-harnesses/), claude.dev, 8 Dec 2026
- Addy Osmani, Morgan Westlee Lunt and Qing Wang, [How the Claude Code team does code review](https://claude.dev/blog/solving-code-review-at-anthropic/), claude.dev, 15 Oct 2026
- Addy Osmani, [How the Claude Code team thinks about verification](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/), claude.dev, 16 Nov 2026
- Claude Code docs: [Code Review customization (REVIEW.md)](https://code.claude.com/docs/en/code-review-customize), [hooks](https://code.claude.com/docs/en/hooks), [/goal](https://code.claude.com/docs/en/goal)
- [inotives/trinary-agents](https://github.com/inotives/trinary-agents) (trinary-agents 1.2.0, trinary-rapid 1.1.0; workflow records in `trinary-workspace/`)
- Earlier in this series: [Your CLAUDE.md is making Claude worse](/notes/2026-12-14-your-claude-md-is-making-claude-worse), [30 days of Claude Code, counted](/notes/2026-11-28-claude-code-30-days-of-tool-usage), [I read the summary, then I run it](/notes/2026-12-08-reading-summaries-not-code)
- Earlier trinary notes: [From AgentRig to Trinary Agents](/notes/2026-10-20-from-agent-rig-to-trinary-agents), [Elephants, Goldfish and my trinary workflows](/notes/2026-11-02-elephants-goldfish-and-trinary-agents)
