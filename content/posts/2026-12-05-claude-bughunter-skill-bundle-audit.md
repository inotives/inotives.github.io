---
title: "Claude-BugHunter, read before you install: 85 security skills, and the author's own eval says they add almost nothing"
date: 2026-12-05
tags: [claude-code, agent-skills, security, bug-bounty, supply-chain, plugins, evals, ai-engineering]
series: ai-engineer-with-claude
summary: "Fifth entry in the AI engineer with Claude series. Claude-BugHunter is the bug-bounty skill bundle everyone is starring: 85 skills, 16 commands, 35,000 stars. I read the whole repo before installing anything. It's 36,000 lines of prompts and 11,000 lines of Python, and the author's own skills-on versus skills-off eval found the skills add no capability on its test set while costing a turn and about $0.08 per run. The engine even ships with skills off. The useful part is the deterministic code around the model: a default-deny scope allowlist, a $0 recon map and an after-the-fact scope audit. What runs on your machine deserves a closer look: agents with permission prompts bypassed, an installer that edits your shell profile, and unpinned downloads."
---

This is the fifth note in the **AI engineer with Claude** series. The last one looked at [how Claude Code remembers](/notes/2026-12-03-how-claude-code-remembers). This one looks at the thing people install to make Claude Code an expert: a skill pack.

