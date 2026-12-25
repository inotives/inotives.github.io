---
title: "Boris Cherny moved 95% of their work to Claude Projects. What would stay on my Mac?"
date: 2026-12-25
tags: [claude-code, ai-agents, cloud-agents, homelab, automation, verification, trinary-agents]
summary: "Claude Code's creator now does 95% of their work in Projects, with sessions in the cloud, auto mode always on and weekly chores on a schedule. I wanted to know how much of that fits my own setup: trinary-agents, a private task board called agent-guild, and inotbot, the bot that takes its tasks, all hosted on a Mac mini in my home lab. So I ran both repos' checks on Linux and timed 11 features from my logs. Most of the code would move. The operations tests wouldn't, and 35.5 of 59 hours went to nine gaps where the work was waiting for me."
series: ai-engineer-with-claude
series_order: 1
---

# Boris Cherny moved 95% of their work to Claude Projects. What would stay on my Mac?

On 23 December, Boris Cherny, who created Claude Code, [posted 12 habits](https://x.com/bcherny/status/2135821781680509089) for working with it. The first one opens with "I do 95% of my work in Projects, and 5% in Tag". Tag is Claude in Slack. The terminal, where Claude Code started, is hardly used any more.

I'm building towards something similar at home. [trinary-agents](https://github.com/inotives/trinary-agents) is the workflow skill I plan and build features with. agent-guild is a private task board where a leader agent plans work and other agents take it. inotbot is an always-on bot that joins the guild and does the tasks. They run on an always-on Mac mini M6 in my home lab, next to Knowledge Grid and memory-grid, the shared memory my agents read and write. It's my application server, and I think of it as my home cloud. The goal is to have it do much more of the work without me.

So I read the thread as a design review of my own setup. Then I measured two things: which of my checks need a Mac, and where the hours go.

Short version:

1. **Most of my code doesn't need my machine.** On Linux, agent-guild passed all 2,447 tests, and inotbot passed 928 unit tests and all 15 tests against the real guild.
2. **The operations side does, and it already has a home.** An always-on Mac mini is my cloud. Services, the installer and the bot dashboard are tied to macOS, and so is the sandbox my bots run in.
3. **Auto mode's judge ignores what the agent says about its own work.** My guild leader reads little else. That's the first thing I'd fix.
4. **I'm the slow part.** In 9 of 11 recent features, the longest gap was the work waiting for me.
5. **The next step for my fleet is a limit on unreviewed work.** More bots can come after that.

## What Cherny described

I couldn't open the thread itself, because X refused the request. This comes from [The Decoder](https://the-decoder.com/how-claude-codes-creator-boris-cherny-changed-the-way-he-works-with-his-own-tool/), [Sulat](https://news.sulat.com/2026/12/24/boris-cherny-claude-code-workflow/), which embeds two of the posts, and [36Kr](https://eu.36kr.com/en/p/4125494060126976), checked against Claude Code's docs where I could.

- **Projects.** You describe the work in one long conversation, and Claude starts a separate thread for each task. Cherny runs a few projects at a time and gives each one big assignments.
- **Cloud.** Cherny moved about six months ago. The reasons were practical: a laptop that had to stay open, old checkouts and worktrees to maintain, and so many TypeScript compilers running at once that the computer crashed.
- **Auto mode, always.** A second Claude decides whether each tool call may run, so long sessions don't stop at a prompt.
- **Weekly chores.** Claude deletes unused code, fuzzes the app, fixes flaky tests, speeds up CI and updates docs.
- **A way to check the work.** Every codebase gets a `verify` skill that says how to run the real thing. Sulat quotes Cherny calling it "still as relevant today as it was a year ago".
- **Review.** Claude does most code reviews at Anthropic and approves some pull requests.

What stays local is work on the computer itself, such as slow Wi-Fi or a full disk.

The 95% is Cherny's own estimate of their own work. They also have Anthropic's CI, monitoring and reviewers around them. I have a Mac and a backlog.

## What needs my machine

Trinary fixes a verify command when I approve a plan, so each feature already lists what has to run. That gave me a direct test. I put clean copies of both repos in Linux containers with Node 26 and Postgres, and ran the checks. Anthropic's [cloud sessions](https://code.claude.com/docs/en/cloud-environments) run Ubuntu with Docker and PostgreSQL 16 available, so this is a fair first approximation.

![Results of ten groups of checks in Linux containers. inotbot: check, 928 passed and 1 skipped; guild:test, 15 of 15; api:test, 16 of 19, with three chat tests using a Mac-only terminal command; release build and install stopped at the Mac archive; service:test needs a Mac; town:test needs a Mac; bot:test not run. agent-guild: lint, types and 2,447 unit and database tests passed; requests smoke passed; prod smoke needs a Mac.](/assets/images/lap-suites.svg)

The three failures in `api:test` look like a portability bug in my tests. They open a chat with macOS's version of the `script` command, which takes different arguments on Linux. The other purple rows are real dependencies:

- **launchd**, which keeps the bots and the guild running
- **the release**, which is built and installed for Apple silicon
- **Bot Town**, my dashboard, tested in Chrome with real services
- **the macOS sandbox** around `claude -p`. I didn't run `bot:test`, because it needs real Claude and proves that the sandbox holds on a Mac. A pass on Linux would be about a different sandbox.

Two more things can't move, and no test shows them. Some tasks read Knowledge Grid, which stays on my network. And part of my acceptance is looking at a page and saying whether I like it.

So the split in my repos is between writing the software and operating it. Most features touch both. All six inotbot features have at least one Mac-only step in their verify command, so a cloud session could write most of the code and still couldn't finish any of them.

### The Mac mini is my cloud

Go back to why Cherny moved. The laptop had to stay open, and the mini is always on. Old checkouts piled up, and inotbot's coder, when I build it, gets a fresh worktree per task. The compilers ate the memory, and that one stays with me: the mini has 32 GB, and the agents share it with everything else it hosts.

I put the two side by side, one row for each job an agent fleet needs:

![Eleven jobs, Claude Code in the cloud on the left and my home setup on the right. Give it work: Project conversation (web, desktop app or phone); at home trinary-agents + guild requests (interview in a session, or a form); covered. Split it up: Project coordinator (turns work into threads); at home Guild leader (plans quests, I approve the plan); covered. Track it: Project overview (which threads need you); at home Guild board + Bot Town (quests, and what each bot is doing); covered. Do it: Cloud sessions (one per thread, many at once); at home inotbot (research today, no coder yet); partly. Run it on: A fresh VM per session (about 4 CPUs and 16 GB each); at home Mac mini M6, always on (one machine, 32 GB for everything); partly. Remember: Project memory + connectors (notes kept per project); at home Knowledge Grid + memory-grid (shared by all agents, over MCP); covered. Allow or block: Auto mode (a second Claude judges tool calls); at home inotbot policy + macOS sandbox (fixed rules, no model deciding); covered. Check the result: verify skill + Code Review (runs the app, reads the diff); at home Guild leader's check (reads the bot's report only); partly. Limit the cost: Plan usage limits (shared with your other Claude use); at home Daily limit per bot ($10 a day by default); covered. Repeat it: Cloud scheduled tasks (hourly at most, laptop off); at home Nothing yet (I start every request); missing. Finish the PR: PR auto-fix (fixes CI and review comments); at home Nothing yet (I do it in a session); missing.](/assets/images/lap-map.svg)

