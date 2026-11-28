---
title: "30 days of Claude Code, counted: which skills and tools actually carry product work"
date: 2026-11-28
tags: [claude-code, skills, subagents, mcp, ai-agents, developer-workflow, ai-engineering]
series: ai-engineer-with-claude
draft: false
summary: "Third entry in the AI engineer with Claude series. Instead of testing one feature, I counted everything Claude Code did across a month of real product work: 229 sessions, about 20 repos, 2,269 prompts and 69,808 tool calls. Two skills set the shape of the work: trinary-agents runs the planned coding (47 sessions, about 21 subagents each) and frontend-design runs the UI work (19 sessions, 54 browser actions each). Subagents made 64% of all tool calls, half of all Bash was reading code, and the browser was the most-used MCP server by a factor of six."
---

This is the third note in the **AI engineer with Claude** series. The [first](/notes/2026-11-25-claude-code-mode-tokens-and-time) measured Code Mode and the [second](/notes/2026-11-26-claude-code-ship-measured) measured `/ship`. Both were controlled runs on purpose-built tasks.

This one is the opposite. No experiment, no planted bugs. I took every Claude Code transcript from the last 30 days of normal work and counted what Claude actually reached for: which skills, which built-in tools, which MCP servers, which shell commands. The point is to show what AI-assisted engineering looks like in practice, on real products, rather than in a demo.

I went in with a guess: I use Anthropic's **frontend-design** skill a lot for UI work, and my own **trinary-agents** skill for most coding. The data agrees, but the more interesting part is what sits underneath those two.

Short version:

1. **Two skills shape the month.** `trinary-agents` loaded in 47 of 229 sessions, `frontend-design` in 19. Sessions that loaded a trinary skill were under a quarter of all sessions but made **53% of all tool calls**.
2. **Most of the work happens where I don't look.** Subagents made **64%** of the 69,808 tool calls. Claude launched 1,471 subagents in the month and asked me 796 questions.
3. **Each skill leaves a fingerprint.** A trinary-agents session launches about **21 subagents** and asks about **11 questions**. A frontend-design session makes about **54 browser actions** and **46 file edits**. A session with no skill does about 4 edits.
4. **Bash is the real workhorse.** 47,795 Bash calls, two-thirds of everything. Half of them are `grep`, `sed`, `cat` and friends: reading code.
5. **The browser is the most-used MCP server by far.** `claude-in-chrome` made 2,944 calls, 64% of all MCP traffic. It's how Claude checks the UI it just built.

## What I counted

Claude Code writes every session to a JSONL file under `~/.claude/projects/`, one line per message, with each tool call stored as a `tool_use` block. Subagent transcripts live in a `subagents/` folder next to their parent session. I parsed every line with a timestamp between **29 October and 28 November 2026** and counted:

- every `tool_use` by name, split into main agent and subagent;
- every `Skill` call by the skill it loaded;
- every `Agent` call by subagent type;
- every MCP call by server;
- every `Bash` call by its first command, after stripping a leading `cd`.

I **left out** the benchmark sessions from the two earlier posts in this series (62 `codemode-bench`, `bench-runs` and `ship-runs` folders), plus throwaway probe and practice folders. What's left is 229 sessions across about 20 repos that had real work in them: a multi-agent orchestration app, a couple of data platforms, a DuckDB ELT tool, infrastructure jobs, internal knowledge tools and this blog. Some are personal, some are for work. I've kept work repos unnamed.

The model was Opus 5.5 for 98% of turns, with a little Sonnet 5.5 and Haiku 5.5 from subagents that set their own model.

![Five boxes from left to right showing how 30 days of Claude Code stack up. You: 2,269 prompts typed across 229 sessions in about 20 repos. Skills: 239 skill loads in 102 sessions, led by trinary-agents with 50 and frontend-design with 41. Main agent: 25,324 tool calls, including 1,385 subagent launches and 796 questions back to me. Subagents: 44,484 tool calls, 64% of the total, 35,622 of them Bash. Tools: 69,808 calls in total, of which Bash 47,795, file reads, edits and writes 11,804, and MCP 4,591 with the browser at 2,944.](/assets/images/ai-usage-30d-layers.svg)

The first thing the picture shows is the fan-out. I typed 2,269 prompts. Those turned into 69,808 tool calls, about **30 per prompt**. Most of that multiplication happens in two places: skills, which tell the main agent how to run a piece of work, and subagents, which do it.

## Skills: two do most of the shaping

A skill is a packaged set of instructions Claude loads when a task matches it. Claude loads it through the `Skill` tool, either because I named it in a prompt or because the request matched its description. Almost none of the 239 loads came from me typing a slash command.

![Bar chart of the twelve most-used skills by number of sessions that loaded each at least once, out of 229. trinary-agents 47 sessions and 50 loads, frontend-design 19 and 41, ship-pr 16, trinary-rapid 14 and 15, merge-stack 12, feature 11 and 15, code-review 11 and 25, claude-in-chrome 8 and 10, rehearse 5, claude-api 5 and 12, google-workspace 5, dataviz 3. Bars are coloured by origin: my workflow skills, Anthropic or plugin skills, and skills that live in one work repo.](/assets/images/ai-usage-30d-skills.svg)

