---
title: "Loop Engineering: Stop Prompting Agents, Start Building Systems That Prompt Them"
date: 2026-06-12
tags: [loop-engineering, agentic-ai, coding-agents, harness-engineering, github-projects, automation, multi-agent]
series: building-ai-systems
summary: "Addy Osmani named it in June 2026: loop engineering is building the system that prompts your agent on a schedule, not typing each prompt yourself. I've been building exactly this with git-conveyor — a multi-agent pipeline that uses GitHub Issues and Projects kanban as the looping backbone. Here's the pattern, the building blocks, and what I learned."
---

There's a shift happening in how people build with coding agents, and it has a name.

Addy Osmani published "Loop Engineering" on June 8, building on Peter Steinberger's observation: *"You shouldn't be prompting coding agents anymore. You should be designing loops that prompt your agents."* Boris Cherny said it even more directly: *"I don't prompt Claude anymore. I have loops running that prompt Claude... My job is to write loops."*

This hit home for me because I've been building exactly this — a multi-agent development pipeline called git-conveyor that uses GitHub Issues and Projects kanban as the looping mechanism. Not as a theoretical exercise. As a working system that runs autonomously against real repos.

Here's what loop engineering is, why it matters, and how the GitHub issue/kanban pattern maps onto it.

---

## The Three-Layer Stack

Most people are still stuck on layer one. Here's the full picture:

| Layer | What you optimize | Unit of work |
|---|---|---|
| Prompt engineering | How you phrase a single instruction | One turn you type by hand |
| Context engineering | What else goes in the window (docs, history, tool defs) | The conditions around one answer |
| Loop engineering | The system that decides what to prompt and when, and whether the result is acceptable | A self-running cycle across many turns |

Prompt engineering never goes away — a sloppy prompt inside a loop just produces sloppy work faster. Context engineering doesn't go away either — the loop still needs to inject the right files and history on each turn. Loop engineering wraps both layers in an autonomous control structure.

Lushbinary puts it simply: *"Loop engineering is building a system that prompts your agent on a schedule and against a goal, instead of typing each prompt yourself."*

---

## The Five Building Blocks

A working loop needs five things, plus one place to remember state:

**1. Automations (the heartbeat).** A recurring trigger that surfaces work without you asking. In Codex: the Automations tab with project, prompt, cadence, and local/background worktree options. In Claude Code: `/loop` schedules a recurring prompt on an interval; `/goal` keeps working across turns until a verifiable condition is true.

**2. Worktrees (parallel isolation).** The moment you run more than one agent, files collide. Git worktrees provide a separate working directory on its own branch sharing the same repo history. Both Codex and Claude Code have first-class support for this.

**3. Skills (project knowledge).** How you stop re-explaining project context every session. A SKILL.md file with instructions, metadata, and optional scripts. The agent reads the skill and knows the project conventions without you repeating them.

**4. Connectors (tool access).** Built on MCP. The loop reads the issue tracker, queries databases, hits staging APIs, drops Slack messages. The difference between an agent that says "here is the fix" and a loop that opens the PR, links the ticket, and pings the channel once CI is green.

**5. Sub-agents (maker-checker split).** The most important structural move. Separate the agent that writes from the one that checks. The model that wrote the code is too generous grading its own homework.

**6. Memory (the spine).** A markdown file, Linear board, or GitHub issue list that lives outside the conversation. The model forgets everything between runs, so state lives on disk, not in the context window.

![Four steps in one turn of a loop, each with its building block and git-conveyor equivalent. 1, find work: automations, the heartbeat, such as Claude Code /loop and /goal or the Codex Automations tab; git-conveyor agents poll every 12 or 15 seconds. 2, work in isolation: worktrees plus skills, one directory and branch per agent and SKILL.md conventions; git-conveyor uses an atomic task claim in SQLite and shared skills for every agent. 3, reach the tools: connectors over MCP to the issue tracker, databases, staging APIs and Slack; git-conveyor uses GitHub issues and PRs. 4, check it: sub-agents in a maker-checker split; the git-conveyor reviewer runs test, lint and security-checks hooks. 5, decide next: done, retry or blocked, then back to step 1. Under all of them sits memory, the spine: a markdown file, Linear board or GitHub issue list outside the conversation.](/assets/images/lpe-building-blocks.svg)

