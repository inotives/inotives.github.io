---
title: "How Claude Code remembers: five layers of agent memory, tested on my own machine"
date: 2026-12-03
tags: [claude-code, agent-memory, agentic-memory, context-engineering, compaction, subagents, second-brain, ai-engineering]
series: ai-engineer-with-claude
draft: false
summary: "Fourth entry in the AI engineer with Claude series. I took apart how Claude Code stores memory on a local machine: CLAUDE.md instructions, the auto-memory index and topic files, session transcripts and compaction, checkpoints and subagent memory. Then I tested it: 53 controlled headless sessions plus a month of real transcripts. The memory is small, plain Markdown and works well inside one repo. It saves when asked or at milestones, not when you mention something in passing; the 200-line, 25 KB index cap is exact; compaction keeps 7% of the context; and it never prunes itself. It does not replace a knowledge vault. It changes what the vault is for."
---

This is the fourth note in the **AI engineer with Claude** series, and a follow-up to [the recursive self-improvement piece](/notes/2026-11-30-recursive-self-improvement). That article ended on a loop: generate, verify, retain or discard, repeat. Most of the attention goes to the first two steps. This note is about the third. An agent that cannot retain anything between sessions cannot improve across them, however good its verifier is.

So the question here is practical: when I work with Claude Code every day, what does it actually remember, where does that live on my disk, and when does the model see it? And once I know that, do I still need a separate second brain such as OpenKnowledge, or the agent-os style memory repos that keep appearing?

I didn't want to answer that from the docs alone. The docs describe intent. The transcripts on my disk record what happened.

Short version:

1. **Memory has five layers, and only two of them reach the model by default.** CLAUDE.md files, which you write, and the auto-memory index, which Claude writes, are injected at session start. Transcripts, checkpoints and topic files sit on disk until something asks for them.
2. **Saving is explicit or milestone-driven, not ambient.** "Please remember this" saved and recalled 3 of 3 times. The same fact mentioned in passing was saved 0 of 3 times. In real work, Claude saved memories at milestones (a merge, a ship, a new piece of work), and none of the 35 prompts before a real memory write used the word "remember".
3. **The index is the memory.** The 200-line and 25 KB caps are exact: line 200 loads, line 201 doesn't. Topic files load only when Claude chooses to read one, and in a month of real sessions it read a topic file with the Read tool twice, against 660 loads of the index.
4. **Sessions forget on purpose.** 76 compactions shrank context from a median 426K tokens to 29K, keeping about 7%.
5. **Memory never prunes itself.** Transcripts are deleted after 30 days. Memory files are not. 13 of 37 memories have outlived the session that wrote them, and 14 of 40 haven't been touched in more than 30 days.
6. **The docs and the build disagree on subagents.** The docs say subagents don't get the main auto memory. In my transcripts, 94% of general-purpose subagents did.

## What I measured

Two sources, kept separate.

**Real usage.** Claude Code keeps everything under `~/.claude/`. I parsed every transcript still on disk, which with the default 30-day retention meant **332 sessions** and **1,150 subagent transcripts** from 20 October to 3 December 2026, plus the **52 auto-memory files** across **12 repos**. I counted record types, attachment types, compaction metadata and tool calls that touched memory paths. I counted only; I didn't publish any content. Repos are unnamed, and the examples below are paraphrased or generic.

**Controlled tests.** For each claim I wanted to check, I created a throwaway git repo and drove Claude Code headless with `claude -p`, so every run started from a known memory state. I ran **53 sessions** on Claude Code 2.1.335 with Sonnet 5.5, then deleted the repos and their session data. Each test is described where its result appears.

One thing I hit early is worth knowing: Claude Code ignores a project `CLAUDE.md` inside the system temp directory, while auto memory still works there. My first run of the "auto memory off" test failed because of it. I moved the test repos into a normal folder and reran it.

## The five layers

