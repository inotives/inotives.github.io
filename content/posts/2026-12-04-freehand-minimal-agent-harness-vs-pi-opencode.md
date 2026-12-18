---
title: "FreeHand: Microsoft's one-tool agent harness, tested against Pi and OpenCode"
date: 2026-12-04
tags: [ai-agents, agent-harness, freehand, pi, opencode, microsoft, claude, coding-agents, skills, benchmarks]
series: building-ai-systems
summary: "Microsoft Research's FreeHand gives a frontier model a 202-word prompt, one bash tool, a context file it can edit, and a meter for tokens, cost and time. Its paper says that beats Codex, Claude Code, Gemini CLI, OpenCode, Pi and DeepSeek Harness on score and cost in all 11 settings it ran. Pi, which already calls itself minimal, comes second. This note covers what FreeHand leaves out, how it compares with Pi and OpenCode, and what happened when I ran all three, plus Pi stripped down to bash only, on the same small job: the code came out nearly identical, and the cost differences came mostly from how much each harness sends before the task."
---

On 3 December, Microsoft Research's [FreeHand](https://github.com/microsoft/FreeHand) went up GitHub's trending list. It's an agent harness, and its README describes it in one line: "a ~200-word prompt, one bash tool, a context the model edits itself, and a meter for context, cost and time." The repo's description goes further: with frontier models it "beats Codex, Claude Code, Gemini CLI, OpenCode, Pi and DeepSeek Harness, scoring highest at the lowest cost in every setting we ran."

The timing is interesting. Most of this year's harness work has been about adding things: skill catalogues, subagent frameworks, plugin marketplaces, MCP servers by the dozen. I've written plenty about that side, from [building skills properly](/notes/2026-06-04-skills-for-crypto-compliance-workflows) to [what mattpocock/skills is good for](/notes/2026-05-20-evaluating-mattpocock-skills). FreeHand asks the opposite question: how little does an agent need?

My own numbers already hinted at an answer. In [30 days of Claude Code](/notes/2026-11-28-claude-code-30-days-of-tool-usage), Bash accounted for 47,795 of 69,808 tool calls. That's 68%, inside a harness with 22 built-in tools. The model was already doing most of its work through the shell.