---

## How GitHub Issues + Projects Kanban Becomes the Loop

This is where it gets practical. You don't need a custom state management system to run loops. GitHub Issues and Projects V2 already provide the infrastructure — you just need to wire your agents to it.

Here's the pattern I built with git-conveyor:

```
GitHub Issue Created (Backlog)
        |
   PM Agent (interactive) — decomposes issue into scoped tasks
        |
   [ To Do ]
        |
   Coder Agent (autonomous loop, polls every 12s)
        |
   [ In Progress ]  →  [ Review ]
        |
   Reviewer Agent (autonomous loop, polls every 15s)
        |
     hooks pass? ──no──→  [ To Do ]  (retry with failure context)
        │                          ↳ after 3 failures → [ Blocked ]
       yes
        |
      [ Done ]
        |
   Sync pushes status back to GitHub Projects
```

![The git-conveyor board as a loop. Columns Backlog, To Do, In Progress, Review, Done. The PM agent, run interactively, splits the issue into scoped tasks and moves them from Backlog to To Do. The coder agent polls every 12 seconds, claims a task into In Progress, implements and commits it, and moves it to Review. The reviewer agent polls every 15 seconds and runs test, lint and security-checks; a pass goes to Done. A hook failure sends the task back to To Do: the failure log is saved to .conveyor/logs/, retry_count goes up by 1, and the next coder run gets the last 12 KB of the log. On the 3rd failure (max_retries = 3) the task goes to Blocked and a human steps in. Underneath, a local SQLite kanban in WAL mode with atomic claims feeds a sync daemon that pushes status to the same six columns on a GitHub Projects V2 board.](/assets/images/lpe-conveyor-board.svg)

### Why GitHub Issues work as the state spine

The research defines memory as "a markdown file, Linear board, or GitHub issue list that lives outside the conversation." GitHub Issues are ideal for this:

- **Issues are persistent.** They survive between agent runs. The model forgets everything each session, but the issue is still there with its labels, comments, and status.
- **Projects V2 provides the kanban.** Columns map directly to loop stages — Backlog, To Do, In Progress, Review, Blocked, Done. No custom database needed for the GitHub side.
- **Labels become signals.** You can label issues with priority, agent-assignment, or failure-count. The loop reads labels to decide what to pick up next.
- **Comments become the audit trail.** Every agent action — decomposition, implementation attempt, hook failure, rollback — gets logged as an issue comment. You can read the full history of what the loop tried.
- **PRs link back naturally.** The coder agent opens a PR that references the issue. The reviewer agent's hook results go in the PR checks. The loop has a complete paper trail without building one.

### The retry loop with failure context

The key insight in git-conveyor's loop design: when a task fails, the failure log gets injected into the next attempt's context.

```
Task fails → retry_count increments → failure log saved to .conveyor/logs/
    → task returns to "To Do"
    → next Coder pickup includes failure log (bounded to 12KB)
    → Coder sees what went wrong and tries a different approach
```

After 3 failures, the task moves to "Blocked" and requires human intervention. The loop doesn't spin forever — it knows when to stop and ask for help.

This maps directly onto the loop engineering pattern: the system finds work, hands it out, checks the result, writes down what happened, and decides what to do next. You designed it once. You don't prompt any of those steps by hand.

---

## The Harness vs. Loop Distinction

Harness engineering (Viv Trivedy, April 2026) is the sibling discipline. The equation: `coding agent = AI model + harness`. The harness is everything around the model — system prompts, AGENTS.md, skills, MCP servers, hooks, sandboxes.

Loop engineering sits one floor above:

- The **harness** makes a single agent run well
- The **loop** runs the harness on a timer, spawns helpers, and feeds itself

In git-conveyor terms:
- The `.conveyor/profiles/coder/INSTRUCTIONS.md` is the harness — it tells the coder agent how to behave
- The `agent-runner.js` polling loop, the SQLite kanban state machine, the sync daemon — that's the loop