102 of 229 sessions loaded at least one skill. They fall into three groups.

**My workflow skills.** `trinary-agents` is the skill I use to deliver a planned feature. A project-manager agent breaks it into dependency-tracked tasks, worker subagents build each task, and a reviewer subagent checks each one, with Markdown handoffs written to a `trinary-workspace/` folder in the repo. `trinary-rapid` is the small version for a fix or a one-sitting feature: a short interview, one plan, one review. Together they loaded in **54 sessions**, more than any other group.

**Anthropic and plugin skills.** `frontend-design` is the one I lean on for UI: it pushes Claude towards a deliberate visual direction instead of the default card-grid look. It loaded in 19 sessions but **41 times**: long UI sessions often loaded it more than once. `code-review` (25 loads) is the built-in reviewer that `/ship` uses. `claude-in-chrome` loads the browser automation rules, `claude-api` loads the Claude API reference whenever code touches a model call, and `dataviz` gets loaded for charts like the ones in this post.

**Repo-specific skills.** `ship-pr`, `merge-stack`, `feature` and `rehearse` live inside a pair of related work repos and encode their release process: stacked PRs, merge order, rehearsing a deploy. They never load anywhere else, and `ship-pr` alone loaded in 16 of the 36 sessions there. This is the pattern I'd recommend most: when a repo has a process that Claude keeps getting slightly wrong, write it down as a skill next to the code.

## Each skill leaves a fingerprint

Counting loads says which skills I use. It doesn't say what they change. So I compared the average session for each skill against the 127 sessions that loaded no skill at all.

![Four small bar charts of averages per session for sessions that loaded trinary-agents (47 sessions), trinary-rapid (14), frontend-design (19), and no skill (127). Subagents launched: 21.1, 19.8, 6.8 and 0.8. Questions asked with AskUserQuestion: 11.4, 12.4, 3.3 and 0.3. Browser actions with claude-in-chrome: 7.1, 6.5, 54.0 and 6.1. File edits plus writes: 31.0, 25.6, 46.2 and 4.4.](/assets/images/ai-usage-30d-session-fingerprint.svg)

The two big skills produce very different sessions.

**A trinary session delegates and asks.** About 21 subagent launches and 11 questions per session. The questions are the interview and the plan approvals: which scope, which trade-off, is this task done. The subagents do the building, so the main agent's own edit count stays moderate at 31. Underneath, each trinary-agents session drove about **580 subagent tool calls**. This is also where the month's volume came from: these sessions were under a quarter of the total and made 53% of all tool calls.

**A frontend-design session edits and looks.** About 46 file edits and 54 browser actions per session, with few subagents and few questions. That's the loop I want for UI: change the component, open the page, take a screenshot, read the console, change it again. The skill makes the design choices; the browser is how Claude checks them against the real page instead of guessing.

**A session with no skill is small.** About 4 edits, under one subagent, almost no questions. These are lookups, git chores, "check out this PR", "start the dev server". Plenty of real work is like that, and it doesn't need a skill.

Ten sessions loaded two of these skills and count in both groups. Seven were trinary-agents plus trinary-rapid, three were trinary-agents plus frontend-design: a planned feature with a UI part.

## Built-in tools: subagents do most of the calling

![Stacked bar chart of built-in tool calls, split into main agent and subagents. Bash 47,795 (12,173 main, 35,622 subagents), off the scale. Read 5,869. Write 3,425. Edit 2,510. Agent 1,471, almost all from the main agent. SubagentHandback 1,274, subagents only. AskUserQuestion 796, main only. SendMessage 439. ToolSearch 535. Skill 239. Monitor 139. Artifact 94.](/assets/images/ai-usage-30d-tools.svg)

The split by caller tells you what each layer is for.

- **Subagents make 64% of all calls**, and 80% of their calls are Bash. They're the hands.
- **The main agent coordinates.** `Agent` (1,385 launches), `AskUserQuestion` (796), `SendMessage` (431, follow-ups to running subagents) and `Skill` are almost entirely main-agent tools. It plans, delegates, checks in with me and keeps the subagents on track.
- **`SubagentHandback` (1,274)** is how a subagent returns its result. It's close to the launch count, so nearly every subagent finished with a proper handback rather than timing out.
- **`ToolSearch` (535)** loads deferred tools. With a dozen MCP servers connected, most tool schemas aren't loaded until Claude asks for them, so this is the price of having many servers around.
- **`Write` outnumbers `Edit`.** Partly new files, and partly the trinary workflow writing a fresh Markdown handoff for each task.

### What Bash was for

![Bar chart of 47,795 Bash calls grouped by first command. Search and read files (grep, sed, cat, ls and similar) 23,361 or 49 percent. Shell plumbing (cd, loops, export, mkdir, rm, sleep) 9,704 or 20 percent. Running Python or Node scripts 6,939 or 15 percent. git 4,845 or 10 percent. Package and build 2,057 or 4 percent. GitHub and GitLab CLI 400. Containers and cloud 385. Network 104.](/assets/images/ai-usage-30d-bash.svg)

