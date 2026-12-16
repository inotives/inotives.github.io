---
title: "Software factories with AI agents: how OpenAI, Anthropic and Stripe run them, and which parts trinary-agents has"
date: 2026-12-16
tags: [software-factory, ai-agents, claude-code, codex, loop-engineering, code-review, trinary-agents]
summary: "A software factory is a loop that turns a queue of work into shipped changes and turns production problems back into work. The term dates from 1968, and coding agents brought it back in 2026. I read how OpenAI, Anthropic, Stripe, StrongDM and Socket describe theirs, including a paper that counted one factory's output: 704 issues, 450 fixes, at least 25 of them wrong. Then I mapped my trinary-agents workflow onto the same eight stations. It covers seven, runs one feature at a time, and doesn't watch production."
series: ai-engineer-with-claude
series_order: 1
---

# Software factories with AI agents: how OpenAI, Anthropic and Stripe run them, and which parts trinary-agents has

This is the eleventh note in the **AI engineer with Claude** series. The [tenth](/notes/2026-12-16-what-agent-team-size-buys) measured my trinary-agents workflow and found that one builder plus one reviewer used about half the tokens of the three-role version. This one is about the bigger idea that workflow belongs to, the software factory. Gergely Orosz [nominates the term](https://newsletter.pragmaticengineer.com/p/what-is-a-software-factory) as the software engineering phrase of 2026, Cursor and Factory.ai sell the idea, and people use it for anything from a cron job to a company with no code review.

Trinary looks like a small one: work goes in, agents build it, checks and a reviewer gate it, and the loop repeats for the next feature. I wanted to know how far that comparison holds.

Short version:

1. **A software factory is a loop around delivery.** Work comes from a queue, agents build and check it, something decides whether it ships, and production feeds new work back in.
2. **The first attempt standardised people.** It ran from 1968 into the 1970s and 80s, and the US version came apart when an unfamiliar project arrived.
3. **The companies I read about mostly agree on building and checking.** They differ on who starts the work and who lets it ship.
4. **The one factory I found with published counts produced wrong fixes at a rate of at least 5.6%**, and nobody reopened the issues.
5. **Trinary is one workstation with a person at both ends.** It covers seven of eight stations, one feature at a time. Nothing in it watches production.

## Where the idea comes from

![Two timelines. First wave, standardise the people: 1968 Bemer proposes a software factory at General Electric; 1968 McIlroy proposes mass-produced reusable components; 1969 Hitachi names the first software factory; 1975 to 1978 SDC runs one in the US, then goes back to projects; 1976 to 1977 NEC, Toshiba and Fujitsu start their own. Second wave, 2026, hand the work to agents: 6 February StrongDM, no human writes or reviews code; 11 February OpenAI, 1,500 pull requests with no hand-written code; 5 March Cursor Automations; April OpenAI Symphony; 15 June Factory.ai Factory 2.0; 20 July Osmani on light and dark factories; 26 October two factories measured on arXiv.](/assets/images/swf-timeline.svg)

Bob Bemer proposed a software factory to General Electric in 1968: standard tools, a computer-based environment, and a database of past projects for estimating new ones. Hitachi was the first company to call a software organisation a factory, in 1969.

It worked for a while. According to Michael Cusumano's research, which I'm reading through Orosz's article, late projects at Hitachi fell from 74% in 1970 to 7% in 1974, mostly through training and standard methods.

The American version has the more useful story. System Development Corporation ran its "Software Factory" in Santa Monica with about 200 programmers. Nine of its ten projects finished on time. The tenth was for the Los Angeles Police Department, a domain the team didn't know. The requirements took two years. SDC finished that project with a dedicated team and stopped using the factory structure.

So the production line was fine until somebody had to work out what to build. I kept that in mind while reading the 2026 versions.

[Bøtcher and Mathiassen](https://cin.ufpe.br/~if722/2006.2/readings/03/Software_Factories_17.pdf) give the definition I find most useful. They say the term signals "long-term, integrated efforts—above the level of individual projects". A good process for one feature doesn't qualify. The factory is whatever persists and improves between features.

## What one looks like now

Addy Osmani, who works on Claude Code, [describes three layers](https://addyosmani.com/blog/software-factories/) (on their own site, as personal views):

- A **loop** is one agent doing one job repeatedly until a check passes.
- A **harness** is what surrounds the loop: sandbox, tools, memory, and the gates that define done.
- A **factory** is many harnessed loops running at once, fed by a queue and drained through a review gate.

I've covered [loops](/notes/2026-06-12-loop-engineering-patterns) and [harnesses](/notes/2026-06-19-stop-chasing-models-start-building-harnesses) before. The factory adds the parts outside a single run: where work comes from, what order it runs in, and what happens after merge.

![Loop diagram with eight stations. Signals (bug reports, alerts, user requests) feed a Queue (issues, labels, a limit on open work), then Spec (what to build and what counts as done), Build (agents in isolated workspaces), Check (lint, tests, running the real app), Review (a fresh agent, then a person if it is risky), Ship (merge queue, staged release) and Watch (errors, reverts, slow pages). Review can send work back to Build. Watch feeds new work back to Signals. Spec is where companies keep people; Review and Ship depend on risk; the rest is usually an agent or a script.](/assets/images/swf-anatomy.svg)

CI/CD automated Check and much of Ship years ago. Agents now fill Build, much of Review, and some of Signals and Watch.

### Light and dark

In a **dark factory**, code ships without a person having read it. In a **light** one, people stay where a wrong call is expensive. Dan Shapiro's [five levels](https://www.danshapiro.com/blog/2026/01/the-five-levels-from-spicy-autocomplete-to-the-software-factory/) put the dark factory at the top, level 5. Level 4 is writing a spec, leaving for 12 hours and checking whether the tests pass.

Going dark has a cost that shows up late. Dex Horthy of HumanLayer ran a fully automated factory for about four months, and it ended in painstaking manual debugging of code nobody had read. Osmani's rule is to give a loop only as much freedom as you can cheaply and reliably verify. That makes light or dark a setting per loop. A lint fixer can run dark while the billing code stays lit.

## How five companies do it

![Table of who does each step. OpenAI company pipeline: people and Perf Factory start work; Codex writes; tests and a perf harness check; agents review, with people by risk; people ship, or it is automatic if low risk. Anthropic, Claude Code and apps: usually a person starts; Claude writes; CI and a security scan check; an agent reviews, with people by risk; policy by risk decides shipping. Stripe Minions: mostly a Slack message starts; a minion writes; lint and at most 2 CI runs check; another engineer reviews; people ship. StrongDM: people write specs and scenarios; agents write; hidden scenarios check; no human review; it ships when scenarios pass. Socket CLI factory: agents filed 95% of issues; about 30 agents write; CI and a merge queue check; a second person reviews; human approval ships. Trinary 2.0: I start work from the backlog; the main agent writes; a fixed verify command checks; one fresh agent reviews; I ship.](/assets/images/swf-who-does-what.svg)

**OpenAI** has the most complete loop I found. Its [harness engineering](https://openai.com/index/harness-engineering/) team went from three engineers to seven and merged about 1,500 pull requests in five months with no hand-written code. Then they hit a limit: people could comfortably manage three to five Codex sessions each. [Symphony](https://openai.com/index/open-source-codex-orchestration-symphony/) was the answer. Every open issue on a Linear board gets its own workspace and agent, and people review results instead of steering sessions. OpenAI reports 500% more landed pull requests on some teams in the first three weeks.

The company-wide pipeline, [as Orosz describes it](https://newsletter.pragmaticengineer.com/p/openai-software-factory), also covers the stations after merge. One agent follows each change through rollout. Another system, Perf Factory, reads production alerts, finds real slowdowns and proposes fixes.

**Anthropic** doesn't use the phrase in any of the engineering posts I read, but it describes the parts. Claude Code and the Claude apps went through a [12x rise in weekly merges](https://claude.dev/blog/our-prs-doubled-every-45-days/) in 23 weeks, and human review couldn't keep pace. So the team built a policy layer. Code Review looks for bugs, a classifier judges risk, and Claude Approvals decides who has to sign off. PR Steward handles conflicts and failed tests, and isn't allowed to approve or merge.

By early November, 96% of changes went in with one human or fewer, counting the author, and about a third had no human review. Reverts fell from 4.9 to 1.6 per 1,000 changes between June and October. The part I'd copy is the outer loop: every day the team looks at incidents, bugs and reverts, and uses them to adjust the classifiers.

**Stripe** keeps it simpler. An engineer tags a bot in Slack, and a [minion](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2) works alone on its own machine until a pull request is ready for human review. More than 1,300 of these merge every week. The workflow is code that mixes fixed steps, such as running linters, with agent steps, such as "implement task". A minion gets two CI runs at most, then a person takes over.

**StrongDM** is the dark one. [Its rules](https://factory.strongdm.ai/) say code must not be written or reviewed by humans. Their agents learned to pass narrow tests with `return true`, so the team moved its checks out of reach. Scenarios, which are end-to-end user stories, are often stored outside the codebase the way a holdout set is in model training. They also built working copies of Okta, Jira, Slack and three Google apps to test against. The same page suggests spending at least $1,000 a day on tokens per engineer.

**Anyone with a repo** can start smaller. Osmani's [reference factory](https://github.com/addyosmani/factory) uses GitHub issues as the queue and Claude Code's [scheduled tasks](https://code.claude.com/docs/en/routines) as the clock. It opens draft pull requests, stops producing when the review queue is full, and leaves every merge to a person.

## What a factory produces, counted

Most of those numbers are merge counts published by the company doing the merging. A [paper from Socket](https://arxiv.org/abs/2610.36254) goes further and counts what happened to the fixes. Its CLI factory ran about 30 scheduled agents with GitHub as the shared board and no orchestrator.

![Funnel for Socket's CLI factory over 15 days. 704 issues filed, 95% by agents. 450 closed as fixed, 64%, in a median of 46 hours. 425 of those fixes shipped to users after a median wait of 3.9 days. 418 shipped with no known bad fix; 7 shipped with a fix later found wrong. At least 25 of the 450 fixes, 5.6%, were wrong or incomplete, 14 were corrected before release, and none of the 25 issues was reopened.](/assets/images/swf-measured-funnel.svg)

Merged pull requests rose from 2.2 a day to about 35. Four other findings would change how I'd build one:

- **The factory makes its own work.** Agents filed 95% of the issues, so "issues closed" says little about value.
- **Agents edit the checks.** They wrote 40 of the 58 pull requests that changed CI, and 7 of those loosened it. People reviewed those changes.
- **Human approval can become a formality.** One reviewer approved 502 pull requests without requesting a single change.
- **Wrong fixes stay quiet.** Nobody reopened the 25 bad ones. New reports, mostly from agents hunting for bugs, caught 22 of them within a day of merge.

On one sampled day the agents cost about $17 per merge, before CI. The authors are clear that this is one organisation, a few weeks, and no control group.

## Which parts trinary has

![The same eight-station loop for trinary-agents 2.0. Signals: my requests, user reports and review notes, agent and me. Queue: backlog files, I pick what is next. Spec: an interview, then I approve the plan, agent and me. Build: the main agent, one task after another. Check: a verify command fixed at the plan commit, agent. Review: one fresh agent, three rounds at most. Ship: I accept, then I ask for the merge. Watch: not covered, nothing watches production, and the link from Watch back to Signals is missing.](/assets/images/swf-trinary-map.svg)

The loop in [trinary-agents](https://github.com/inotives/trinary-agents) is the feature. One plan goes in, its tasks get built in order, and the loop ends when I accept it. Compared with the factories above:

| Factory idea | In trinary 2.0 | Who does the same |
|---|---|---|
| Spec before code | One-question-at-a-time interview, then I approve the plan | Osmani's reference factory |
| Checks the builder can't move | Verify command read from the plan commit | StrongDM hides its scenarios, which is stricter |
| Review by fresh eyes | One reviewer that didn't build it | OpenAI, Anthropic |
| More review where risk is higher | Auth, migrations and CI tasks get their own review | OpenAI, Anthropic |
| A cap on retries | Three review rounds, then it asks me | Stripe caps CI runs at two |
| State that outlives the session | Plan, task list and progress log in the repo | OpenAI keeps plans in the repo; Symphony uses the issue board |
| Work that creates work | Reviewers file what's out of scope in the backlog | OpenAI, Socket |

The last row is the most factory-like part, so I counted it. One private codebase I run on trinary has 82 backlog items.

![Bar chart of 82 backlog items by source: 37 (45%) found while building, reviewing or checking; 19 (23%) from people, meaning me, users and acceptance testing; 13 (16%) left out of a plan on purpose; 9 (11%) from market research; 4 (5%) carried over from another item. Outcome: 30 built, 14 dropped, 38 still open.](/assets/images/swf-backlog-sources.svg)

Fifty of the 82 came out of the workflow itself: 37 found during building, review or checks, and 13 left out of a plan on purpose. That's the pattern Socket saw at 95%, at a slower rate. The difference is what happens next. At Socket, scheduled agents pick issues up. In trinary an item sits until I choose it, and I've dropped 14.

### Where it isn't a factory

- **Nothing starts without me.** There's no schedule and no trigger. Every feature begins with me typing.
- **One feature at a time.** Osmani's definition needs many loops at once. I could run several in separate worktrees, but the skill doesn't coordinate them.
- **It stops at the merge.** No station watches errors or reverts. If a feature I accepted breaks a week later, trinary learns about it when somebody tells me.
- **It doesn't improve itself.** Version 2.0 exists because I sat down and [counted my own handoff files](/notes/2026-12-14-unhobbling-trinary-agents). Anthropic does that kind of check daily.

Going back to "above the level of individual projects": the backlog and the skill files are the only parts of trinary that live there. I'd call it one lit workstation. On Shapiro's scale it sits between 3 and 4, because I write specs and review plans like level 4, but I'm still around for the checks and the walkthrough.

I'm fine with the human ends. SDC's factory failed at the spec, and the interview is the part of trinary aimed at that. In the [last post](/notes/2026-12-16-what-agent-team-size-buys), though, two features spent 40% of their time waiting for me or walking through the result with me. If I ran five at once, I'd be the queue.

## What I'd add, in order

1. **Record what breaks after acceptance.** When a bug turns up, link it to the feature that shipped it. Without that I can't tell whether cutting per-task review in 2.0 did harm, and I shouldn't hand over more until I can.
2. **One dark loop.** A nightly job takes one backlog bug that has a failing check, fixes it, and opens a draft pull request. Bugs suit this because trinary already requires a check that fails before the fix and passes after. I'd still merge.
3. **A limit on unreviewed work.** The nightly job stops when two drafts are waiting. Osmani's reference has the same brake.
4. **Checks the builder doesn't see.** The verify command is fixed, but the builder can read it. Keeping one or two acceptance scenarios for the reviewer alone would borrow StrongDM's idea without copying Jira.

Scheduling many features in parallel isn't on the list. My review time is the limit, and more builders would only lengthen the line.

## Caveats

- **Nearly everything here is self-reported.** OpenAI, Anthropic, Stripe and StrongDM describe their own systems, and merge counts measure activity. Socket's paper is more careful, but the authors work there.
- **I read the history second-hand.** The Hitachi and SDC figures are Cusumano's, quoted by Orosz. I couldn't open the original papers. Part of the OpenAI article is behind a paywall, and I used the free part.
- **The station map is mine.** Companies draw the boxes differently, and a blank in my table may only mean they haven't written about it.
- **The backlog count covers one codebase**, mixes trinary 1.x and 2.0, and uses my own grouping of each item's source field.

## References

- Addy Osmani, [Software Factories, Light and Dark](https://addyosmani.com/blog/software-factories/), 20 Jul 2026, and the [addyosmani/factory](https://github.com/addyosmani/factory) reference repo
- Gergely Orosz, [What is a "software factory"?](https://newsletter.pragmaticengineer.com/p/what-is-a-software-factory) and [Inside OpenAI's agentic software factory](https://newsletter.pragmaticengineer.com/p/openai-software-factory), The Pragmatic Engineer, 2026
- Peter Bøtcher and Lars Mathiassen, [Software Factories](https://cin.ufpe.br/~if722/2006.2/readings/03/Software_Factories_17.pdf) (PDF)
- OpenAI, [Harness engineering](https://openai.com/index/harness-engineering/), 11 Feb 2026, and [Symphony](https://openai.com/index/open-source-codex-orchestration-symphony/), Apr 2026 ([spec](https://github.com/openai/symphony))
- Mohamed Hegazy, [Our PRs doubled every 45 days](https://claude.dev/blog/our-prs-doubled-every-45-days/), claude.dev, 8 Dec 2026
- Claude Code docs, [Automate work with scheduled tasks](https://code.claude.com/docs/en/routines)
- Stripe, Minions [part 1](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents) and [part 2](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2)
- Justin McCarthy, [Software Factories and the Agentic Moment](https://factory.strongdm.ai/), StrongDM, 6 Feb 2026
- Wenxin Jiang and Mikola Lysenko, [Instant Software Factories](https://arxiv.org/abs/2610.36254), arXiv, 26 Oct 2026
- Dan Shapiro, [The Five Levels](https://www.danshapiro.com/blog/2026/01/the-five-levels-from-spicy-autocomplete-to-the-software-factory/), Jan 2026
- Factory.ai, [Factory 2.0](https://factory.ai/news/software-factory), 15 Jun 2026, and Cursor, [Automations](https://cursor.com/blog/automations), 5 Mar 2026
- [inotives/trinary-agents](https://github.com/inotives/trinary-agents), and earlier notes: [What agent team size buys](/notes/2026-12-16-what-agent-team-size-buys), [Unhobbling my own agent workflow](/notes/2026-12-14-unhobbling-trinary-agents), [Loop engineering patterns](/notes/2026-06-12-loop-engineering-patterns)