![Four nested layers mapped to git-conveyor. Prompt, innermost: one instruction, typed by hand or written by the loop; in git-conveyor, the task the PM agent scoped with What, Where and Done-when. Context: files, history and tool definitions in the window; in git-conveyor, the task description plus the previous failure log bounded to 12 KB. Harness: coding agent = AI model + harness, meaning system prompt, AGENTS.md, skills, MCP servers, hooks and sandbox; in git-conveyor, .conveyor/profiles/coder/INSTRUCTIONS.md and shared skills for git, security and project context. Loop, outermost: decides what to prompt, when, and whether the result is acceptable, runs the harness on a timer, spawns helpers and feeds itself; in git-conveyor, the agent-runner.js polling loop, SQLite kanban state machine and sync daemon.](/assets/images/lpe-nested-layers.svg)

The ratchet principle carries over: every agent mistake becomes a permanent signal. Every line in AGENTS.md traces back to a specific thing that went wrong. You only add constraints when you've seen a real failure.

---

## The Risks Nobody Talks About

Loop engineering introduces sharper failure modes than prompt engineering, and no tool solves them automatically:

**Verification debt.** A loop running unattended is also making mistakes unattended. The maker-checker split mitigates this but doesn't eliminate it. "Done" is a claim, not a proof. In git-conveyor, the reviewer agent runs hooks (test, lint, security-checks) — but if the hooks don't cover a specific edge case, the loop ships code that passes checks but doesn't work.

**Comprehension debt.** The faster the loop ships code you didn't write, the bigger the gap between what exists in the repo and what you understand. A smooth loop accelerates this unless you deliberately read what the loop produced.

**Cognitive surrender.** This is the comfortable failure. When the loop runs itself, it's tempting to stop having an opinion and accept whatever it returns. Two people can build the exact same loop and get opposite outcomes — one moves faster on work they understand deeply, the other avoids understanding the work at all. The loop doesn't know the difference. You do.

**Token costs swing wildly.** A scheduled loop with a verifier model after every turn burns tokens fast. Start with a slow cadence and tight goal condition. Watch the cost for a few days. Scale up only once the loop produces work you actually merge.

---

## What This Looks Like in Practice

Here's the concrete setup for git-conveyor:

**The agent roles:**
- **PM** (interactive) — reads GitHub Issues from Backlog, decomposes them into scoped tasks with What/Where/Done-when criteria, pushes to To Do
- **Coder** (autonomous) — polls every 12 seconds, claims tasks from To Do, implements via AI adapter (Claude, Codex, OpenCode, Pi), auto-commits, moves to Review
- **Reviewer** (autonomous) — polls every 15 seconds, runs hooks on completed code, advances to Done or rolls back to To Do

**The infrastructure:**
- SQLite with WAL mode for atomic task claiming (no race conditions between parallel agents)
- Git worktrees for parallel isolation (each agent gets its own working directory)
- Shared skills across all agents (project conventions, git rules, security rules)
- Retry with failure context injection (the agent sees what went wrong)
- Metrics logging in JSONL format (what was tried, what passed, what failed)

**The GitHub side:**
- Issues enter Backlog on the Projects V2 board
- Agent actions get logged as issue comments
- PRs link back to issues
- Status syncs between local kanban and GitHub columns

You design the system once. The agents run it. You review what they produced.

---

## The Bottom Line

Loop engineering is the natural next step after prompt engineering and context engineering. The leverage has moved from "how good is your prompt" to "how good is your system design."

If you're still typing prompts one at a time to a coding agent, you're doing layer 1 work in a layer 3 world. The tools are already there — Claude Code has `/loop` and `/goal`, Codex has the Automations tab, both support worktrees, skills, and sub-agents. GitHub Issues and Projects V2 already provide the state management layer.

The question isn't whether to build loops. It's whether you'll design them deliberately or let them evolve accidentally. One approach gives you a system that runs against a goal. The other gives you a system that runs against nothing.

Build the loop. Set the goal. Let the system prompt the agent. Your job is to design it, verify what it produces, and know when to intervene.

---

### References

1. Addy Osmani — "Agent Harness Engineering" (April 19, 2026): https://addyosmani.com/blog/agent-harness-engineering/
2. Addy Osmani — "Loop Engineering" (June 8, 2026): https://addyo.substack.com/p/loop-engineering
3. Lushbinary — "Loop Engineering: The Guide for AI Agents" (June 9, 2026): https://lushbinary.com/blog/loop-engineering-ai-coding-agents-guide
4. git-conveyor project: https://github.com/inotives/git-conveyor
