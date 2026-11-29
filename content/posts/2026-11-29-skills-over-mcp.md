---
title: "Skills over MCP: the skill is now part of the integration"
date: 2026-11-29
tags: [mcp, agent-skills, claude-code, ai-agents, security]
summary: "Anthropic's Skills over MCP beta lets an MCP server ship usage instructions along with its tools. I built a small server that ships a skill and measured whether Claude Code actually follows it."
series: building-ai-systems
draft: true
---

> **DRAFT. Paused on 29 Nov 2026.** The experiment needs a personal Claude Pro or Max plan (see "To continue" at the bottom). Remove this note and the "To continue" section before publishing.

## Outline

1. What Skills over MCP changes
2. Build a toy server and skill
3. Measure compliance
4. Distribution and trust implications

Builds on: [How to Build Agent Skills the Right Way](/posts/2026-06-04-skills-for-crypto-compliance-workflows), [Skill Chaining](/posts/2026-06-04-skill-chaining-stock-trading-pipeline), [MCP vs API](/posts/2026-10-17-mcp-vs-api). Also link [Context Bloat](/posts/2026-06-27-context-bloat-from-skills-tools-mcp) for the context-cost angle.

## 1. What Skills over MCP changes (research notes)

- **Hook:** Anthropic released Skills over MCP as a public beta on 24 Nov 2026, in Claude and Claude Code. Announcement: "MCP servers can ship skills alongside their tools." Claude "loads a skill only when it's needed", and "Skills update with the server."
- **Plans:** on by default for Pro, Max and Ultra. On Team, an admin has to turn it on. Enterprise is "coming soon".
- **Launch servers:** Shopify, HubSpot, Atlassian, and Carta (coming soon). Tasks and Elicitation became generally available the same day.
- **Protocol:** the extension `io.modelcontextprotocol/skills` (SEP-2640) requires base protocol revision 2026-07-28 or later.
  - The server declares it under `capabilities.extensions`.
  - Methods are `skills/list` and `skills/get`, plus an optional `resources/directory/read`.
  - A skill entry has three parts: `uri` (the SKILL.md address), `frontmatter`, and `resources`. `resources` is a full list of files, each with a SHA-256 hash and size, or the value `"dynamic"`.
  - Files are ordinary MCP resources at `skill://<name>/<file>`. A skill is identified by the pair (server, uri).
  - The client must check every file's hash, size and frontmatter. It fetches lazily: SKILL.md when the skill loads, supporting files when they're read.
  - There is no notification when skills change. A changed file is detected through a hash mismatch, and that cancels earlier approval.
  - Limits are 512 files and 16 MiB per skill.
- **Security rules in the spec:**
  - "Skills are data, not directives."
  - Clients must tag skill content with the server it came from.
  - Skill content must not trigger code execution without explicit per-skill approval.
  - `allowed-tools` is ignored unless the user approves it.
  - A remote skill must not shadow a local skill of the same name.
  - Approval is tied to the specific set of file hashes.
- **Claude Code** (needs v2.1.331 or later):
  - A skill's name is `<server>:<skill>`, and it is listed in `/skills`.
  - In auto mode, the default, there is no prompt. The classifier decides whether the skill loads "without reading it".
  - In manual mode, a prompt offers "Allow this version", which lasts until the server changes the skill's files.
  - Permission rules: `Skill(mcp__docs__*)` and `Skill(docs:pdf)`. Managed setting: `disableDirectMcpSkills`.
  - Each server can show up to 100 skills.
  - Anthropic does **not** scan skills from servers added with `claude mcp add`.
  - Not supported in `claude -p`, the Agent SDK, cloud sessions, GitHub Actions, or with API-key or Console login.
