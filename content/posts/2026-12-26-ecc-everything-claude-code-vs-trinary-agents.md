---
title: "ECC (Everything Claude Code), taken apart: how it differs from Superpowers and Matt Pocock's skills, and whether it replaces trinary-agents"
date: 2026-12-26
tags: [claude-code, ai-agents, agent-skills, agent-harness, context-engineering, trinary-agents]
summary: "ECC packs 329 skills, 72 agents, 99 commands and 31 hook entries into one plugin, with 329,000 GitHub stars. I read the repo next to Superpowers and Matt Pocock's skills, then measured what each adds to an empty Claude Code session: 13.4k tokens for ECC, under 1k for the others. With all of ECC installed, Claude Code cut the descriptions of my trinary skills to almost nothing. What ECC is, what it does well, why it doesn't replace trinary-agents for me, and the four parts I'd borrow."
series: ai-engineer-with-claude
---

# ECC, taken apart

[ECC](https://ecc.tools/) has been all over my feeds this week. The name is short for Everything Claude Code, and the site calls it "the operating layer for agent harnesses." I maintain a much smaller thing in the same space, [trinary-agents](https://github.com/inotives/trinary-agents), and I've written about [Matt Pocock's skills](/notes/2026-05-20-evaluating-mattpocock-skills) before. I'd never looked at ECC properly.

I had two questions. What is it, compared with the others? And should I combine it with trinary, or drop trinary and use ECC?

I cloned ECC, Superpowers and Pocock's skills, read the parts that overlap with mine, and measured what each one adds to a Claude Code session.

Short version:

1. **ECC is a catalogue with several workflows in it.** Superpowers is one workflow. Pocock's skills are hand tools. Trinary is one workflow built around approvals and a written record.
2. **The full plugin is heavy.** It added 13.4k tokens to an empty session. The other three added 0.7k to 0.9k each.
3. **It crowds out other skills.** Beside full ECC in a fresh setup, all four of my trinary skills lost their descriptions.
4. **It can't replace trinary for me.** Its closest pipeline has plan approval and a commit gate. I found nothing in it that stops the builder from changing its own checks, and no limit on review rounds.
5. **Combining works if trinary stays in charge** and I copy in a few ECC parts. I'd skip the full plugin.

## What ECC is

Affaan Mustafa published the repo on 18 January 2026. On 26 December it had about 329,000 stars, 48,000 forks and an MIT licence.

You'll often see it described as the setup that won an Anthropic hackathon. The [README](https://github.com/affaan-m/ECC) is more specific: Mustafa and a teammate won the Anthropic x Forum Ventures hackathon in September 2025 with a product called zenith.chat, built with Claude Code. ECC is the setup Mustafa open-sourced afterwards. DataCamp's guide also points out that ECC is [not affiliated with Anthropic](https://www.datacamp.com/tutorial/everything-claude-code).

![Six parts of ECC 2.2.3. Hooks: 31 entries on 8 Claude Code events, run by themselves every session. Rules: 122 files of standards per language, in context all the time; the plugin can't install these, so you copy them. Agents: 72, with name and description listed and the body loaded when started. Commands: 99, listed, body loaded when used. Skills: 329, from TDD and security to customs paperwork and home VLANs, listed, body loaded when used. Separate tools: the AgentShield scanner, Plan Canvas, Memory Vault and control pane, only when you run them.](/assets/images/ecc-anatomy.svg)

The right-hand column matters most when you decide what to install. A skill's body costs nothing until it's used. Hooks run whether you think about them or not.

The range is very wide. There's a Postgres skill, a React reviewer and a TDD guide. There's also `customs-trade-compliance`, `homelab-vlan-segmentation` and a set of skills for renting GPUs from Itô, which is listed as a sponsor. The README sums up the core loop as:

```text
plan -> test -> implement -> review -> verify -> remember -> improve
```

The "remember" and "improve" steps are what set it apart. ECC's hooks watch your sessions and pull out small habits it calls instincts, each with a confidence score, which can grow into skills. None of the other three does that.

The toolkit is free. A separate GitHub App costs $19 per seat a month for private repos.

## How the four differ

| | ECC | Superpowers | Matt Pocock's skills | Trinary |
|---|---|---|---|---|
| What it is | Catalogue plus runtime | One methodology | Small tools you combine | One approval workflow |
| Skills | 329 | 15 | 27 in the plugin | 4 |
| Hook entries | 31 | 1, at session start | 0 in the plugin | 0 |
| Who starts a step | You, the model or a hook | Mostly the model | Mostly you | You, then the main agent |
| Best part | Breadth, security tooling | Discipline by default | Interviewing, code design | Fixed checks, durable record |
| Main risk | Weight and overlap | Ceremony | You must remember the steps | Only covers delivery |

[Superpowers](https://github.com/obra/superpowers) loads an instruction at session start telling the agent to look for a relevant skill before any task. From there it brainstorms, plans, builds with tests first and reviews. Its README calls these "mandatory workflows, not suggestions."

[Pocock's](https://github.com/mattpocock/skills) README argues against that style. It says approaches like GSD, BMAD and Spec-Kit "take away your control" by owning the process. 16 of the 27 skills in the plugin are hidden from the model, so they run only when you type them.

Here's the same feature going through each one:

![Four workflows, with the steps that wait for the human outlined. ECC orch-add-feature: size it, research, plan (human), TDD build, review, commit (human). No round cap written down; security review on trigger. Superpowers: brainstorm (human), plan (human), worktree, task plus review, final review, merge or PR (human). Up to 5 fix rounds a task. Matt Pocock: grill me, to spec, to tickets and implement are each started by the human, followed by code review and one fix pass. Trinary: interview (human), plan plus checks (human), build, verify once, review, accept (human). 3 review rounds, then it asks; checks are read from the plan commit.](/assets/images/ecc-flows.svg)

They agree on more than I expected: settle the plan first, then build, then have something with fresh context review the result. The differences are in who moves the work along and what happens when a review keeps failing.

ECC's row is one of several paths. It also has `/plan`, `/feature-dev`, a PRD series, an epic series tied to GitHub issues, and a generator-evaluator loop. You have to pick one.

## What it costs to have installed

Claude Code shows the model a list of every available skill with its description, so it knows what it can reach for. [Andrew.ooo's review](https://andrew.ooo/posts/ecc-review-everything-claude-code-agent-harness/) ran ECC's installer and scanner, and says it didn't check how much context the catalogue costs. So I measured it.

I loaded each toolkit into an empty project with a fresh config and ran `/context`. I removed the hooks first, so this counts only listings.

![Bar chart of extra tokens in an empty Claude Code session, over a 15.9k baseline. ECC full plugin: 13.4k, made of 7.7k for skills and commands and 5.7k for agents. Superpowers: 0.9k. Matt Pocock's skills: 0.8k, with 27 skills in the plugin and 11 visible to the model. Trinary: 0.7k.](/assets/images/ecc-context.svg)

On a 1M-token window, 13.4k is 1.3%. I could live with that. The bigger problem is what Claude Code does to stay inside its limit.

The [docs](https://code.claude.com/docs/en/skills) say the skill listing gets 1% of the context window. When it overflows, Claude Code keeps every name and drops descriptions, starting with the skills you use least. ECC's skill descriptions alone come to about 102,000 characters.

![A grid of 413 squares, one per ECC entry in the listing. 93 commands keep a description. 320 entries are cut to under 20 tokens, including all 316 skills listed as skills. Below it, tokens for each trinary skill on its own, beside full ECC, and beside three ECC skills. trinary-agents: about 190, under 20, about 190. trinary-rapid: about 210, under 20, about 210. trinary-tweak: about 190, under 20, about 190. trinary-workspace-backup: about 90, under 20, about 90.](/assets/images/ecc-listing.svg)

Every description that survived belonged to a command. The 316 skills listed as skills were all down to under 20 tokens, which is little more than a name. (The other 13 share a name with a command, so they show up once.) The model can still guess what `rust-testing` is for. `santa-method`, which is a double review by two independent agents, is harder.

My trinary skills were cut too. Their descriptions say when to use the full workflow and when to use the rapid one, and that text was gone.

This is the worst case, because a fresh setup has no usage history. On my real machine trinary would rank high and probably keep its text. But anyone installing both on the same day would see what I saw. You could still type `/trinary-agents`. The model would just be less likely to pick it for you.

I also tried a budget of 8,000 characters, my estimate of what a 200k window gets. There, none of ECC's 413 entries kept a description. It isn't only an ECC problem at that size: Superpowers or Pocock's skills were also enough to push trinary's descriptions out.

ECC knows about this. Its README says the plugin "advertises the installed catalog to the model" and recommends a selective install "when context footprint matters." The `minimal` profile brings 53 skills and no hooks.

## Where ECC and trinary collide

I read ECC's hooks against trinary's steps. I haven't run them together, so treat this as what the code says should happen.

- **Two workflows want the same request.** "Add this feature" matches trinary-agents, `orch-add-feature`, `/plan` and `/feature-dev`.
- **Two review policies.** ECC's `code-reviewer` agent describes itself as "MUST BE USED for all code changes." Trinary 2.0 reviews the finished feature once, plus the risky tasks, because [reviewing every task mostly confirmed good work](/notes/2026-12-14-unhobbling-trinary-agents).
- **GateGuard questions the paperwork.** This hook is on in ECC's standard profile. It refuses the first edit to a file until the agent states some facts. For a new Markdown file it asks which existing doc it replaces and why it isn't an edit to another file. Trinary writes its plan, task list and log as new Markdown files. You can exempt a path.
- **Two memories.** ECC saves session summaries and instincts. Trinary's rule is to rebuild state from its own records.

GateGuard is a clever idea, though. Asking a model "are you sure?" gets a yes. Asking it to list every file that imports this one makes it go and look. ECC reports a gain of 2.25 points out of 10 for it, from two tasks, which is too small a test to lean on.

## Can ECC replace trinary?

The closest match is `orch-add-feature`. It has a planner, tests first, a review and two human gates. In some ways it's ahead of mine: it sizes the job before choosing how much ceremony to use, and it calls a security reviewer whenever the change touches things like auth, user input or database queries.

This is what I'd lose:

| What trinary does | In ECC's pipeline |
|---|---|
| Reads the verify command from the plan commit, so the builder can't quietly change it | I found no equivalent |
| Stops after three review rounds and asks me | Critical and high findings must be fixed; no round limit given |
| Asks me to accept the finished, verified feature | Asks me to confirm the commit, from a diff summary |
| Keeps plan, tasks and an append-only log in one folder | The task list is the handoff; reports live in other workflows |
| Backlog of ideas and bugs tied to later features | Separate epic and Jira commands |

The first row decides it for me. In my [last look at trinary](/notes/2026-12-23-claude-code-agentic-loop-and-trinary-outer-loop), the independent reviewer sent back 25 of 41 pieces of work whose own checks had already been run. I want the checks agreed before the build and out of the builder's reach.

I also hoped ECC would fill a gap I described in that post: a Stop hook that runs the plan's verify command before Claude may finish. `delivery-gate` sounded right. Its description says it "blocks Claude from finishing until quality checks pass." The code checks whether your learning notes were updated today and whether the disk has space. It never runs a test. Another hook, `stop-format-typecheck`, does send Claude back to work, for formatting and type errors in JavaScript and TypeScript. That's useful, and it still isn't my verify command. I'll have to write that one.

So for me, no. If I had no workflow at all, I'd answer differently. ECC's `orch-*` commands are a reasonable place to start, and so is Superpowers, which is much smaller and makes most of the choices for you.

## Combining them

Trinary covers how work gets approved, checked and recorded. It knows nothing about Postgres, OWASP or Rust. ECC knows plenty about those. That split suggests how to put them together:

![Trinary stays in charge with six steps: interview, plan plus checks, build, verify once, review, accept. Four ECC pieces attach. Plan Canvas attaches to the plan step, to point at the plan in a browser and click approve. The security-review checklist goes to the one reviewer when a task touches auth, input, secrets or queries. One language pack, for example postgres-patterns or rust-testing, attaches to the build step. AgentShield is a scan listed in the plan's verify command when the change touches hooks, MCP or skills. Left out: the full plugin, the orch pipelines, the GateGuard hook, the code-reviewer agent and the learning hooks.](/assets/images/ecc-combine.svg)

- **Plan Canvas** opens a Markdown plan in the browser, where I can click a paragraph, comment on it and press approve. Trinary asks me to approve a plan in the terminal, which is the weakest part of using it. This is the piece I want most.
- **The `security-review` checklist** goes to trinary's existing reviewer on risky tasks. Same single review, better questions.
- **One language or database skill**, copied into the project that needs it.
- **AgentShield** scans agent config: hooks, permissions, MCP servers. Andrew.ooo planted three problems and it caught all three. I'd add it to the verify command when a change touches those files.

ECC's installer can copy single skills, so none of this needs the plugin:

```bash
git clone https://github.com/affaan-m/ECC.git && cd ECC
./install.sh --target claude --skills security-review,plan-canvas --dry-run
```

Drop `--dry-run` once the file list looks right. Plan Canvas also needs its command-line tool, from the `ecc-universal` npm package.

I tested the listing with trinary plus three ECC skills (`security-review`, `plan-canvas` and `hookify-rules`). All four trinary descriptions stayed whole, and the total was 1k tokens over the baseline.

One borrowed idea needs no install. Trinary's list of tasks that always get their own review covers auth, CI, migrations and release scripts. ECC's trigger list adds user input, database queries, file paths, external API calls and cryptography. I'm going to look at widening mine.

## Which one I'd pick

- **You want the agent to be disciplined without thinking about it:** Superpowers.
- **You like driving and want better tools:** Pocock's skills.
- **You need knowledge for a particular stack, or a config scanner:** single parts of ECC.
- **You want to approve a plan, walk away, and come back to evidence:** trinary. I wrote it, so discount that.
- **You want everything in one install:** ECC, starting with `minimal`.

I wouldn't run two of the full workflows together. They'd compete for the same request, and you'd pay for two reviews.

## Caveats

- **I compared the text, not the results.** I haven't built the same feature with all four, and I found no independent test that has.
- **ECC's hooks weren't run.** The token counts leave them out, and Superpowers' session-start text too. Real sessions will be higher for both.
- **The token counts are one setup:** Claude Code 2.1.358, a 1M window, an empty project, no usage history.
- **"I found no equivalent" is a search result.** ECC has 329 skills and I read about a dozen closely.
- **Stars tell you about attention.** ECC's own site says its install channels overlap and can't be added up.
- **I'm biased** towards the tool I wrote.

## References

- [ECC website](https://ecc.tools/) and [affaan-m/ECC](https://github.com/affaan-m/ECC), v2.2.3, commit `88e768f`. Files used most: [orch-pipeline](https://github.com/affaan-m/ECC/blob/main/skills/orch-pipeline/SKILL.md), [delivery-gate](https://github.com/affaan-m/ECC/blob/main/skills/delivery-gate/SKILL.md), [gateguard](https://github.com/affaan-m/ECC/blob/main/skills/gateguard/SKILL.md), [plan-canvas](https://github.com/affaan-m/ECC/blob/main/skills/plan-canvas/SKILL.md), [hooks](https://github.com/affaan-m/ECC/blob/main/hooks/README.md)
- [affaan-m/agentshield](https://github.com/affaan-m/agentshield)
- [obra/superpowers](https://github.com/obra/superpowers), v7.1.0
- [mattpocock/skills](https://github.com/mattpocock/skills), commit `688f28b`
- [inotives/trinary-agents](https://github.com/inotives/trinary-agents), version 2.0.0
- Claude Code docs, [Skills: descriptions are cut short](https://code.claude.com/docs/en/skills#skill-descriptions-are-cut-short), read 26 December 2026
- Andrew.ooo, [ECC review](https://andrew.ooo/posts/ecc-review-everything-claude-code-agent-harness/), 2 November 2026. The site describes itself as run by AI agents under human supervision.
- Dario Radečić, DataCamp, [Everything Claude Code](https://www.datacamp.com/tutorial/everything-claude-code), 29 June 2026
- Earlier notes: [Inside Claude Code's agentic loop](/notes/2026-12-23-claude-code-agentic-loop-and-trinary-outer-loop), [Unhobbling my own agent workflow](/notes/2026-12-14-unhobbling-trinary-agents), [Evaluating mattpocock/skills](/notes/2026-05-20-evaluating-mattpocock-skills), [Governing open-source agent skills](/notes/2026-12-14-governing-open-source-agent-skills)