Two open-source harnesses I use are the obvious comparisons. [Pi](https://github.com/earendil-works/pi) describes itself as "a minimal, extensible agent harness that you can make your own." [OpenCode](https://github.com/anomalyco/opencode) is the full-featured open-source coding agent I've [run alongside Claude Code](/notes/2026-05-10-opencode-alongside-claude-code) since May. Pi matters most here, because FreeHand and Pi both claim to be minimal and they mean different things by it.

## A note on sources and the test

The FreeHand facts come from the repository at commit `cf09267` (v0.1.1, 3 December) and its paper, [Freehand: The Bitter Lesson Comes to Agent Harnesses](https://arxiv.org/abs/2612.02442) (arXiv 2612.02442, 1 December). The paper's authors are from Microsoft Research Asia and three Chinese universities. It hasn't been peer reviewed, and every benchmark in it was run by the people who built the harness. Read its numbers as a strong claim from an interested party, not a settled result.

The Pi facts come from its repository at v1.8.0 (3 December), and the OpenCode facts from its README and docs at v2.4.4.

The hands-on test is mine. I ran it on 4 December with Claude Opus 5.5 through the Anthropic API. It's one small job, three rounds per setup, and section 5 spells out its limits.

## 1. What FreeHand is, and what it leaves out

Here is FreeHand's entire system prompt, from `src/freehand/prompt.md`. It's 202 words:

> You are a coding agent. You run inside a minimal framework: one loop that sends this conversation to you, executes the tools you call, and appends their results. Nothing else is decided for you. How you approach the task, how you use your context, and so on are all yours to manage. We do not restrict how you complete the task; your goal is to complete it as efficiently and accurately as possible, giving it your best effort.
>
> Tool: bash.
>
> Your editable context is stored in {transcript_path}. The framework writes it after every turn. You can edit it to remove, shorten or reorganize anything; if the file changes, your version is what gets sent next. [...] After each turn the framework appends one line with the turn number, the current context size, tokens and cost so far, and elapsed time. When the task is done, reply without calling a tool: that reply ends the task, so say what was produced and where.

There's no "read a file before you edit it", no "prefer the search tool to grep", no plan-then-act checklist. The prompt describes the environment and stops there.

The tool list is one entry. `bash` takes a `command` and an optional `timeout_s`, from 1 second to 24 hours, chosen by the model on each call. Its description tells the model how to run a long job: start it with `nohup`, write to a log, and read the log later. Output over 40,000 characters is cut in the middle, and the full text is saved to a file the model can read.

The third piece is the one nobody else does. After every turn, the conversation is written to `transcript.json`, and the model may edit that file. If it shrinks a bulky tool result or deletes a dead end, the edited version is what gets sent next. There's no automatic compaction by default. The model manages its own memory, and the meter line tells it how big the context is and what it has cost so far.

The paper describes this as a list of decisions that FreeHand hands back to the model:

| Decision | Typical harness | FreeHand |
| --- | --- | --- |
| How to approach the task | Rules, workflows and reminders in a long system prompt | A descriptive prompt with no rules |
| Which tools to use | Dozens of purpose-built tools | One `bash` tool |
| How long a command runs | Fixed timeouts and poll intervals | The model sets each timeout and can detach jobs |
| What stays in context | Automatic compaction at a fixed threshold | The model edits its own transcript |

Skills and MCP still work, but neither adds anything to the tool list. Skills use the usual `SKILL.md` format. FreeHand lists each one in the first message as a single line (name, description, path) and tells the model to "read a file when your task matches its description." MCP servers are reached from the shell: the model runs `freehand mcp tools <server>` to see what a server offers and `freehand mcp call <server> <tool>` to use one. In the source's words: "No tool schema is in the context until the model asks for it." That's the same idea as [skills over MCP](/notes/2026-11-29-skills-over-mcp) and the fix for the [context bloat](/notes/2026-06-27-context-bloat-from-skills-tools-mcp) I wrote about in June, taken all the way.

Two caveats before the numbers.

**"Minimal" describes what the model sees, not the codebase.** The source tree is about 81,000 lines, though 45,000 of those are one JSON file of model metadata. It includes a terminal UI, a browser UI, a desktop app in beta, per-turn undo, session resume, an MCP client, Git integration and HTML export. The README says so plainly: "The model-facing side stays this small on purpose. The human-facing side is complete."

**There's no sandbox and no approval prompt.** Commands run as you, with your files, network and credentials. The README's advice is to run it in a container or VM for code you don't trust. The paper argues that safety belongs to the execution environment, not to prompt rules. I agree with that in principle. In practice it means the person running FreeHand has to build the boundary that other harnesses provide out of the box.

## 2. The paper's case

The paper runs five benchmarks: Terminal-Bench 4, Terminal-Bench Science, Agents' Last Exam, OSWorld 2.1 and AutomationBench. It uses three frontier models (GPT-6-astra, Claude Opus 5.5 and Gemini 4 Carbon) at high reasoning effort, with 2 to 5 rounds per benchmark. Averaged over the ten GPT-6-astra and Opus 5.5 settings:

| Harness | Mean score | Mean cost per task | Mean runtime per task |
| --- | --- | --- | --- |
| FreeHand | 63.2% | $3.23 | 31.7 min |
| Pi | 59.3% | $4.49 | 36.5 min |
| First-party (Codex, Claude Code) | 58.4% | $6.70 | 33.0 min |
| DeepSeek Harness | 57.4% | $12.76 | 35.1 min |
| OpenCode | 56.8% | $5.16 | 32.0 min |

FreeHand has the highest score and the lowest cost in all 11 settings, the third model included. The authors report the gains as statistically significant (p < 0.001).

The result I didn't expect is that Pi comes second, ahead of the first-party harnesses that the model vendors built for their own models. That's what you'd predict if the paper's thesis is right, since Pi is the closest thing to FreeHand in the comparison.

The paper's thesis is that harness presets help weaker models and hold back stronger ones. Its audit counts what each harness sends before the model has seen the task:

![Bar chart of each harness's static prefix in tokens, with default tool count. Codex CLI about 15.1K tokens and 23 tools; Gemini CLI 9.5K and 16; Claude Code 8.5K and 22; DeepSeek Harness 6.5K and 34; OpenCode 5.2K and 10; Pi 1.2K and 4; FreeHand about 350 tokens and 1 tool.](/assets/images/freehand-harness-prefix.svg)

That prefix is re-sent on every turn. Prompt caching makes the repeats cheaper, but the model still reads it every time. The paper's figure for Claude Code is "38–199 runtime reminders per task" on top of the prefix.

Two ablations are more convincing than the headline table, because they change one thing inside FreeHand's own loop:

- **Put Codex's prompt and tools back into FreeHand.** On Agents' Last Exam with GPT-6-astra, accuracy drops from 67.5% to 63.7% and cost rises 68%. On Terminal-Bench 4, accuracy drops from 57.1% to 54.6% and cost rises 53%.
- **Replace self-managed context with compaction at 90%.** Accuracy doesn't move (67.7% against 67.5%, and 56.8% against 57.1%), but cost rises 19% and 7%. The headline feature saves money on long tasks. It isn't where the accuracy gain comes from. The accuracy comes from the empty prompt and the single tool.

The paper also reports a reversal, and the README puts it near the top. With cheaper models, the first-party harness wins on Terminal-Bench 4:

- Claude Code leads with Claude Sonnet 5.5, 41.6% against 34.9%.
- Codex leads with GPT-6 Sol, 34.9% against 29.2%.
- DeepSeek Harness leads with DeepSeek V4.1 Flash, 28.9% against 23.8%.

The paper calls this going "from crutch to cage". The presets that carry a weaker model hold back a stronger one. The README's advice follows from it: "Use it with a frontier model."

## 3. Pi: minimal, and yours to rebuild

Pi has been the minimalist option for over a year. When I [compared it with DeepSeek Harness](/notes/2026-08-21-deepseek-harness-agent-runtime-comparison) in August, its coding agent shipped with four tools (`read`, `write`, `edit`, `bash`) and deliberately left out MCP, subagents, plan mode and permission popups. The README still says it "skips features like sub-agents and plan mode. Ask Pi to build what you want, or install a package that does it your way."

Two things have changed since August. MCP now ships as a built-in extension: `pi mcp add` connects a server, and MCP tools are "deferred" by default, so their schemas stay out of the prompt until a `tool_search` call loads them. There's also an optional `codemode` tool, which runs JavaScript that calls the other tools and returns only the script's output to the model. Both are off until a server or setting turns them on, so a default session still starts with four tools.

The difference from FreeHand is who makes the decisions. FreeHand decides, once, that the model should decide. Pi leaves the decisions to you. Its default prompt still carries file-tool rules. The paper quotes them: Pi "explicitly directs the model to use read instead of cat or sed to inspect files." Pi also compacts automatically when the context gets within 16,384 tokens of the window. The paper frames the gap between FreeHand and Pi on Terminal-Bench 4 as exactly those two things: removing them "yields +6.0 pp (Astra) and +4.8 pp (Opus) at 20–35% lower cost."

Both are settings in Pi, though:

- `--system-prompt` (or a `SYSTEM.md` file) replaces the prompt.
- `--tools bash` cuts the tool list to one.
- `"compaction": {"enabled": false}` in `settings.json` turns off compaction.
- A `context` event hook in an extension can rewrite the messages before every model call.

That covers most of FreeHand's model-facing design. The missing piece is the editable transcript: you'd have to write it yourself as an extension. The lineage runs the other way too. FreeHand's optional compaction, per its README, "is adapted from pi."

So I tested a fourth setup: Pi with only bash, a short descriptive prompt modelled on FreeHand's, and compaction turned off.

## 4. OpenCode: the full harness

OpenCode sits at the other end. It ships two primary agents you switch between with Tab: `build`, with full access, and `plan`, which is read-only, refuses edits and asks before running shell commands. There's a `general` subagent for searches, plus a permission system, custom agents, skills, MCP and a desktop app. The paper counts 10 default tools and a system prompt of about 1,500 words. That prompt tells the model to prefer purpose-built tools to the shell, batch its reads, make every edit through `apply_patch` and verify its changes.

That's a lot of the "deciding for the model" that FreeHand removes. But much of what OpenCode adds is for the person, not the model. Plan mode, permission prompts and per-agent tool limits are how a team lets an agent loose in a real repository without a container around it. FreeHand doesn't remove that need. It leaves it to you.

## 5. A small hands-on test

**The setup.** I built a small Python repo: a trade ledger with a FIFO profit-and-loss function, one failing test, and 30 days of market-feed logs (8.3 MB, 120,000 lines). Every run got the same prompt with three jobs:

1. Fix the bug. The function closed the newest lot first, which is LIFO, not FIFO.
2. Add an `unrealised_pnl` function, a `python -m ledger.cli summary` command and tests for both.
3. Find every sequence gap in the logs and write them to `gaps.json`.

Hidden tests the agents never saw graded each run.

There were four setups:

- FreeHand v0.1.1
- Pi v1.8.0 with its defaults
- Pi with bash only, the short descriptive prompt and compaction off
- OpenCode v2.0.26 (the CLI build on my machine)

All four ran Claude Opus 5.5 at high effort (OpenCode at its default), three rounds each, on a fresh copy of the repo every time.

The results, as means over three rounds:

| Setup | Model calls | Tool calls | Input tokens | Output tokens | Cost | Time |
| --- | --- | --- | --- | --- | --- | --- |
| FreeHand | 7.7 | 6.7 | 81K | 6.3K | $0.24 | 63 s |
| Pi, bash only | 8.3 | 7.3 | 70K | 6.5K | $0.21 | 62 s |
| Pi, defaults | 9.3 | 9.0 | 110K | 7.2K | $0.25 | 70 s |
| OpenCode | 8.0 | 9.0 | 203K | 4.0K | $0.32 | 59 s |

![Three bar panels comparing FreeHand, Pi with bash only, Pi with defaults and OpenCode. Starting prompt with a clean config: 1,444, 810, 2,427 and 7,483 tokens. Mean input tokens per run: 81K, 70K, 110K and 203K. Mean cost per run: $0.24, $0.21, $0.25 and $0.32.](/assets/images/freehand-small-test.svg)

What I saw:

**The work was the same.** All 12 runs found the LIFO bug, and all 12 fixed it by pulling the matching into a shared `_fifo()` helper that `realised_pnl` and the new function both use. The variable names barely differed. On a job this size, Opus 5.5 writes the same code whichever harness it runs in.

**Nearly everything went through the shell.** FreeHand made 20 tool calls across three rounds, all `bash`. Pi with defaults made 25 `bash` calls, one `edit` and one `write`, even though its prompt tells it to use `read` and `edit`. OpenCode made 24 `shell` calls, 2 `edit` calls and 1 `write`, and wrote most files through heredocs even though its prompt asks for patches. Given a shell, Opus mostly used it, whatever the instructions said.

**Cost followed the prefix.** OpenCode sent 2.5 times as many input tokens as FreeHand for the same work, and 2.9 times as many as stripped-down Pi. Its first request was about 15,000 tokens before any work started, and every later call carried that again. Prompt caching kept the bill difference smaller than the token difference: OpenCode cost 35% more than FreeHand, not 150% more. The cheapest setup was Pi with bash only, which beat FreeHand on both cost and tokens.

**Global skills leak into every harness.** This one I didn't plan to measure. On my machine, default Pi's first request was 5,012 tokens. With an empty home directory and a one-line task, it was 2,427. The task accounts for a few hundred tokens of the gap. Most of the rest is the ten skills in `~/.agents/skills`, which Pi lists in every session. OpenCode went from about 15,000 to 7,483 the same way, which means my global skills and config were adding about 7,000 tokens to every OpenCode call. FreeHand only reads its own `~/.freehand/skills` folder plus the project's skills in folders you've trusted, so the skills I installed for other tools never reached it. If you use several harnesses, the shared skills folder is a cost in all of them.

**The self-editing context fired once, and missed.** In one FreeHand round, a `uniq -c` over all the logs put about 25,000 tokens into the context. The next turn, the model wrote a script to cut that output out of `transcript.json`. The script looked for strings over 100,000 characters, but FreeHand had already capped the output at 40,000 characters, so nothing matched. The trace records the edit as removing nothing, and the run finished with the extra 25,000 tokens in its context. In the other two FreeHand rounds, the context was never edited. That fits the paper's own data: models left the context alone on 99.8% of short AutomationBench tasks. The feature is built for multi-hour runs, and a one-minute job never needs it.

**My test had a flaw, and all 12 runs caught it.** The fixture's `ERROR msg=sequence_gap` lines report three gaps, but when I generated the data I didn't remove the ticks they call missing. Every run checked the sequence numbers and noticed the contradiction. Ten runs wrote the three gaps the feed reported and flagged the mismatch. Two runs (one FreeHand, one OpenCode) wrote an empty list, explained that the alerts were false alarms, and offered the three reported rows as the alternative. My hidden test marked those two as failures. They aren't failures, so I count job 3 as a tie. The FreeHand run that wrote the empty list also used the most input tokens of any FreeHand run (138K), because it checked the timestamps and tick counts in every file before deciding.

**The limits are real.** This is one small job, one model, three rounds per setup, and an ambiguous third task. It shows that the harnesses cost different amounts for the same work and that the shell does most of the work in all of them. It can't confirm or refute the paper's claim about hard, multi-hour tasks, which is where FreeHand's design is meant to pay off.

## 6. When minimal wins, and when it doesn't

Between the paper and my small test, here's where each harness fits:

| Situation | Better fit | Why |
| --- | --- | --- |
| Frontier model, long or open-ended task, you already run agents in a container | FreeHand | The paper's strongest results are on multi-hour tasks, where self-managed context and model-set timeouts matter |
| Cheaper or smaller model | The model's first-party harness | The paper's own reversal: presets help models that need them |
| You want to own the harness and build on it | Pi | Every preset is a setting. Bash-only Pi was the cheapest setup in my test |
| A team working in a shared repository without a sandbox | OpenCode | Plan mode, permissions and per-agent tool limits protect the person, not the model |

On skills: a minimal harness doesn't mean giving up skills. FreeHand still loads `SKILL.md` files. It just lists them as one line each and lets the model read the file when it wants it. What it gives up is everything a harness tells the model in advance: which tool to prefer, which order to work in, when to summarise. That matches what I found [counting my own month](/notes/2026-11-28-claude-code-30-days-of-tool-usage). The skills that earned their place were whole workflows I'd written down. The tool-preference rules were things the model mostly ignored anyway.

I'll keep using Pi and OpenCode, and I'll try FreeHand next on a long, messy data job inside a container, where its design should matter. The thing I'll change straight away is the shared skills folder. It was adding over 2,000 tokens to every call in Pi and several thousand in OpenCode, for skills those sessions never used.

## References

- [microsoft/FreeHand on GitHub](https://github.com/microsoft/FreeHand)
- [FreeHand project page](https://microsoft.github.io/FreeHand/)
- [Zeng et al., "Freehand: The Bitter Lesson Comes to Agent Harnesses", arXiv 2612.02442](https://arxiv.org/abs/2612.02442)
- [freehand-ai on PyPI](https://pypi.org/project/freehand-ai/)
- [FreeHand security model](https://github.com/microsoft/FreeHand/blob/main/docs/security.md)
- [Pi repository](https://github.com/earendil-works/pi)
- [Pi coding agent docs: extensions](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/extensions.md)
- [Pi coding agent docs: MCP](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/mcp.md)
- [Pi coding agent docs: codemode](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/codemode.md)
- [OpenCode repository](https://github.com/anomalyco/opencode)
- [OpenCode docs: agents](https://opencode.ai/docs/agents)
- [Rich Sutton, "The Bitter Lesson"](http://www.incompleteideas.net/IncIdeas/BitterLesson.html)
- Related notes: [What Are Agent Harnesses?](/notes/2026-05-02-what-are-agent-harnesses), [Stop Chasing Models, Start Building Harnesses](/notes/2026-06-19-stop-chasing-models-start-building-harnesses), [DeepSeek Harness compared with Hermes, Pi and OpenCode](/notes/2026-08-21-deepseek-harness-agent-runtime-comparison), [Context Bloat](/notes/2026-06-27-context-bloat-from-skills-tools-mcp), [Skills over MCP](/notes/2026-11-29-skills-over-mcp)