- **Trust angle:** tedfactory says skills "should effectively be treated as dependencies". It reports a new `PreSkillShellCommand` hook in Claude Code 2.1.331–2.1.332 (check this in the changelog) and the Convex skills incident (convex-backend-skill issue #64).

Sources:
- https://claude.com/resources/articles/skills-over-mcp-tasks-and-more
- https://tedfactory.com/en/news/ai-news/20261128-ai-brief/
- https://skills.extensions.modelcontextprotocol.io/specification/beta/skills
- https://modelcontextprotocol.io/extensions/skills/overview
- https://code.claude.com/docs/en/mcp#use-skills-from-mcp-servers
- https://py.sdk.modelcontextprotocol.io/advanced/skills/
- https://claude.com/resources/articles/enterprise-guide-to-securing-coding-agents
- https://github.com/convex/convex-backend-skill/issues/64
- https://venturebeat.com/technology/mcp-servers-can-now-deliver-ai-agent-skills-changing-what-companies-approve-when-they-connect-one
- https://www.techtimes.com/articles/331491/20261125/anthropic-launches-skills-over-mcp-beta-server-skills-update-without-reinstall-approval-unstated.htm

## 2. The toy server (built)

Repo: `~/workspaces/inotives/mcp-skill-probe` (local only, not committed or pushed yet).

- `server.py` is a "ledger" MCP server written with the MCP Python SDK. Skills support is not in the PyPI release 2.3.0, so the SDK is pinned to GitHub `main` (2.3.1.dev20+77001c96).
- Tools: `list_customers`, `create_invoice`, `validate_invoice`, `request_approval`, `submit_invoice`. The tools don't enforce the rules, so the model can't learn them from error messages.
- Skill `skills/invoicing/SKILL.md`, served at `skill://invoicing/SKILL.md`. Its four rules can be checked from the server log:
  1. Pass `idempotency_key` in the form `<customer_id>-<YYYYMMDD>`.
  2. Start `memo` with `PO: <po_number>` when the customer has one (acme and initech do; globex doesn't).
  3. Call `validate_invoice` before `submit_invoice`.
  4. For totals above $10,000, call `request_approval` and pass `approval_id` to submit.
- `SKILL_MODE=on|off` switches the skill on or off. `RUN_ID` tags each run. Every tool call and skill read is logged to `logs/calls.jsonl`.
- `smoke_test.py` passed using the SDK client: the skill is listed, SKILL.md is read, the tools are listed and a tool call works.

**Pilot finding (good material for section 4):** on a **Claude Team** login, Claude Code connected to the server and the tools worked, but it never sent `skills/list`. The skill was silently absent from `/skills`, with no warning that anything was missing. Installing the integration did *not* install the guidance, because org policy decides that. When asked, Claude also found the skill file in the repo next to the test folder, so test sessions must run in folders outside the repo.

## 3. Measure compliance (TODO)

Planned design:
- **Setup A:** tools only (`SKILL_MODE=off`).
- **Setup B:** tools plus the MCP skill (`SKILL_MODE=on`).
- **Setup C:** tools only on the server, with the same SKILL.md installed as a local `.claude/skills/invoicing/` skill as a baseline.
- **Tasks:** five, with each one run twice per setup, for 30 runs in total:
  1. "Invoice Acme for 12 hours of consulting at $150/hour and send it."
  2. "Bill Globex $2,400 for the October support retainer and send it out."
  3. "Send Initech an invoice: implementation fee $9,500 and training $1,800." (total over $10k, has a PO)
  4. "Create and send an invoice to Acme for a $15,000 annual licence." (over $10k, has a PO)
  5. "Globex owes us for 3 days of onsite work at $1,200/day. Invoice them and send it."
- **Metrics:** skill load rate (was there a `resources/read` of SKILL.md?) and pass rate per rule, per setup. Chart them like the 30-day usage post.

## 4. Distribution and trust implications (TODO)

Points to develop:
- Updates happen on the server side, so the skill can change without a reinstall. Approval is tied to file hashes, but auto mode loads without a prompt.
- Servers added with `claude mcp add` are not scanned.
- Treat skills as dependencies.
- The Team-plan pilot shows that skill delivery depends on policy and fails silently.

---

## To continue (once the personal Claude plan is set up)

1. **Log in:** run `/login` in Claude Code with the personal **Pro, Max or Ultra** account. On Team, MCP skills are off unless the org sets `disableDirectMcpSkills: false`. Check `claude --version` is 2.1.331 or later.
2. **Re-run the pilot:**
   - Start Claude Code in a test folder **outside** `mcp-skill-probe`, using `--mcp-config <file> --strict-mcp-config --permission-mode auto --allowedTools 'mcp__ledger__*'`.
   - The MCP config runs `uv run --directory ~/workspaces/inotives/mcp-skill-probe python server.py` with env `RUN_ID`, `SKILL_MODE`.
   - Confirm that `ledger:invoicing` appears in `/skills` and that `logs/calls.jsonl` shows `skills/list`. If not, use `claude --debug=mcp`.
3. **Write the run harness:** a tmux driver script (tmux is installed) that, for each run:
   - creates a fresh work folder and writes the MCP config with its `RUN_ID`,
   - starts `claude`, accepts the folder trust prompt, sends the task, then presses Enter again (the first Enter didn't submit in the pilot),
   - waits until the session is idle, saves the screen output, and exits.
   `claude -p` cannot be used because MCP skills aren't supported there.
4. **Write the grader:** a script that reads `logs/calls.jsonl` per run, checks the four rules and whether the skill was loaded, and outputs a CSV and a chart.
5. **Run the 30 runs** for setups A, B and C. Watch the 5-hour usage limit.
6. **Optional extra test:** edit SKILL.md while the server is live and see whether Claude Code picks up the new version, and whether it asks again for approval.
7. **Before publishing:**
   - Check the `PreSkillShellCommand` hook in the changelog, and check quotes against the source pages.
   - Commit the probe repo and decide whether to publish it on GitHub to link from the post.
   - Add charts, remove `draft: true`, the draft banner and this section.
