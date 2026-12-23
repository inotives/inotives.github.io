---
title: "Inside Claude Code's agentic loop, and what my outer loop adds"
date: 2026-12-23
tags: [claude-code, ai-agents, agent-loop, agent-harness, verification, trinary-agents]
summary: "Claude Code works in three phases: gather context, take action, verify results. I read the docs for how the loop runs and when it stops, then sorted 24,174 of my own tool calls into those phases to see how they mix. 97% of my coding runs ran a check after the last code edit. An independent reviewer in my trinary-agents workflow still sent back 25 of 41 pieces of work the first time. What the inner loop is good at, what the outer loop adds, and why my outer loop is less outer than I thought."
series: ai-engineer-with-claude
series_order: 1
---

# Inside Claude Code's agentic loop, and what my outer loop adds

Claude Code's docs describe how it handles a task in one sentence: "it works through three phases: **gather context**, **take action**, and **verify results**." The next line adds that "these phases blend together."

I read that and thought of [trinary-agents](https://github.com/inotives/trinary-agents), the workflow skill I use for planned features. It interviews me and reads the code, builds the tasks, then verifies and reviews. That's the same three phases, wrapped around a tool that already does them. So either I've built a second copy of something Claude Code has, or the outer copy does a different job.

To find out, I read the docs on how the loop runs, then went through a month of my own transcripts and the review logs of ten trinary features.

Short version:

1. **The loop has one normal exit.** It ends when the model replies without a tool call. Phases are a description of what the tool calls are for, and nothing in the documented loop tracks them.
2. **The phases do blend.** In my longer coding runs, the first tenth is 80% reading. Reading is still 27% of the last tenth, and 57% of all reading happens after the first code edit.
3. **Claude checks its own work.** 349 of 361 coding runs (97%) ran some check after the last code edit.
4. **A fresh reviewer still sent back 25 of 41 pieces of work.** The builder's checks had been run and logged before each review.
5. **My outer loop runs inside the inner one.** Trinary is a skill, so the main agent carries it out as part of its own loop. Only the reviewer's separate context and my approvals sit outside.

## How the loop runs

The [Agent SDK docs](https://code.claude.com/docs/en/agent-sdk/agent-loop) spell out the mechanics. Claude Code sends the model everything so far: system prompt, tool definitions, conversation, earlier results. The model replies with text, tool calls, or both. Claude Code runs the tools, adds the results to the context and calls the model again. One lap is a turn.

![Flow diagram. Your prompt goes to the model, which reads the whole context and replies. If the reply contains a tool call, Claude Code runs the tool, after permission checks and hooks, and the result joins the context for the next model call. If it contains no tool call, the run ends and you get the final text. Three labels below: gather context is read, grep, search and git log; take action is edit, write, install and commit; verify results is tests, lint, types and browser.](/assets/images/agl-loop.svg)

"Turns continue until Claude produces output with no tool calls, at which point the loop ends." That sentence explains a lot of agent behaviour. The model stops when it decides it has nothing left to do. Nobody else is asked, unless you set something up.

A few details from the same docs:

- **There's no default limit** on turns or spend. The SDK has `max_turns` and `max_budget_usd`, both unset.
- **Read-only tools can run at the same time.** Edits and shell commands run one after another. My runs average 1.09 tool calls per turn, so in practice almost everything is sequential.
- **A refused tool call doesn't end the loop.** The refusal comes back as a result, and Claude usually tries another way.
- **Context carries over between turns.** It keeps growing until compaction replaces older messages with a summary, and early instructions can get lost there.

The pattern is older than Claude Code. [ReAct](https://arxiv.org/abs/2210.03629) interleaved reasoning and actions in 2022; I [covered it in June](/notes/2026-06-27-loop-engineering-effectiveness). Anthropic wrote it as "gather context -> take action -> verify work -> repeat" in its [Agent SDK post](https://claude.com/blog/building-agents-with-the-claude-agent-sdk) of September 2025.

## What the phases look like in real runs

Claude Code saves each session as a JSONL file, so I could check the "blend together" part. I took 30 days of transcripts from eight personal repos (23 November to 22 December, almost all on Opus 5.5) and sorted every tool call by what it was for. Reads and searches are *gather*. Edits, commits and installs are *act*. Tests, linters, type checks, builds and browser actions are *verify*.

That's 24,174 tool calls in 1,183 runs, where a run is everything Claude does from one prompt until it stops.

| Phase | Share of tool calls |
|---|---|
| Gather | 48% |
| Act | 22% |
| Act and verify in one shell command | 9% |
| Verify | 13% |
| Other (subagents, questions, skills) | 8% |

The third row wasn't in my plan. Claude often writes one shell command that edits a file and runs its test. Two phases in one tool call is about as blended as it gets.

Here are two runs, call by call:

![Two strips of coloured squares, one per tool call. Run A, a subagent building one task in a TypeScript service, 40 calls in 6 minutes 53 seconds: 16 calls of gathering, then edits, a failed check at call 23, more edits with checks, a second failure at call 26, documentation and code edits, two full checks at 37 and 38, a git status and a hand-back. Run B, the main agent changing a map in a browser game, 31 calls in 6 minutes 21 seconds: short alternations of reading, editing and checking, seven browser checks in a row at calls 15 to 21, two more fixes, then a final check and a commit.](/assets/images/agl-strips.svg)

Run A nearly looks like the diagram in the docs. It reads for 16 calls, edits, fails a test, fixes it, fails again, fixes that, and runs the full suite at the end. Run B doesn't have phases so much as short circles: read a bit, change a bit, look at the page.

Averaged over the 219 coding runs with at least 20 calls:

![Stacked columns of tool-call share by tenth of a run, 219 coding runs. Gather: 80, 72, 62, 54, 42, 43, 38, 38, 36 and 27 percent. Act: 11, 14, 23, 27, 28, 24, 20, 17, 16 and 19 percent. Act and check in one call: 1, 5, 7, 10, 16, 15, 18, 16, 16 and 16 percent. Verify: 3, 4, 5, 8, 13, 15, 20, 26, 24 and 20 percent. Other: 6, 5, 3, 2, 2, 2, 2, 4, 8 and 19 percent.](/assets/images/agl-phase-mix.svg)

The order in the docs is right on average, and every phase shows up everywhere. 57% of the reading in these runs comes after the first code edit. Often that's Claude working out why something broke, or finding the next file to change.

Two more numbers changed how I think about it. The median coding run switches category 10 times. And 229 of the 361 coding runs (63%) hit at least one failing check along the way. The failure is what drives the next lap: the test output goes into the context, and the model has something new to react to.

### Does it verify before it stops?

I expected this to be the weak spot. It isn't. 349 of 361 coding runs ran a check at or after the last code edit. All 134 subagent runs did, and 215 of 227 main-agent runs. The misses were mostly one-line changes, several of them CSS tweaks I was watching in a browser.

My first version of this count said 47% for the main agent, and I nearly built the post around it. The script was counting edits to planning notes that only mentioned a code file. Checking a sample by hand is what caught it.

Running a check isn't passing it. In 27 of the 346 runs that ended on a shell check, the output still contained failure text. Some of those were probably failures Claude knew about and reported; I didn't read them all.

## Where the inner loop stops short

So Claude checks its work, and then it decides it's done. Both steps happen in one context, by the model that wrote the code. It picks the checks, and it picks them with the same understanding of the task that produced the code.

There's research on this. [Huang et al.](https://arxiv.org/abs/2310.01798) asked models to review and correct their own answers with no outside signal. GPT-4 went from 95.5% on grade-school maths to 91.5% after one round and 89.0% after two. When the loop was told whether the answer was right, accuracy rose to 97.5%. Those are 2023 models, and I wouldn't carry the numbers over to Opus 5.5. The mechanism still makes sense to me: a loop improves the work when something outside the model can say "no".

Tests, compilers and browsers can say no, which is why the inner loop works as well as it does. They only answer the question they were asked, though.

Anthropic ran into the same thing in its work on [long-running harnesses](https://www.anthropic.com/engineering/harness-design-long-running-apps). Agents grading their own output tended to praise it. Making a separate evaluator sceptical turned out to be much easier than making the builder critical of itself.

## Trinary, mapped onto the three phases

![Three nested boxes. Human loop, one feature: gather is the interview, act is approving the plan, verify is trying it and accepting; done when I say accepted. Trinary loop, minutes to hours: gather is the plan, task list and code, act is building each task, verify is the verify command read from the plan commit and then a fresh reviewer; done when checks pass and no Important findings are left, three rounds at most. Claude Code agentic loop, seconds to minutes: gather is read, grep and search, act is editing files and running commands, verify is running tests and opening the page; done when the model replies without a tool call.](/assets/images/agl-nested.svg)

The resemblance I noticed holds. Each ring gathers, acts and verifies. The differences are in the verify column and the exit:

| | Claude Code's loop | Trinary's loop |
|---|---|---|
| Unit of work | One prompt | One feature |
| Who picks the checks | The model, while working | Me and the model, before any code |
| Can the builder change the checks? | Yes | Only with my approval; they're read from the plan commit |
| Who judges the result | The model that wrote it | A subagent that hasn't seen the work being done |
| Memory | The context window | Plan, task list and progress log in the repo |
| Who ends it | The model | The reviewer, then me |

Gathering and acting are nearly the same at both levels. If that was all trinary did, it would be the second copy I was worried about.

## What the outer loop catches

Trinary 2.0 writes every task, check and review to a `progress.md`. I have ten of those from 17 to 22 December, across three of my repos: nine finished features and one still being built. In 2.0, tasks the plan marks as risky get their own review, and every feature gets one at the end.

![Two parts. Inner loop: 349 of 361 coding runs, 97%, ran a check after the last code edit, and 12 did not. Outer loop, the independent reviewer's first verdict: of 32 reviews of risky tasks, 11 were approved in round 1, 18 were sent back and approved in round 2, and 3 were approved in round 3. Of 9 whole-feature reviews, 5 were approved in round 1 and 4 in round 2. Sent back at first: 21 of 32 tasks, 66%, and 4 of 9 features, 44%.](/assets/images/agl-review.svg)

By the time a review started, the builder had marked the work done and logged the checks it ran. The reviewer sent back 25 of 41 with at least one Important finding, the kind that blocks. 22 cleared on the second round and 3 on the third. None needed a fourth, where trinary would stop and ask me.

Three of those findings show what the builder's own checks missed:

- **The check used an easy case.** A guard was meant to stop a bot from opening unapproved websites. The builder's probe passed 10 out of 10. It only tried `example.com`. Some other sites were allowed without asking, even when the guard had crashed.
- **The check stayed at a small size.** A dashboard query passed all its tests. The reviewer ran it against 5,000 pages and about 13,000 links, and it took 670 to 890 ms, because the cost was pages multiplied by links.
- **The check never looked.** A style for narrow panels could never apply, because a later rule always overrode it. Every test passed.

In each case the inner loop did verify, and it checked the version of the problem it already had in mind. The reviewer started from the plan and the diff, without the history of how the code came to be.

I also changed four of the nine finished features while accepting them. Two were new requests: a nicer login page and a way to remove a connector. Two were problems. One was a box showing raw JSON. The other was serious: in a live demo, the agent misread its own shortened chat history, decided its charts were placeholders and apologised for them. The charts were fine. The full test suite and the feature review had both passed.

## My outer loop is less outer than I thought

I've been describing trinary as a loop around Claude Code's loop. That's true for who decides. It's wrong for what runs where.

Trinary is a skill, which means instructions loaded into the context. The main agent reads "verify, then review, at most three rounds" and does it as more laps of the same agentic loop. The reviewer is a tool call that starts a second loop with its own context and hands back a summary. If the main agent skipped the review and replied without a tool call, the run would simply end. Nothing in Claude Code would object.

What sits outside the main agent's judgement is a short list:

- **The reviewer's context.** It starts without the builder's conversation. My coding runs with 20 or more calls start at a median of 98,000 tokens of context and end at 270,000, and a new subagent begins without that history.
- **The plan commit.** Trinary reads the verify command from git history, so editing the plan file later doesn't change the check.
- **Me.** The agent can't accept on my behalf without breaking a written rule, and I'd see it.

Claude Code does have ways to put the exit in someone else's hands. From weakest to strongest, following the order in the [best practices](https://code.claude.com/docs/en/best-practices) page:

| Mechanism | Who decides it's done | Limit |
|---|---|---|
| "Keep going until the tests pass" in the prompt | The same model | It can stop anyway |
| [`/goal`](https://code.claude.com/docs/en/goal) | A small, fast model after every turn | It reads the conversation and can't run anything itself |
| [Stop hook](https://code.claude.com/docs/en/hooks) | Your script; exit code 2 sends Claude back to work | Overridden after eight blocks in a row with no tool call between them |
| Fresh reviewer | A model that didn't write the code | Has to be started by something |

Trinary uses the first and the last. The Stop hook is the one I'm missing. It's the only row where a program makes the decision.

The next thing I want to try is a hook that runs the plan's verify command whenever Claude tries to stop during a build. It needs a way out for the times Claude stops to ask me something, since a hook that blocks those would be worse than none. I haven't built it.

## When the outer loop is worth it

Outer loops cost money. In Anthropic's harness post, the same prompt for a retro game maker took 20 minutes and $9 with a single agent, and 6 hours and $200 with the full harness. In a later version building a music app, the three QA rounds were $10.39 of $124.70, about 8%. Checking was cheap there. The building it triggered cost the rest.

My rule after looking at all this:

- **One prompt, and a tool can say no:** use the plain loop. Give Claude the command to run. Most of my runs are this size; the median prompt takes 4 turns.
- **I'd be annoyed if it stopped early:** add `/goal` or a Stop hook.
- **A mistake would spread or be hard to see:** add a fresh reviewer and fix the checks before the build. Migrations, auth, and the first task that others will copy.
- **Only a person can tell if it's right:** keep the person, and have them use the thing.

I'd skip any outer step that repeats what the inner loop does well. A second agent rerunning the same tests was [the part of trinary 1.x](/notes/2026-12-14-unhobbling-trinary-agents) that earned the least.

## Caveats

- **The phase labels come from a script.** It goes by tool name and command text. I read samples and fixed what I found, but some calls are still in the wrong bucket. Treat the shares as good to a few points.
- **"Ran a check" is generous.** One test file or a formatter check counts the same as the full suite.
- **The 97% and the 25 of 41 are different samples.** The first is all coding runs for a month, including older trinary 1.x work. The second is ten features in six days. I'm not claiming that 61% of everything Claude finishes has a serious bug.
- **Risky tasks are picked because they're risky.** You'd expect more findings there.
- **A reviewer asked to find problems will find some.** I accepted these as worth fixing, and I haven't measured how many would have hurt anyone.
- **One person's repos**, almost all on one model.

## References

- Claude Code docs, read 23 December 2026: [How Claude Code works](https://code.claude.com/docs/en/how-claude-code-works), [How the agent loop works](https://code.claude.com/docs/en/agent-sdk/agent-loop), [Best practices](https://code.claude.com/docs/en/best-practices), [Hooks reference](https://code.claude.com/docs/en/hooks), [/goal](https://code.claude.com/docs/en/goal), [Subagents](https://code.claude.com/docs/en/sub-agents)
- Anthropic, [Building agents with the Claude Agent SDK](https://claude.com/blog/building-agents-with-the-claude-agent-sdk), 29 Sep 2025
- Anthropic, [Harness design for long-running application development](https://www.anthropic.com/engineering/harness-design-long-running-apps), 24 Mar 2026
- Anthropic, [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), 19 Dec 2024, for the evaluator-optimizer pattern
- Yao et al., [ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629), 2022
- Huang et al., [Large Language Models Cannot Self-Correct Reasoning Yet](https://arxiv.org/abs/2310.01798), 2023 (Tables 2 and 3)
- [inotives/trinary-agents](https://github.com/inotives/trinary-agents), version 2.0.0
- Earlier notes: [Unhobbling my own agent workflow](/notes/2026-12-14-unhobbling-trinary-agents), [What agent team size buys](/notes/2026-12-16-what-agent-team-size-buys), [Software factories and trinary-agents](/notes/2026-12-16-software-factories-and-trinary-agents), [30 days of Claude Code, counted](/notes/2026-11-28-claude-code-30-days-of-tool-usage), [The effectiveness of loop engineering](/notes/2026-06-27-loop-engineering-effectiveness)