Half of all Bash is **reading code**: `grep` (8,461), `sed -n` to print a line range (7,863), `cat` (4,755). That's four times as many reads as the dedicated `Read` tool (5,869). Most of it comes from subagents, which tend to explore with the shell, and from auto mode, which lets Claude read with `cat` and `sed` instead of asking for a separate tool call.

The next biggest slice is **throwaway scripts**. 6,939 calls ran `python3`, `node` or `uv`, usually a short script to parse a JSON file, check a data set or transform something too fiddly for `sed`. This post's numbers came from exactly that.

`git` at 10% is what you'd expect from a month of branches and PRs. `gh` and `glab` together are under 1%: most PR work goes through `/ship`, `/steward` or a repo skill, not raw CLI calls.

## MCP servers: the browser wins by a mile

![Bar chart of MCP tool calls by server. claude-in-chrome 2,944. My own in-house data and knowledge MCP servers 466 combined. context-mode 417. open-knowledge 188. Claude Code desktop tools 171. codegraph 156. Google Workspace 142. Claude_Browser 39. Atlassian 27. Slack 20. Claude Docs 17.](/assets/images/ai-usage-30d-mcp.svg)

4,591 MCP calls, and two-thirds of them were the browser. `claude-in-chrome` drives a real Chrome window: click, type, take a screenshot, run JavaScript on the page, read the console. Its top actions were `computer` (clicks and screenshots, 1,140), `javascript_tool` (473) and `browser_batch` (353). It's the verification half of every UI change.

The rest is a long tail that's still worth looking at:

- **In-house MCP servers (466).** Seven small servers I or my team wrote, for querying data platforms, describing tables and searching a knowledge graph. Each is small, but together they're the second-biggest source. Writing a narrow MCP server for your own data is cheap and gets used.
- **context-mode (417)** runs a command in a sandbox and returns only the part of the output that matters, which keeps large outputs out of the context window.
- **open-knowledge (188)** and **codegraph (156)** are both about knowing where things are: one for notes and runbooks, one for a symbol index of the code.
- **SaaS connectors** (Google Workspace, Atlassian, Slack, Claude Docs) together made just over 200 calls. They're useful when a task starts in a spreadsheet or a ticket, but they're not where engineering time goes.

## When the work happened

![Column chart of tool calls per day from 29 October to 28 November 2026. Most weekdays fall between 1,000 and 4,500 calls, with peaks of 6,183 on 6 November and 6,582 on 27 November. Most weekend days are under 1,300, the lowest 96 on 15 November. 28 November is a partial day.](/assets/images/ai-usage-30d-daily.svg)

Activity is lumpy. A quiet weekday is about 1,000 tool calls; a big one is over 6,000. The peaks are not me typing more. They're long agentic runs: on 6 November the subagents of one session, including a multi-agent workflow run, made about 4,100 calls; on 2, 7 and 18 November, trinary-agents sessions made 80–94% of the day's calls; on 20 November a release went through the work repos' skills, and 27 November had a release and two trinary runs. A busy day is a day when I handed off something big.

## What this says about AI engineering in practice

- **The skill is the unit of process.** The two skills I use most aren't clever prompts; they're a delivery process (plan, build, review) and a design process (choose a direction, build, look at it). Both turn one prompt into hundreds of tool calls that follow the same shape every time. If you do something the same way more than a few times, it should probably be a skill.
- **Delegation is most of the volume.** 64% of tool calls came from subagents. The main agent's job is mostly to plan, ask and hand off. That's why the trinary sessions ask so many questions: the decisions stay with me, the typing doesn't.
- **Verification is a first-class tool.** The browser is the top MCP server and the frontend-design sessions spend more calls looking than editing. Claude building UI without looking at it is guessing.
- **Reading dominates writing.** For every file edit or write there were about four Bash reads plus the `Read` tool. Most of an agent's time on real code is spent finding out what's there, the same as for a person.
- **Small custom tooling gets used.** Repo-specific skills carry each repo's release process, and seven small in-house MCP servers together beat every SaaS connector. The off-the-shelf pieces are the base; the custom pieces are what make it fit.

## Caveats

- **One person, one month.** This is my usage, on my projects, with my habits. A team or a different stack would look different.
- **Counts, not quality.** A tool call is a tool call. This doesn't say whether the work was good, only what Claude reached for to do it.
- **Session groups overlap and aren't controlled.** The fingerprint chart compares sessions that chose a skill with sessions that didn't. Trinary sessions are big partly because I pick that skill for big work.
- **Category lines are judgement calls.** Which Bash commands count as "reading", and which MCP servers are "in-house", are my groupings.

## References

- Claude Code docs: [Skills](https://code.claude.com/docs/en/skills)
- Claude Code docs: [Subagents](https://code.claude.com/docs/en/sub-agents)
- Claude Code docs: [Connect Claude Code to tools via MCP](https://code.claude.com/docs/en/mcp)
- Previous entries: [Code Mode, measured](/notes/2026-11-25-claude-code-mode-tokens-and-time) and [/ship, measured](/notes/2026-11-26-claude-code-ship-measured)
