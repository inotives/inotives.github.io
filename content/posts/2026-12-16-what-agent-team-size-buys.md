---
title: "43,000 agents, 5,300 humans: what team size buys, and why my trinary workflow runs on one builder"
date: 2026-12-16
tags: [ai-agents, multi-agent, claude-code, anthropic, trinary-agents, agent-harness, token-cost]
summary: "Anthropic published numbers on how its agent teams scale: a 100-agent team got to 95% of its final score about 10 times faster than a 10-agent team, for 1.14 times the output tokens. Software was among the hardest work to split, with scaling factors of 0.38 to 0.69. I compared that with nine features from my own transcripts, six on trinary-agents 1.x and three on 2.0. Dropping the worker and reviewer per task cut output tokens by 55%, active time by 60% and list-price cost by 47%. With a sizing rule for deciding when more agents are worth it."
series: ai-engineer-with-claude
---

# 43,000 agents, 5,300 humans: what team size buys, and why my trinary workflow runs on one builder

This is the tenth note in the **AI engineer with Claude** series. The [ninth](/notes/2026-12-14-unhobbling-trinary-agents) ended with a plan to cut my trinary-agents workflow down and a promise to measure the result. Version 2.0 has now shipped three features, so I have a first "after". On 15 December the Anthropic Institute published [Evidence from scaling agents at Anthropic](https://www.anthropic.com/institute/scaling-agents), which measures the opposite move: adding agents, up to 100 on one task.

Short version:

1. **More agents mostly buy time.** Anthropic's 100-agent teams reached 95% of their final score about 10 times faster than 10-agent teams, for 1.14 times the output tokens. Smaller teams can eventually catch up.
2. **Software splits badly.** Its four software construction tests scored 0.38 to 0.69 on a scale where 1 is perfect scaling. Ten times the agents is 2.4 to 4.9 times faster.
3. **My old three-role workflow was never a team in this sense.** Trinary 1.x ran its worker and reviewer one after the other, so it paid for extra agents and got no speedup.
4. **2.0 has one builder and an independent reviewer.** Per task, output tokens fell 55%, active time 60% and list-price cost 47%, in the same codebase on the same model.
5. **More builders wouldn't have helped much.** Running every independent task in parallel would have saved about 15 minutes out of 5 active hours.

## What Anthropic measured

The headline counts first. In October, Anthropic's most-used internal agent platform had about 43,000 agents running at any one time, against about 5,300 employees. The share of agents working in teams of 10 or more went from 1% in March to 72%. The median employee on a research team peaked at about 10 agents at once on a working day, up from three. In August, Claude led 26% of the company's AI R&D, up from under 1% in February.

Those numbers describe adoption. The useful part for me is the controlled tests: 14 tasks on Claude Fable 5.2, each run by teams of 10, 30 and 100 agents.

The report fits a **team scaling factor** to each task. At 0, an extra agent adds nothing. At 1, twice the agents finish in half the time. In between, a team *k* times as large is *k* to the power of the factor times as fast.

![Bar chart of the team scaling factor for 14 internal Anthropic tests. Visual and audio: 0.91, 0.85, 0.76, 0.65. Mathematical proofs: 0.90, 0.87. Machine learning: 0.85, 0.61. Optimization: 0.64, 0.47. Software construction, highlighted: 0.69, 0.59, 0.51, 0.38. With ten times the agents, 0.91 is 8.1 times faster, 0.69 is 4.9 times faster and 0.38 is 2.4 times faster.](/assets/images/tsz-scaling-factor.svg)

Software construction averages 0.54, level with optimization at 0.56 and well below the proofs at 0.89. That fits how code gets written: the second task usually imports what the first one made.

### Two results that look like they disagree

A factor of 0.91 makes a 100-agent team 8.1 times faster than a 10-agent team. The same report says the 100-agent team was about 10 times faster on average. Both hold, because they use different finish lines.

- The **scaling factor** times how long each team took to reach 95% of what 10 agents scored after 18 hours.
- The **10x** times how long each took to reach 95% of what 100 agents scored after 18 hours. That bar is higher, and the 10-agent teams were given 180 hours to get there.

Early on, the big team is a worse deal. At 50% of the final score it was about 4 times faster and used 2.5 times the output tokens. By 95% it was 10 times faster for 1.14 times the tokens. Anthropic's explanation is setup: reading the task and laying groundwork takes about as long with 100 agents as with 10. A long task spreads that cost out. A short one doesn't.

So "same answer, sooner" is close, with a condition. "With enough time, however, smaller teams can eventually match the performance of larger ones," the report says. If the deadline is fixed, the bigger team is ahead when it arrives.

### What a factor costs

The report gives output tokens and no dollar figures. Its formula does give agent-hours, which is team size times running time. A team *k* times larger uses *k* to the power of (1 − factor) times the agent-hours.

| Factor | 3x the agents | 10x the agents |
|---|---|---|
| 0.38 (hardest software test) | 1.5x faster, 2.0x agent-hours | 2.4x faster, 4.2x agent-hours |
| 0.54 (software average) | 1.8x faster, 1.7x agent-hours | 3.5x faster, 2.9x agent-hours |
| 0.69 (easiest software test) | 2.1x faster, 1.4x agent-hours | 4.9x faster, 2.0x agent-hours |
| 0.91 (best of all 14) | 2.7x faster, 1.1x agent-hours | 8.1x faster, 1.2x agent-hours |

This table is my arithmetic. Agent-hours are only a rough stand-in for tokens, and the tests covered 10 to 100 agents, so reading it as "one agent to three" is extrapolation. For software I remember it as: four times the agents, twice as fast, twice the agent-hours.

## What trinary did before and after

The name trinary comes from three roles. In 1.x the main agent acted as project manager. Every task went to a fresh worker subagent, then to a fresh reviewer subagent, then back for rework if the reviewer objected. One task ran at a time by rule.

2.0 removes the roles. The main agent builds. Subagents review the finished feature, plus any single task the plan marks as risky. Parallel builders are allowed when files don't overlap.

I measured nine features from one private work codebase, all from this month: six on 1.x and three on 2.0. All ran on Opus 5.5. Each measurement runs from plan approval to my acceptance, so the planning interview is left out.

![Three bar charts, per task, for nine features in one codebase. Output tokens in thousands: 1.x 152, 56, 99, 88, 71 and 128, average 88; 2.0 45, 43 and 34, average 40. Active minutes: 1.x 58, 38, 46, 59, 32 and 44, average 44; 2.0 18, 21 and 14, average 18. List-price cost: 1.x $17.17, $7.58, $10.87, $12.41, $10.19 and $13.68, average $10.95; 2.0 $7.32, $5.79 and $4.91, average $5.84. Every 2.0 feature is below every 1.x feature on all three measures.](/assets/images/tsz-trinary-before-after.svg)

| Per task | 1.x (6 features, 55 tasks) | 2.0 (3 features, 17 tasks) | Change |
|---|---|---|---|
| Subagents started | 2.5 | 0.6 | −76% |
| Output tokens | 88,448 | 40,239 | −55% |
| Active time | 44 min | 18 min | −60% |
| List-price cost | $10.95 | $5.84 | −47% |
| Lines changed, tests included | 814 | 853 | +5% |

The cost is what the tokens would be at [API list prices](https://platform.claude.com/docs/en/about-claude/pricing), including cache reads and writes.

In Anthropic's terms, 1.x was a pipeline. Its worker and reviewer took turns, so adding the second agent could never shorten anything. I was paying for three roles and running at the speed of one.

**Output tokens are the small part of the bill.** Output was 16% of the 1.x cost and 14% of the 2.0 cost. The rest was context: writing it to the cache and reading it back. Every fresh subagent has to load the instructions, the plan and the relevant code before it does anything. 1.x wrote about 884,000 tokens to the cache per task, and 2.0 wrote 252,000. Anthropic's 1.14x counts output tokens only, so I wouldn't use it to estimate a bill.

### Did quality drop?

I can't tell yet. What the records do show is that independent review still finds things.

On 1.x, 13 of 55 tasks were sent back at first review. On 2.0, the reviewer looked at 10 pieces of work (six risky tasks, three whole features and one late addition) and sent back 4, with 8 blocking findings in all. One was a date test whose data never crossed the midnight it claimed to check. The reviewer proved it by breaking the code and watching the test still pass.

All 10 subagents in the 2.0 features were reviewers. The main agent never once chose to start a second builder, though 2.0 allows it.

## Would more builders have helped?

I checked the task graphs. Of the 17 tasks in the 2.0 features, 14 sat on the longest dependency chain of their plan. Only three could have run beside something else, and they took 4, 6 and 6 minutes. With unlimited agents and no coordination cost, I'd have saved about 15 minutes out of 5 active hours, or 5%.

Building also isn't where most of the time went.

![Stacked bars in minutes for two trinary 2.0 features. Feature G: building 25, final checks and feature review 29, human acceptance 67, total 122. Feature I: building 45, checks and review 23, human 15, total 83. Both together: building 70, or 34%; checks and review 53, or 26%; human 82, or 40%; total 205.](/assets/images/tsz-where-time-goes.svg)

Across the two features that ran without a pause, building took 34% of the time, final checks and review 26%, and I took 40%. If 100 agents had built everything instantly, the pair would have finished 1.5 times faster.

Anthropic's 14 tests don't have that last segment. A score tells the team how it's doing, so agents can keep going for 18 hours without asking anyone. My features end when I've clicked through them.

## A sizing rule

Before adding builders, I now ask four questions in this order:

1. **How long is the longest dependency chain?** Divide the number of tasks by it. That's the most that parallel building can give you if the tasks are similar in size. Mine came to 17 / 14, or 1.2. Below 2, use one builder.
2. **Can a machine score the result?** A test suite, a benchmark or a proof checker lets a big team run unattended. If a person has to judge each result, that person sets the pace.
3. **How much of the total time is building?** If it's a third, the ceiling is 1.5x however many agents you add.
4. **Is the time worth the tokens?** For software, assume a factor near 0.5: four agents, twice as fast, twice the agent-hours. Pay it when the deadline is real.

Whatever the answers, keep one reviewer that didn't write the code. That agent is there to catch mistakes, and its value doesn't depend on a scaling factor.

Here's how that sorts the work I do. The first row comes from the data above; the other team sizes are my judgement, not measurements:

| Work | Team |
|---|---|
| A feature with 4 to 7 tasks that build on each other | One builder, one reviewer |
| Several unrelated features | One builder each, in separate worktrees, up to the number I can accept in a day |
| The same fix or bug hunt across many unrelated files | 4 to 10 agents |
| Days of optimisation against a score, with a deadline | Where 30 to 100 agents start to make sense |

In June I [wrote](/notes/2026-06-26-multi-agent-patterns-and-when-to-use-them) that the planner, worker and verifier pattern has the "highest token overhead, highest reliability", and left open what ratio makes multi-agent worth it. For dependent feature work in one repo, I can now put a number on the overhead: 2.2 times the output tokens and 1.9 times the cost. I haven't seen reliability that pays for it.

## Caveats

- **This isn't a controlled test.** The 1.x and 2.0 features were different work. One of the three 2.0 features mostly deleted code, which is quick to write: without it, 2.0 averaged 652 changed lines per task. I also trimmed the repo's `AGENTS.md` the day before the first 2.0 feature.
- **Three features is a small sample**, and they're one or two days old. Bugs that got past review may not have surfaced.
- **Task sizes are whatever the plan said.** A "task" in 2.0 may not equal a "task" in 1.x, though the lines per task are close.
- **Active time is an estimate.** I dropped every gap over 10 minutes between model responses, which removes overnight waits and also any test run longer than that.
- **Anthropic's results are internal**, on Fable 5.2, and averaged over 14 tests it picked. Mine are on Opus 5.5.

## References

- The Anthropic Institute, [Evidence from scaling agents at Anthropic](https://www.anthropic.com/institute/scaling-agents), 15 Dec 2026 ([full PDF](https://assets.claude.com/0cc541ea7ca88ae952caee54060fba473d45947d.pdf); scaling factors per task are in Figure 10, the 50% and 95% comparison in Figure 11)
- AI Frontier Post, [coverage of the report](https://aifrontierpost.com/articles/anthropic-43000-internal-agents-scaling-report-dec15/), 15 Dec 2026, where I first saw it
- Anthropic, [API pricing](https://platform.claude.com/docs/en/about-claude/pricing), read 16 Dec 2026
- [inotives/trinary-agents](https://github.com/inotives/trinary-agents), with the 2.0.0 changelog
- Earlier notes: [Unhobbling my own agent workflow](/notes/2026-12-14-unhobbling-trinary-agents), [Multi-agent patterns and when to actually use them](/notes/2026-06-26-multi-agent-patterns-and-when-to-use-them), [The effectiveness of loop engineering](/notes/2026-06-27-loop-engineering-effectiveness), [Elephants, Goldfish and my trinary workflows](/notes/2026-11-02-elephants-goldfish-and-trinary-agents)