Six of the eleven jobs are covered at home, three partly, and two not at all. The two missing ones, a schedule and something that looks after a pull request once it's open, are also the two that keep me in the loop for small things. The "partly" on checking worries me more, and it gets its own section below.

The mini also has something Anthropic's cloud doesn't. The board, the bots and the shared memory are on the same machine, so a bot can look something up in Knowledge Grid without that service being opened to the internet.

Having everything on one box has costs that a rented VM hides:

- **Agents work next to the services they depend on.** A cloud session gets its own VM. On the mini, a runaway test competes with the guild's database for memory. In my Linux run every container had a cap of 1 to 2 GB, and the suites that can run there passed within it, so I'd give each coding job a cap like that.
- **A mistake can reach further.** The bot that edits agent-guild runs beside the live guild and its data. Coding jobs belong in a container or under a separate macOS user, with no route to the live databases.
- **If the mini stops, everything stops,** including the board that would tell me what was running. Backups have to live on another machine.
- **Deploying is a separate step.** A merged pull request shouldn't update the live guild by itself. I'd keep that as something I start.

Anthropic has ways to mix the two:

| Option | Runs on | Fits my lab? |
|---|---|---|
| [Cloud threads and scheduled tasks](https://code.claude.com/docs/en/routines) | Anthropic's VMs | For Linux-only work in a GitHub repo |
| [A project thread on your computer](https://code.claude.com/docs/en/claude-projects), through Remote Control | Your machine, while it's awake | Yes, `claude remote-control --spawn worktree` on the mini |
| [Self-hosted environments](https://code.claude.com/docs/en/self-hosted-environments) | Your servers | No, Team and Enterprise plans only |
| agent-guild with inotbot | The mini | Yes, it's there already, and I control the rules |

The second row is the closest thing to what I'm building. I'd try it on the mini before writing more scheduling code. What the guild adds is agents from different vendors, a daily money limit per bot, and rules enforced by code I can change.

## The judge decides how far you can walk away

Auto mode is what lets a session run for hours. It's worth knowing what it reads. Anthropic's [engineering post](https://www.anthropic.com/engineering/claude-code-auto-mode) says the classifier sees your messages and the agent's tool calls. Claude's own explanations and the tool results are removed, "so the agent can't talk the classifier into making a bad call."

Then I looked at the judges in my own setup.

![Three judges side by side. Auto mode asks whether a call may run: it sees your messages, Claude's tool calls and CLAUDE.md, and doesn't see Claude's explanations or tool results; it runs before each risky action. The guild leader asks whether a quest is done: it sees the quest and criteria, the member's evidence and the member's result, and doesn't see links, files, diffs or test output it can trust; it sends back twice, then asks me. The trinary reviewer asks whether the feature is right: it sees the approved plan, the diff and the verify output, not the builder's chat; three rounds, then me.](/assets/images/lap-judges.svg)

When a bot turns in a quest, the guild leader reads the evidence the bot wrote and decides. It has no tools and opens no links. The prompt tells it that a bare "done" isn't enough, and to treat the text as data. It's still judging a report by the person being judged.

I chose that on purpose, to keep the leader simple, and it's been fine for research tasks where the report is the product. For code it isn't enough. A well-written claim that the tests passed would get through.

Auto mode's judge has limits too. In the same post, Anthropic reports that it missed 17% of 52 real cases where the agent went beyond what was asked, and wrongly blocked 0.4% of ordinary calls. The post says it's "not a drop-in replacement for careful human review on high-stakes infrastructure". An [independent stress test](https://arxiv.org/abs/2604.04978), built from deliberately ambiguous tasks, measured 81% missed. More than a third of the state-changing actions there were file edits inside the project, which the classifier doesn't look at.

It also only answers "may this run?". A wrong fix with safe commands passes every time. After [three blocks in a row or 20 in total](https://code.claude.com/docs/en/permission-modes), it stops and asks a person, so an overnight run can still end up waiting for me.

## The queue that replaces the terminal

Cherny used to cycle through terminal tabs to keep sessions unblocked. With projects, that turns into an overview page of threads that need an answer. I wanted to know what my version costs, so I took the timestamps from the 11 features I accepted between 19 and 24 December.

![Bar chart of hours from plan approval to acceptance for 11 features, with the longest gap spent waiting for me. agent-guild IP-0018: 1.3 hours, longest gap wasn't me. IP-0019: 2.8, wasn't me. IP-0020: 11.5, of which 10.6 waiting overnight. IP-0021: 1.7, 0.7 waiting. IP-0022: 1.1, 0.3 waiting. IP-0023: 6.6, 4.8 overnight. inotbot IP-0001: 5.8, 5.3 overnight. IP-0002: 3.4, 2.1. IP-0003: 6.5, 4.0. IP-0004: 4.8, 1.6. IP-0005: 13.6, 6.1 overnight. In total 35.5 of 59 hours, 26.8 of them overnight.](/assets/images/lap-waits.svg)

Nine features had their longest gap while waiting for me: to accept, to supply a token, to say a design looked right. Together those gaps are 35.5 of 59 hours. Four of them were nights. The agents finished around when I went to bed, and nothing else was approved for them to start on.

A cloud session wouldn't have changed any of that. Two things would:

- **More than one approved plan.** Then a finished feature waits for me while the next one gets built.
- **Results I can judge quickly.** If several finish overnight, the morning is review, and five of those would be worse than one.

These pull against each other, so the second needs a limit. In [the software factories post](/notes/2026-12-16-software-factories-and-trinary-agents) I quoted a reviewer who approved 502 pull requests without asking for a single change. That's where a queue with no limit goes.

## What I'd change in my own setup

![Diagram of the planned fleet. I run the trinary interview in a session and approve the plan, which goes to the guild board. Everything else runs on one always-on Mac mini M6: a weekly clock that posts chores to the board, the guild board with a role and a fixed verify command per quest, Knowledge Grid as shared memory, an inotbot coder for launchd, sandbox and Chrome work, and a Linux container with a memory cap for lint, types, unit and database tests. Results become draft pull requests, three at most, with a fresh review, exit code and commit attached, and come back to me. The coder, the clock, the verify field and the limit aren't built yet.](/assets/images/lap-fleet.svg)

**1. Split trinary at the plan commit.** Trinary stops for me in three places: plan approval, blockers and acceptance. The interview needs me in the room, and I want to keep it. Everything after the approved plan could run without me, if the stops change shape. A blocker would fail the quest with a question attached, and the bot would take the next one. Acceptance would become a draft pull request. The guild already has a matching step, where I approve the leader's plan before its quests go on the board.

**2. Give each quest a verify command, and let inotbot run it.** The command is fixed when I approve the plan. When the model says it's finished, inotbot's own code runs the command and sends the exit code and the commit, in a field the model can't write to. The leader reads that first and the prose second. inotbot already works this way elsewhere: its code claims quests and will push branches, and the model never holds the tokens.

**3. Say where a quest can run.** The guild matches quests to members by role. I'd start with two roles, `coder-mac` and `coder-linux`, because that needs no new code. My test above says which checks go where. A Linux container on the mini comes first, which also keeps the job away from the live services. An Anthropic cloud session could take the same role later.

**4. Limit unreviewed work to three drafts.** When three are waiting, bots stop claiming code quests. It's the cheapest item on this list, and I'd build it before the coder goes live.

**5. Loosen one kind of work at a time.** Requests in the guild already have a switch for plan approval. I'd turn it off for one chore, such as docs that no longer match the code, after ten of its drafts in a row were merged without changes from me. A revert turns it back on. Ten is a guess, and I'd rather have a number to argue with.

"Fully autonomous" would mean that switch is off for most kinds of work. I don't have the records to justify that for any of them yet, and collecting them is most of what the next phase is for.

## A starter set for one person

Cherny's weekly list is for a large product with many contributors. This is the version I'd run on my two repos:

| Weekly chore | Done when | Where | First version |
|---|---|---|---|
| Flaky tests: find them in this week's CI runs and fix the cause | The test passes 50 times in a row | Linux | Draft PR, one cause each |
| Docs that no longer match the code | Every command in the guides runs | Linux, or the mini for install guides | Draft PR |
| Unused code | The full verify command passes without it, one removal per PR | The mini | Draft PR |
| Odd input to the API routes and the bot's config parser | Each crash has a test that fails before the fix | Linux | Issue first, fix once I agree |

I'd start with flaky tests. My logs mention several tests that failed once and then passed, and the result is easy to check without trusting anyone's summary.

For repos on GitHub, `/schedule` in Claude Code sets this up without any of my own code. Three things to know from [the docs](https://code.claude.com/docs/en/routines): runs start in auto mode, they push to `claude/` branches unless told otherwise, and the commits carry your GitHub name. Protect the main branch first. The runs also use the same plan limits as your daytime work.

I'd run one chore for a month before adding the second.

## Caveats

- **I read the thread second-hand.** Quotes from Cherny are the ones Sulat reproduced. The three write-ups agree on the main points.
- **My Linux run isn't Anthropic's VM.** I used arm64 containers with 1 to 2 CPUs each. Theirs are x86 with about 4 CPUs and 16 GB. A first try with x86 emulation hung, so I dropped it, and nothing here is tested on x86.
- **The waiting hours are rough.** They come from log timestamps, include sleep, and count only the longest gap per feature. One of them was me telling the agent to stop for a while.
- **Both repos are private and new**, with one user. A team would have other people to clear the queue.
- **The fleet is a plan.** inotbot's coder doesn't exist yet. Today it's a researcher bot. I ran the Linux test on my development Mac, so I haven't measured how many coding jobs the mini can carry beside its services.

## References

- Boris Cherny, [thread on X](https://x.com/bcherny/status/2135821781680509089), 23 December 2026 (not readable for me; see the write-ups)
- The Decoder, [How Claude Code's creator Boris Cherny changed the way he works with his own tool](https://the-decoder.com/how-claude-codes-creator-boris-cherny-changed-the-way-he-works-with-his-own-tool/), 24 December 2026
- Sulat, [How Boris Cherny uses Claude Code, with worked examples](https://news.sulat.com/2026/12/24/boris-cherny-claude-code-workflow/), 24 December 2026
- QbitAI on 36Kr, [English translation](https://eu.36kr.com/en/p/4125494060126976), 24 December 2026
- Anthropic, [Claude Code auto mode](https://www.anthropic.com/engineering/claude-code-auto-mode), engineering post
- Ji et al., [Measuring the Permission Gate: A Stress-Test Evaluation of Claude Code's Auto Mode](https://arxiv.org/abs/2604.04978), arXiv
- Claude Code docs, read 25 December 2026: [Projects](https://code.claude.com/docs/en/claude-projects), [cloud environments](https://code.claude.com/docs/en/cloud-environments), [scheduled tasks](https://code.claude.com/docs/en/routines), [permission modes](https://code.claude.com/docs/en/permission-modes), [self-hosted environments](https://code.claude.com/docs/en/self-hosted-environments), [Remote Control](https://code.claude.com/docs/en/remote-control)
- [inotives/trinary-agents](https://github.com/inotives/trinary-agents)
- Earlier notes: [claude -p, understood](/notes/2026-12-23-claude-p-headless-what-it-can-touch), [Software factories with AI agents](/notes/2026-12-16-software-factories-and-trinary-agents), [Unhobbling my own agent workflow](/notes/2026-12-14-unhobbling-trinary-agents)