The pack is [**Claude-BugHunter**](https://github.com/elementalsouls/Claude-BugHunter) by Sachin Sharma. It promises to turn Claude Code into "a senior bug-hunting researcher or red-team operator" with 85 skills, 16 slash commands and 681 patterns drawn from publicly disclosed HackerOne reports. On 5 December 2026 it had **35,306 stars and 3,491 forks**, seven months after it was created. In bug-bounty and AI circles it's the project everyone is talking about this week.

A security skill pack is an odd thing to install casually. It's prompt text that steers an agent with shell access, plus scripts and installers that run on your machine. So before installing it, I read it: every directory, the engine, the installers, and the evaluation the author ran on it. I didn't install it or point it at anything. This is a code audit, and the numbers on outcomes are the author's own.

Short version:

1. **It's mostly prompt.** About 36,000 lines of Markdown instructions against 11,000 lines of Python. The 85 skills range from 62 to 1,704 lines each.
2. **The author measured the skills and found they add no capability on the test set.** On three Juice Shop challenges, the agent solved 3 of 3 with skills and 3 of 3 without. With skills it took one more turn and $0.076 more per run. The engine now runs its agents **with skills switched off**, and the harder test tier was never run.
3. **The real value is the deterministic code.** A default-deny scope allowlist, a recon-and-map step that costs nothing because no model is involved, read-only defaults, and a scope audit of every proof of concept.
4. **But inside the agent, scope is an instruction.** Hunt agents run as headless `claude -p` with permission prompts bypassed and `python3` allowed. Code checks scope before and after. During the run, the model is asked to behave.
5. **The installer does more than copy skills.** It appends a line to your shell profile unless you pass `--no-shell`, a companion script pulls another repo's latest version unpinned, and 17 skills tell the agent to `go install …@latest`.
6. **Anthropic's own research points the same way.** Its 2 December logic-bugs study found plain agentic code review beat the more elaborate techniques. A capable model with source access and a clear question is most of the win.

## What Claude-BugHunter is

It's a Claude Code plugin, also installable by copying files into `~/.claude/`. The README describes four layers:

- **Think:** a hunting methodology and a red-team mindset skill.
- **Hunt web apps:** 58 `hunt-*` skills, one per vulnerability class (IDOR, SSRF, OAuth, GraphQL and so on), with detection patterns and examples taken from disclosed reports.
- **Hit the perimeter:** attack chains for enterprise platforms such as Microsoft 365, Okta, vCenter and VPN appliances.
- **Ship it:** triage, a "7-Question Gate" for deciding whether a finding is worth reporting, report templates and evidence redaction.

There are 16 slash commands (`/recon`, `/hunt`, `/autopilot`, `/validate`, `/report` and others), an optional HackerOne MCP server, an optional Burp Suite connection, a terminal runner called `cbh`, and a Python "engagement engine". Skills are meant to load automatically when you describe what you're testing. The skills also work in OpenCode, Codex CLI, Hermes Agent and AntiGravity, because they use the shared `SKILL.md` format.

It's active: 90 commits in the two weeks to 4 December, 444 in total, mostly from the author, with a second regular contributor and a bot. The code is MIT and the skill text is CC BY 4.0.

## What's actually in the box

I cloned the repo at commit `841096d` (4 December) and counted.

| Part | Size | What it is |
|---|---:|---|
| `skills/` (85 `SKILL.md` files plus references) | 30,210 lines in `SKILL.md` files alone | Instructions for the model |
| All Markdown in `skills/` and `commands/` | 36,055 lines | Prompt text, examples, checklists |
| Python and shell inside skills | 1,645 lines | Helper scripts (secret scanning, report lookup) |
| `engine/`, `cbh/`, `mcp/` | 9,559 lines of Python | The engine, CLI and HackerOne server, with tests |
| `eval/` | 16 files | A skills-on versus skills-off test harness |

So roughly three lines of prompt for every line of code. That's normal for a skill pack. It means most of what you install is advice to a model, and its value depends on whether the model needed the advice.

The skills are thorough in the way a good internal wiki is. The largest, `osint-methodology`, is 1,704 lines. The 681 disclosed-report patterns are cited, and the repo says 633 of them link to the original report, so you can check where a claim came from. That's better than most skill packs.

## The author's own eval

This is the part of the repo I didn't expect, and the most valuable. The `eval/` folder asks the question every skill pack should answer: **do the skills make the agent better, compared with the same agent without them?**

The harness runs headless Claude Code against OWASP Juice Shop, a deliberately vulnerable practice app that grades itself, so no human scores the result. Each run resets the app. One condition loads the skills; the other passes `--disable-slash-commands`, which turns them off. Everything else is held constant.

The committed baseline, from 25 August 2026 on Claude Opus 4.8, covers three challenges:

| Condition | Solved | Median turns | Median cost |
|---|---:|---:|---:|
| Skills off | 3 / 3 | 2 | $0.178 |
| Skills on | 3 / 3 | 3 | $0.254 |
| Difference | 0 | +1 | +$0.076 |

The author's note on it is admirably blunt: on these challenges "the hunt-* skill context is pure overhead." The README explains why that isn't the end of the story. Juice Shop is famous, so its solutions are in the model's training data, and any capable model already "knows" it. A fair test needs targets the model hasn't memorised. The harness includes a second tier for that, built on PortSwigger Web Security Academy labs, but the baseline says it was blocked on account access and **has not been run**.

The engine then acted on the result. In `engine/agent.py`, the function that starts hunt agents has this default and comment:

```python
def run_agent(task, skills_on=False, model="claude-sonnet-4-6", max_turns=40, timeout=600):
    # skills OFF by default: the eval showed they add ~0 capability but cost ~12-15k tokens/agent.
```

And the engine's README says it plainly: "skills add ~0 capability on benchmarkable tasks — the base model already exploits standard classes, and skills cost ~12–15k tokens/agent to load."

Three lessons are worth separating:

- **Three challenges is not a verdict.** n = 3 on a memorised target tells you the pipeline works and the skills cost tokens. It can't tell you the skills are useless on a messy, unfamiliar target, where the README argues they might help.
- **But the burden of proof sits with the skills.** Thousands of people starred a pack whose only published measurement shows no gain. The marketing is about breadth (85 skills, 681 patterns). The measurement is about capability, and it came back flat.
- **The author deserves credit for publishing it.** Most skill packs ship no eval at all. This one shipped a working ablation harness, a result that undercuts the headline, and a code change that follows the result. That's how it should work.

## Where the real work is: the engine

If the skills aren't the engine of the thing, what is? The `engine/` README calls itself "a decision-support engine, not an autonomous robot", and the code backs that up.

![Diagram of the engine's five stages. Scope allowlist, recon and map, and scope audit are enforced in code. The opt-in hunt stage and the validate stage rely on instructions to a model and a human.](/assets/images/claude-bughunter-where-guarantees-live.svg)

- **Scope is code.** `scope.py` is a default-deny allowlist: a host must match an in-scope rule, and any out-of-scope rule wins over it. It handles wildcards, IP ranges, regex rules and the Unicode tricks that let one hostname be spelled two ways. Every host is checked before an agent is given it.
- **The default run uses no model at all.** Recon, parameter discovery, secret scanning and the "arsenal map", which pairs each endpoint with the skill that applies, are plain Python. A default run costs nothing and stops there, handing the map to a person.
- **Hunting is opt-in, and read-only by default.** You have to pass `--hunt` to start agents, and `--allow-intrusive` to let them change state.
- **A scope audit runs after every proof of concept.** The engine pulls every host out of what the agent did and flags any that aren't in scope.
- **Reporting goes through gates.** A verifier agent and the 7-Question Gate try to kill weak findings before a person approves the report.

This is the right shape for an agent that touches other people's systems: deterministic checks around a model, with the expensive model calls saved for judgment. It's also a fair description of where the 35,000 stars should go. The code that makes the model's work safe and repeatable is more valuable than the advice that tells it what an IDOR is.

## Inside the agent, scope is an instruction

The diagram has one amber box in the middle, and it matters. Here is how the engine starts a hunt agent:

```python
cmd = ["claude", "-p", task,
       "--mcp-config", config, "--strict-mcp-config",
       "--permission-mode", "bypassPermissions",
       "--allowedTools", " ".join(allowed_tools),   # Bash(curl:*), Bash(python3:*), Bash(jq:*), …
       "--max-turns", str(max_turns), "--model", model,
       "--output-format", "json"]
```

`bypassPermissions` means Claude Code won't stop to ask before it runs a command. The allowed tools include `curl` and `python3`, and `python3` can do anything Python can, including send a request to any host. "Only these hosts are in scope" and "read-only" are written into the agent's prompt as rules of engagement.

So the guarantees are:

- **Before the run:** code decides which targets an agent may be given. Strong.
- **During the run:** the model is told the rules. Usually followed, not enforced.
- **After the run:** code flags any out-of-scope host in the agent's proof. Useful, but it reports. It can't un-send a request.

None of this is hidden; the engine README says scope is enforced at recon and hunt, and the audit exists precisely because the agent might stray. But "stays in scope", as the README puts it, is a promise about the model's behaviour, backed by code at the edges. If you run it, the network sandbox is your job. Anthropic's own [Claude Security docs](https://code.claude.com/docs/en/claude-security) give the same advice for their scanner: it adds no isolation of its own.

## What runs on your machine

A skill pack is a supply-chain decision, and the bundle's own `supply-chain-attack-recon` skill makes the point well: it calls "pinning to mutable references" the recurring failure behind incidents like Codecov and tj-actions. Here is what the install paths do.

- **The plugin install (recommended in the README)** loads skills and commands namespaced under `claude-bughunter:` and registers the HackerOne MCP server. It asks for a HackerOne API username and token, both optional. The server code only calls HackerOne's own API and public report pages, and its tools are all reads (programs, scope, your reports, disclosed reports).
- **The copy install (`scripts/install.sh`)** copies skills into `~/.claude/skills/`, backs up anything it would overwrite, and **appends `source ~/.claude/scripts/hunt.sh` to your `~/.zshrc` or `~/.bashrc`** so a `hunt` command exists in every new shell. It prints what it did, and `--no-shell` skips it. It's still a write to a file most people don't expect a skill installer to touch.
- **The community-skills script** clones `shuvonsec/claude-bug-bounty` into `~/security-research/community-skills/` and, on later runs, `git pull`s whatever is newest. Nothing is pinned to a commit. This is what a third-party registry check on [Tessl](https://tessl.io/registry/skills/github/elementalsouls/Claude-BugHunter/bug-bounty/security) flagged: content fetched at install time that then steers the agent. [Gen Agent Trust Hub](https://www.skills.sh/elementalsouls/claude-bughunter/bug-bounty/security/agent-trust-hub) rated the `bug-bounty` skill medium risk for similar reasons.
- **Seventeen skills tell the agent to install tools**, mostly with `go install …@latest` (httpx, trufflehog, gitleaks and others). Each is a reputable project, but `@latest` is the same mutable reference the bundle warns about elsewhere.
- **Memory is local and opt-in.** The engine can keep a ledger of findings and dead ends under `~/.claude/bughunter/memory/`, keyed by host. It's off unless a mode turns it on. A separate metrics store keeps only generic counters and refuses anything shaped like a host or URL.

I found no pipe-to-shell installer, no telemetry, and no network calls in the code beyond the target you give it, HackerOne, GitHub and tool installs. The repo also has a pre-commit hook that blocks commits containing client identifiers, which is a thoughtful touch for a tool built from real engagements.

## How it compares with Anthropic's own tools

Anthropic published two relevant things this week.

**The research.** On 2 December, Anthropic's [Finding logic bugs without general-purpose bug oracles](https://www.anthropic.com/research/finding-logic-bugs) tested approaches on 21 historical logic bugs. The simplest one, agentic code review, did best: Claude Code with the source and the ability to run test inputs rediscovered 11 of 21 with no hints, and 20 of 21 when told which rule was broken. The more elaborate techniques it compared found none in the no-hints setting. The same post describes a now-patched macOS privilege escalation (CVE-2026-43783) and a bug in the Caliptra root-of-trust firmware.

That lines up with the BugHunter eval. In both, a strong model with access to the target and a clear question did most of the work. What moved the needle in Anthropic's study was the question ("this rule should hold, find where it doesn't"), not a library of techniques.

**The product.** The [Claude Security plugin](https://claude.com/changelog/claude-security-plugin-triages-findings), in beta for Claude Code, covers the defensive side of the same ground: it scans your own repo, triages findings from other scanners (SARIF files), runs an attack-surface analysis with `/claude-security:attack-surface-analysis`, and reviews pull requests in GitHub Actions.

They're aimed at different people:

| | Claude-BugHunter | Claude Security plugin |
|---|---|---|
| Who it's for | Bug-bounty hunters and red teams testing systems they're authorised to test | Teams securing their own code |
| Looks at | A live target over HTTP | Source code and pull requests |
| Made by | One researcher, community contributions | Anthropic, in beta |
| Evidence it helps | Author's eval: no gain on 3 memorised challenges | Anthropic's research on agentic review |
| Isolation | Yours to provide | Yours to provide (the docs say so) |

If your job is securing a codebase you own, start with the official plugin and `/code-review`. If you do authorised bug-bounty work, BugHunter's engine and gates are worth studying even if you never load its skills.

## If you want to try it

- **Only point it at systems you're authorised to test.** Bug-bounty scope pages exist for a reason, and the engine's scope file should be a copy of one.
- **Prefer the plugin install,** which doesn't touch your shell profile. If you use `install.sh`, pass `--no-shell`.
- **Skip the community-skills script,** or clone that repo yourself at a commit you've read.
- **Run it in a sandbox:** a VM or container with network rules, not your daily machine, because hunt agents run without permission prompts.
- **Run the eval yourself.** The harness is in `eval/`, and Juice Shop runs locally in Docker. Better still, run it on a target the model hasn't memorised. That's the experiment the repo is missing, and the one that would settle whether the skills earn their 12–15k tokens.

## What I'd take from it for my own skills

This is the AI engineer with Claude series, and most readers will write skills rather than hunt bugs. Three lessons carry over.

1. **Ablate your skills.** Run the same task with and without them and compare. It's cheap, and this repo shows how. A skill that only adds tokens is a cost, however good it reads.
2. **Put guarantees in code, and advice in skills.** Scope, permissions, budgets and gates belong in something deterministic. Skills are for judgment and context. BugHunter's engine is a good template.
3. **Treat a skill pack as a dependency.** Read what it installs, what it downloads, and what it lets the agent run. Pin what it pulls. A skill is instructions to an agent with your shell; that deserves the same review as a package.

## Caveats

- **I didn't run it.** Everything about outcomes here is from the author's committed eval (three challenges, one model, August 2026). My findings are from reading the code at commit `841096d`.
- **The repo moves fast.** With about six commits a day, details such as defaults and counts may have changed by the time you read this.
- **Star counts aren't evidence of quality.** 35,306 stars and 3,491 forks against 123 people watching the repo, and an earlier directory snapshot showed 1,672 stars. GitHub's stargazer timeline wasn't available through the API for this repo, so I can't say how fast that happened.

## References

- Claude-BugHunter: [elementalsouls/Claude-BugHunter](https://github.com/elementalsouls/Claude-BugHunter), its [project site](https://elementalsouls.github.io/Claude-BugHunter), and in the repo `eval/README.md`, `eval/BASELINE.md`, `engine/README.md`, `engine/agent.py`, `engine/scope.py` and `scripts/install.sh`
- Upstream community skills: [shuvonsec/claude-bug-bounty](https://github.com/shuvonsec/claude-bug-bounty)
- Third-party checks: [Tessl registry security check](https://tessl.io/registry/skills/github/elementalsouls/Claude-BugHunter/bug-bounty/security) and [Gen Agent Trust Hub audit](https://www.skills.sh/elementalsouls/claude-bughunter/bug-bounty/security/agent-trust-hub)
- Coverage: [MarkTechPost](https://www.marktechpost.com/2026/11/30/elementalsoul-claude-bughunter-bug-bounty-skills-claude-code/) and [andrew.ooo's review](https://andrew.ooo/posts/claude-bughunter-review-claude-code-bug-bounty-skills/)
- Anthropic: [Finding logic bugs without general-purpose bug oracles](https://www.anthropic.com/research/finding-logic-bugs) (2 December 2026)
- Claude Security: [plugin changelog](https://claude.com/changelog/claude-security-plugin-triages-findings), [Scan your codebase for vulnerabilities](https://code.claude.com/docs/en/claude-security) and the [plugin source](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/claude-security)
- Claude Code: [Skills](https://docs.claude.com/en/docs/claude-code/skills)
- OWASP: [Juice Shop](https://owasp.org/www-project-juice-shop/)
- Earlier in this series: [How Claude Code remembers](/notes/2026-12-03-how-claude-code-remembers), and on this site [Skills over MCP](/notes/2026-11-29-skills-over-mcp)