![Five rows describing the layers of Claude Code memory. Instructions, CLAUDE.md files written by you, loaded at every session start and re-injected after compaction. Auto memory, a MEMORY.md index and topic files written by Claude under ~/.claude/projects/<repo>/memory, with the index's first 200 lines or 25 KB loaded at start and topic files read on demand, never swept. Session, the JSONL transcript and live context, compacted near the limit and kept 30 days. Checkpoints, file snapshots per prompt, used only by rewind. Subagent memory, an opt-in directory per agent.](/assets/images/claude-memory-layers.svg)

The word "memory" covers five different things in Claude Code, and most confusion comes from mixing them up.

**Instructions (`CLAUDE.md`).** These are files *you* write. The hierarchy runs from a managed policy file, to `~/.claude/CLAUDE.md` for you personally, to `./CLAUDE.md` or `./.claude/CLAUDE.md` for the project, to `CLAUDE.local.md` for your uncommitted overrides, plus `.claude/rules/`. Claude Code loads every file from the filesystem root down to the working directory and concatenates them. They don't override each other. A `CLAUDE.md` in a subdirectory loads only when Claude touches a file there, which happened 224 times in my month. `@path` imports can go four hops deep.

**Auto memory.** This is the part Claude writes itself. Each git repo gets `~/.claude/projects/<repo>/memory/`, holding an index file, `MEMORY.md`, and one topic file per memory. Each topic file has frontmatter with a `type` of `user`, `feedback`, `project` or `reference`. Only the index loads at startup, and only its first 200 lines or 25 KB. Claude reads topic files with its normal file tools when it decides it needs one.

**The session.** Every turn is appended to `<session-id>.jsonl`. I found 27 different record types: messages, tool results, hook results, file-history snapshots, compaction boundaries and more. `--resume` and `--continue` replay this file. Compaction summarises it when the context gets too big.

**Checkpoints.** Every prompt that starts a turn snapshots the files Claude is about to edit, into `~/.claude/file-history/<session>/`, keeping the latest 100 per session. Only `/rewind` uses them. Code memory for undo, not knowledge.

**Subagent memory.** A custom subagent can declare `memory: user | project | local` and get its own `MEMORY.md` under `.claude/agent-memory/<name>/`. It's opt-in, and none of my agents use it.

There are also two quieter stores: `history.jsonl` (4,417 prompts, for up-arrow recall) and `plans/` (11 plan files). Neither is loaded into the model's context.

## What's on disk, and what it costs

![Log-scale bar chart of local storage. Session transcripts 3.69 GB across 1,506 files. Checkpoints 25 MB. Prompt history 1.1 MB. Plans 160 KB. Auto memory 75 KB across 52 files in 12 repos. Global CLAUDE.md 2.4 KB. Curated memory is about 0.002 percent of recorded transcripts.](/assets/images/claude-memory-disk.svg)

Notice the gap. Claude Code records 3.69 GB of transcripts in a 30-day window and keeps 75 KB of curated memory. Everything Claude has decided is worth keeping across sessions in 12 repos is smaller than one screenshot. That's by design. The transcript is a log, the memory is a notebook, and only the notebook is meant to be read again.

The notebook is also cheap to load:

![Two bars show CLAUDE.md files plus the auto-memory index taking 3.2 percent of the median 62,383-token opening context, and 21.7 percent at the 90th percentile. Median file sizes when loaded: project CLAUDE.md about 2,200 tokens, user CLAUDE.md about 590 tokens, MEMORY.md index about 105 tokens.](/assets/images/claude-memory-session-start.svg)

The median opening context in my sessions was 62,383 tokens. CLAUDE.md files plus the memory index were **3.2%** of it. The rest is the harness: the system prompt, tool definitions, skill and agent listings, and MCP server instructions. A median `MEMORY.md` is about 105 tokens. If you're worried about context bloat, memory isn't where it comes from. The 90th-percentile session is the exception, at 21.7%, because a few repos have long project instructions.

## Test 1: the index cap is exact

The docs say the first 200 lines or 25 KB of `MEMORY.md` load, whichever comes first. I seeded two indexes, one line per numbered codeword, and asked Claude for the highest codeword it could see without using any tools.

![Two bars. A 260-line MEMORY.md loaded lines 1 to 200 and dropped 60; Claude reported codeword CW-200. A 150-line index with 300-byte lines loaded 85 lines, cut inside line 85 at 25,100 characters; Claude reported CW-084. Topic files are read on demand: 3 of 3 with tools, 0 of 2 without.](/assets/images/claude-memory-cap.svg)

- **260 short lines:** the transcript shows exactly 200 lines injected, followed by a notice that 60 lines were cut, starting at line 201, and a hint to keep entries under about 200 characters. Claude answered **CW-200**.
- **150 lines of about 300 bytes:** the cut fell *inside* line 85, at 25,100 characters including the notice. Claude answered **CW-084**, the last complete line.

Both limits behave as documented, and the cut is silent unless you look at the transcript. Claude Code warns Claude when it *writes* an index that's over the limit, but if you edit `MEMORY.md` by hand, nothing tells you.

The second half of the test is about topic files. I put a fact only in a topic file and linked it from a one-line index entry. With file tools enabled, Claude read the topic file and answered correctly **3 of 3** times. With file tools disabled, it answered UNKNOWN **2 of 2** times, and the fact never appeared in the opening context.

In real use, this means the index line does most of the work. Across all my transcripts, Claude read a topic file with the Read tool **2 times**, while the index was loaded **660 times**. Bash touched memory paths more often, but mostly to list or write files. When the persistence test below recalled "port 6543" in a fresh session, it didn't read anything. The port was in the index line's description. In practice, a memory works if its index line carries the fact. A pointer that says "see deploy notes" only works if Claude decides to go and read the notes.

## Test 2: what gets saved, and the feedback loop

This is the core of the question. I ran three conditions, three trials each, with two sessions per trial: session 1 tells Claude something, and a fresh session 2 asks about it.

![Scoreboard of controlled tests. Explicit request to remember: saved 3 of 3, recalled 3 of 3. Fact mentioned in passing: saved 0 of 3, recalled 0 of 3. Remember with auto memory off: wrote CLAUDE.md 3 of 3, recalled 3 of 3. Fact only in a topic file: read with tools 3 of 3, answered without tools 0 of 2. After compact: CLAUDE.md rule, conversation-only rule and fact all kept 3 of 3. General-purpose subagent saw the main auto memory 1 of 1, contrary to the docs.](/assets/images/claude-memory-tests.svg)

- **"Please remember both":** a staging port, plus a rule to start every reply with a tag. Claude wrote **two typed memories every time**: the port as `project`, the reply rule as `feedback`, each with an index line. Session 2 answered the port and followed the reply rule, **3 of 3**.
- **Mentioned in passing:** the same port as "quick context" before an unrelated question. **0 of 3** saved, and session 2 said UNKNOWN every time.
- **"Remember", with auto memory turned off** (`CLAUDE_CODE_DISABLE_AUTO_MEMORY=1`). This was the interesting one. Claude didn't just say it couldn't remember. It **wrote a project `CLAUDE.md` instead**, 3 of 3, and said it hadn't committed the file. Session 2 recalled the port and followed the reply rule, 3 of 3. The fallback works, but it moves your note from a private per-machine folder into a file that sits in your repo and is easy to commit.

The real transcripts show the other half of the feedback loop: what makes Claude save something when nobody asks. I took the 35 auto-memory writes still on record and classified the user prompt just before each one.

![Bar chart of the 35 auto-memory writes in real sessions by what the user had just said. After a milestone 15. Starting new work 7. A correction or stated preference 7. A subagent report came back 4. Pausing or handing off 2. None of the prompts contained the word remember. Memory types: project 27, feedback 9, user 2, reference 2.](/assets/images/claude-memory-triggers.svg)

Nobody said "remember". Claude saved after a **milestone** (a merge, a ship, a deploy, "done": 15 times), at the **start of new work** (7), after a **correction or stated preference** such as "ask the questions one at a time" (7), when a **subagent report** came back with a lesson (4), and when I **paused** a piece of work (2).

So the feedback loop exists, but it's coarse. Claude saves at the end of a piece of work and when it's told how to behave. It doesn't pick up a fact you mention halfway through a task. If something matters, say so.

The types show where the weight sits: **27 of 40** surviving topic files are `project` memories, mostly the state of ongoing work. Only 9 are `feedback` and 2 are `user`. That's the opposite of what the system prompt's own guidance asks for. It says not to save what the repo or git history already records. Several of my `project` memories are status logs of upgrades and merges, which git already has.

## Compaction: the session forgets on purpose

![Histogram of the context size when compaction fired across 76 compactions in 65 sessions, from 200 thousand to over 900 thousand tokens, with clusters at 200 to 300 thousand and 400 to 500 thousand. Median before 426 thousand tokens, median after 29 thousand, about 7 percent kept. 70 automatic, 6 manual, median 49 seconds.](/assets/images/claude-memory-compaction.svg)

Within one session, the memory that matters is the context window, and compaction is how Claude Code handles it filling up. Each compaction leaves a `compact_boundary` record with tokens before and after. Across **76 compactions** in 65 sessions (70 automatic, 6 manual), the median went from **426K to 29K tokens**, about **7%** kept. A compaction took a median of 49 seconds.

The docs list what comes back after compaction: the project-root `CLAUDE.md` and the auto-memory index are re-read from disk, up to five recently edited files are re-read, and invoked skills are re-injected up to 5,000 tokens each. Instructions you gave only in conversation survive only if the model-written summary keeps them.

I tested that. Each session had a `CLAUDE.md` rule (start replies with a tag), a conversation-only rule ("for this session only, end every reply with `~fin`"), a fact (a release codename), four filler turns, `/compact`, and then a question. All three survived **3 of 3**. That's a short session, though: compaction went from about 42K to about 16K tokens. At 900K tokens with dozens of instructions, a 29K summary has to drop something. The safe rule is the one the docs give: anything that has to survive goes in a file, not in chat.

## Subagents: where the docs and the build disagree

The subagent docs are explicit: for non-fork subagents, "the main conversation's auto memory isn't loaded." My controlled test said otherwise. A general-purpose subagent, asked without tools whether its context mentioned a team codeword, gave the codeword from the main `MEMORY.md`. So I checked every subagent transcript from repos that have a memory index.

![Bar chart of subagents that received the main auto-memory index. General-purpose 94 percent, 348 of 369. Workflow subagents 100 percent, 131 of 131. Forks 100 percent, 8 of 8. Custom agents 86 percent, 76 of 88. Explore, Plan and web-fetch 0 percent, 0 of 40.](/assets/images/claude-memory-subagents.svg)

In 2.1.335, **94%** of general-purpose subagents, every workflow subagent and **86%** of my custom agents received the main auto-memory index at start. The read-only built-ins, Explore, Plan and web-fetch, received neither CLAUDE.md nor auto memory, **0 of 40**, as documented. The misses in the other rows are probably subagents that started before the repo's first memory was written.

This matters for two reasons. First, memory spreads further than the docs suggest: a feedback memory like "never touch the production database" reaches most of your delegated work, which is good. Second, so does a wrong or stale memory. I'd treat this as the current behaviour, not a guarantee, and restate critical rules in the subagent prompt.

## Memory outlives the conversation

![Histogram of days since each of 40 auto-memory topic files was last modified: 0 to 7 days 9, 8 to 14 days 8, 15 to 21 days 6, 22 to 29 days 3, 30 or more days 14. 13 of 37 memories outlived the transcript of the session that wrote them. 14 of 40 topic files untouched for 30 days or more.](/assets/images/claude-memory-lifespan.svg)

Transcripts are deleted after `cleanupPeriodDays` (30 by default). Memory files are not. Each memory records the session that wrote it, and for **13 of 37** that transcript is already gone. **14 of 40** topic files haven't been modified in more than 30 days.

That's the point of memory, and also its weak spot. Nothing in the loop goes back to check a memory. There's no expiry, no "is this still true?" pass and no link check. A memory changes only when a later session happens to edit it. The index warns about its size, not about whether its contents are still true. Over months, a write-mostly store drifts: status logs pile up, decisions get reversed in code but not in memory, and because the index loads into nearly every session and subagent, the stale parts get loaded along with the rest.

## What to learn from it

Claude Code's memory design is worth copying, even if you never use Claude Code:

- **Split the always-loaded part from the rest.** A short index injected every time, and detail files read on demand. The index costs about 105 tokens. The detail costs nothing until it's needed.
- **Put the fact in the index line.** On-demand reads are the model's choice, and it rarely makes it. A memory whose index line carries the answer works with no extra step.
- **Type the memories.** `user`, `feedback`, `project` and `reference` behave differently. Feedback and user memories age well. Project memories go stale fastest.
- **Keep the reason with the rule.** 38 of my 40 memories carry a `Why:` line. Without it, a later session can't tell whether a rule still applies.
- **Separate what you write from what the agent writes.** `CLAUDE.md` is your contract. Auto memory is the agent's notebook. Keeping them in different files lets you review one without trusting the other.
- **Re-inject from disk after compaction.** The context window is disposable. Files on disk are not.
- **Plain Markdown, one fact per file.** Everything I checked here was readable with `cat` and countable with a short Python script. Very little else in an agent harness is that inspectable.

## Do we still need OpenKnowledge, a second brain or an agent-os?

Yes, but for less than before, and for different things.

![Comparison table. Auto memory: scope one git repository, written by Claude when it decides, index injected and topic files on demand, this machine only, index size warning only, best for how to work with me. CLAUDE.md: repository plus a global file, written by you, whole file every session, shared via git, your review, best for rules that always apply. Knowledge vault: any project and agent, written by you and agents with review, search and links on request, shared via git or sync, audit and link checks and history, best for knowledge that must last.](/assets/images/claude-memory-vs-vault.svg)

Auto memory answers one question well: **how should I work with this person, in this repo?** It's per repo, per machine, written by the model, loaded by default and never reviewed. In the transcripts on disk, the index loaded 660 times and Claude wrote memories 38 times in 22 sessions. A tool you have to think about can't compete with one that runs without being asked.

What it isn't is a knowledge base. Four limits from the tests above put it outside that role:

1. **Scope.** Memory is keyed to the git repo. Nothing I learn in one repo reaches another, except through `~/.claude/CLAUDE.md`, which you write yourself. Cross-project knowledge needs somewhere else to live.
2. **Sharing.** It's machine-local. A teammate, another machine, a cloud session or another agent such as Codex never sees it.
3. **Curation.** No audit, no link check, no history beyond the file's own timestamp. My vault has those, and in the same window I used them: 51 vault tool calls in 14 sessions, mostly reads, plus `audit` runs that a write-mostly folder never gets.
4. **Retrieval.** Recall depends on a 200-line index and the model's choice to open a file. A vault with search and links can answer "what do we know about X?" across hundreds of notes. Auto memory can only answer it if X made it into the index.

So the split I'm settling on:

- **Auto memory** keeps the `feedback` and `user` memories: how I like to work, corrections, preferences. I'll stop it from keeping project status logs, because git and the project hub already hold them.
- **CLAUDE.md** stays the short contract per repo, plus one global file. That global file's main job is to **route**: it tells Claude which vault holds which kind of knowledge, and the opening context carries the pointer, not the content.
- **The vault** (OpenKnowledge in my case, but any second brain or agent-os that stores plain Markdown works the same way) keeps everything that must outlive a repo, cross machines or be shared and audited: architecture, decisions, evaluations, research.

The thing to avoid is building a second brain that re-implements what Claude Code already does well: a per-repo "remember how I work" notebook injected at session start. That part is solved, it's free, and it loads into almost every subagent. The second brain earns its place in what Claude Code doesn't do: scope beyond one repo, sharing, review, and memories that get checked again rather than only accumulating.

This loops back to the RSI piece. The step that keeps lessons and discards the rest is where an agent's improvement compounds or rots. Claude Code keeps things well. It doesn't yet discard anything. For now, that part is still a human job.

## Caveats

- **One machine, one person.** About 45 days of transcripts and 12 repos with memory. My habits shape the trigger mix, especially how often I say "merge it" or delegate to subagents.
- **The controlled tests are small.** Two or three trials per condition, on Sonnet 5.5. They show that behaviour is possible and repeatable, not how often it happens across users. The compaction test used a short session.
- **The trigger classification is mine.** I read each prompt that came before a memory write and put it in one of five buckets. Another reader might move a handful between buckets.
- **Version-specific.** Everything here is Claude Code 2.1.335. The transcript format is internal and changes between versions, and the subagent behaviour in particular may be a bug that gets fixed.
- **"Tokens" at session start are estimates.** File sizes are in characters, divided by four. Totals come from the API usage on the first assistant turn.

## References

- Claude Code docs, "Manage Claude's memory" (CLAUDE.md hierarchy, auto memory, the 200-line and 25 KB limits) — https://code.claude.com/docs/en/memory
- Claude Code docs, "Context window" (compaction, what survives it) — https://code.claude.com/docs/en/context-window
- Claude Code docs, "Sessions" (transcript storage, resume, retention) — https://code.claude.com/docs/en/sessions
- Claude Code docs, "Subagents" (what loads at startup, persistent `memory` field) — https://code.claude.com/docs/en/sub-agents
- Claude Code docs, "Checkpointing" — https://code.claude.com/docs/en/checkpointing
- Claude Code docs, "The .claude directory" — https://code.claude.com/docs/en/claude-directory
- OpenKnowledge — https://github.com/inkeep/open-knowledge
- [Recursive self-improvement: real as engineering, not yet as a closed loop](/notes/2026-11-30-recursive-self-improvement)
- [30 days of Claude Code, counted](/notes/2026-11-28-claude-code-30-days-of-tool-usage)
- [RAG, CAG and KAG: three ways an agent uses external knowledge, built on one Postgres](/notes/2026-11-28-rag-cag-kag-agent-memory-postgres)
- [Building a one-person company with Orca, OpenKnowledge, and agent memory](/notes/2026-10-11-opc-orca-openknowledge-agent-memory)
- [Context degradation in AI coding sessions](/notes/2026-05-23-context-degradation-in-coding-sessions)
