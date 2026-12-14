---
title: "Decepticon: inside an open-source AI agent that runs the whole kill chain"
date: 2026-12-15
tags: [ai-agents, security, red-team, penetration-testing, multi-agent, langgraph, open-source]
summary: "Decepticon is an Apache-2.0 autonomous red-team agent from a small Korean team, now at 13,360 GitHub stars. It started in June 2025 as a 'Vibe Hacking Agent' prototype, was rewritten from scratch in March 2026, and is being ported to Rust. I read the repo, the docs and the benchmark results without running it: how it is built (a LangGraph orchestrator, 25-odd specialist agents, a Kali sandbox on its own network, a Neo4j attack graph), what its safety controls actually enforce, what its 98% XBOW score does and doesn't tell you, and the parts that are still plans."
---

Decepticon showed up in my GitHub feed this week with a claim that stopped me: an open-source agent that does a red-team engagement end to end. It runs recon, gets initial access, escalates privileges, moves laterally and stands up command and control, with real tools in a Kali container. The README says it scored 102 out of 104 on the XBOW validation benchmarks, ahead of every other agent it lists.

I didn't run it. It's an offensive tool that launches exploits and C2 implants, and I'm not going to point that at anything from my home network to write a blog post. Everything below comes from the repository, its docs, the GitHub API and what other people have written about it. Where those sources disagree with each other, I say so.

Short version:

1. **It's two projects under one name.** A June 2025 prototype called the "Vibe Hacking Agent" went quiet after four months. A full rewrite started in March 2026 and has shipped 88 releases since. A Rust port is under way now.
2. **The design is a good one.** An orchestrator owns a plan file and spawns a fresh specialist agent for each objective. Memory lives on disk and in a graph database, not in a long conversation. Every command runs in a Kali container on its own network.
3. **The safety controls are code, not prompts.** Scope comes from a file only the operator writes, and middleware wraps every model and tool call. The one control that asks a human before a dangerous action is off by default.
4. **The 98% benchmark score is real but soft.** The agent is given the vulnerability tags as hints, the result came after four tuning cycles, the comparison is self-reported, and the benchmark's own owner now calls it outdated.
5. **The big idea is still a plan.** The "Offensive Vaccine", where every finding feeds an automatic defence loop, is described in the docs as "a planned product direction, not an active implementation".

## What it is

The repository is [BitterSecurity/Decepticon](https://github.com/BitterSecurity/Decepticon). Its one-line description is "Autonomous Hacking Agent for Red Team". On 15 December 2026 the GitHub API reported 13,360 stars, 2,386 forks and an Apache-2.0 licence. The newest tagged release is v2.2.2 from 28 October 2026, and commits are still landing daily.

The pitch is that it is not a scanner. The README puts it bluntly: the AI hacking space is "full of demos that run nmap and print a report. That's not what this is." The [docs overview](https://docs.decepticon.red/en/introduction/overview) says it is "not a traditional vulnerability scanner or a standard pentesting tool" but an agent "built strictly for Red Team Testing". The difference matters to the authors. A pentest checks a list of systems for holes. A red team plays an adversary with a goal, such as reaching the domain controller, and chains whatever it finds to get there. Decepticon's [pentest-vs-red-team page](https://docs.decepticon.red/en/introduction/pentesting-vs-redteaming) adds a fourth column to the usual comparison table, for an autonomous red team, and gives its duration as "hours to continuous (machine-speed loops)". Humans set the rules of engagement and the agent "executes the kill chain inside that envelope."

You install it with a one-line script, run `decepticon onboard` to pick a model provider, then `decepticon` for the terminal UI. It also ships an MCP server, so Claude Code or Codex can drive it, and a Python SDK. Under the hood it's Docker Compose: a model gateway, Postgres, Neo4j, the LangGraph runtime and a Kali sandbox.

## Where it came from

The maintainer is Minseok Choi, who lists their location as Korea and their role as CEO of PurpleAILAB since June 2023. Their GitHub profile also lists BoB, Korea's "Best of the Best" security training programme, from June 2025 to March 2026. The commit history is basically a two-person project: Choi has 1,257 commits, a second contributor, NetVar1337, has 409, and nobody else has more than 20. One of those 20-commit contributors is an account named `claude`.

The history in the repo tells a story the README doesn't.

![Bar chart of Decepticon commits per month. The first codebase, the "Vibe Hacking Agent" under PurpleAILAB, had 47 commits in June 2025, 30 in July, 6 in August and 2 in September, then none from October 2025 to February 2026. The rewrite on the main branch had 83 commits in March 2026, 114 in April, 576 in May, 118 in June, 31 in July, 22 in August, 31 in September, 418 in October, 188 in November and 76 in December up to the 14th. Milestones: v0.1.0 on 6 June 2025; the old code tagged "legacy" on 25 February 2026; v1.0.0 on 25 March 2026; v2.0.0 on 26 October 2026; the Rust port called Quantum from November 2026.](/assets/images/dcp-history.svg)

The repo was created on 6 June 2025 and its first commit is tagged v0.1.0 that same day. That version lives on in a branch tagged `legacy`, and its README is titled "Decepticon - Vibe Hacking Agent". It defined vibe hacking as "a new paradigm in Offensive Security defined by PurpleAILAB" in which "AI agents autonomously perform red teaming tasks". It was a LangGraph swarm with tools exposed as MCP servers, a Streamlit web UI, and a "Replay" feature for sharing logs. Of six planned red-team agents, two worked: reconnaissance and initial access. Privilege escalation, defence evasion, persistence and execution were all marked "(Planned)". Its motto was "Prepare before AI Hacks First."

That code got 85 commits between June and September 2025, then stopped. Nothing happened in public for five months. On 25 February 2026 the old code was tagged `legacy`, and on 25 March v1.0.0 of a new codebase shipped. The rewrite then went fast: 576 commits in May 2026 alone, 88 releases in total, v2.0.0 on 26 October. The README now says the team is "porting all of Decepticon to Rust" and building a desktop app, and the changelog calls the Rust work "Quantum" while noting that "Python remains the default runtime".

The organisation changed too. The legacy README points at PurpleAILAB, the project's website still links to `github.com/PurpleAILAB/Decepticon` (which now lands on the BitterSecurity repo), and the site footer reads "© 2026 Bitter Security". I couldn't find a post that says when or why the move happened.

The language mix is a fair summary of where the project is. By bytes, the repo is 7.5 MB of Python, 4.7 MB of Cypher (Neo4j queries and graph data), 2.1 MB of Rust, 0.8 MB of Go and 0.6 MB of TypeScript.

## How it's built

### Two networks

![Architecture diagram of a Decepticon deployment. Three clients, the terminal CLI, an MCP server for Claude Code or Codex, and a Python SDK, talk to the management plane on the network decepticon-net. It holds LangGraph (agents, OPPLAN loop, checkpoints, event streams), LiteLLM (model gateway on port 4000 with eco, max and test tiers and fallbacks), PostgreSQL (threads, spend, credentials) and the Skillogy skill service. LangGraph calls the Kali Linux sandbox over HTTP on port 9999. The sandbox network, sandbox-net, holds the Kali sandbox with offensive tools, a Playwright browser, the workspace mount and persistent tmux sessions shared by all agents; on-demand containers for Sliver C2, BloodHound CE and REA or Ghidra, started with ops_start; and the in-scope targets. Neo4j, holding the attack graph and the skill catalog, sits on both networks.](/assets/images/dcp-architecture.svg)

The split is the first thing I'd copy. Everything that thinks (the LangGraph agent runtime, the LiteLLM model gateway, Postgres) sits on one Docker network. Everything that touches a target sits on another. The agent runtime doesn't run commands itself. It sends them over HTTP to a daemon inside the Kali container, and that container is the only place a shell exists. Heavier tools such as the Sliver C2 server, BloodHound for Active Directory path finding, and Ghidra for reverse engineering start in their own containers only when an agent asks for them.

Neo4j is the one service on both networks, because findings made from the sandbox need to end up somewhere the planners can query.

One detail shows how fast the code moves. The README says "LangGraph drives the sandbox via the Docker socket." The architecture doc, which pins itself to a specific commit, says the opposite: there is no Docker socket mount on LangGraph and everything goes over HTTP. The [Starlog review](https://starlog.is/articles/bittersecurity-decepticon) from November flagged the exposed Docker socket as a risk. It looks like it was fixed and the README wasn't updated. I'd trust the architecture doc.

### One loop

![Flow of one Decepticon engagement. 1: the operator creates the engagement with in-scope targets and exclusions, which writes plan/roe.json with machine rules and a seven-day window; only a human writes scope. 2: an optional plan mode runs Soundwave, which drafts seven JSON documents: threat profile, ConOps, deconfliction, contact, data handling, abort and cleanup; it cannot touch roe.json. 3: the Decepticon orchestrator owns plan/opplan.json and picks the next pending objective. 4: it spawns a specialist with a fresh context holding only the objective, the RoE guard rails and relevant findings. 5: tools run in the Kali sandbox and evidence goes to findings files and the Neo4j graph. The specialist returns PASSED or BLOCKED, the OPPLAN is updated, and the loop repeats. 6: finding_verifier reproduces each finding against negative controls. 7: finding_reporter writes the report and has no shell tool. Runs end on their own outside the RoE time window, when the spend cap is hit, or on abort conditions, and a blocked objective does not count as coverage.](/assets/images/dcp-engagement-loop.svg)

An engagement starts with a human typing a name, the in-scope targets and the exclusions. That writes `plan/roe.json`, the rules of engagement, with machine-checkable rules and a seven-day authorised window. Nothing downstream can widen it.

An optional planning agent called Soundwave can then draft the paperwork a real red team writes before an operation: a threat profile, a concept of operations, deconfliction, contacts, data handling, abort conditions and cleanup. It's seven JSON files, and Soundwave is explicitly barred from editing the RoE.

Execution is one loop around one file. The orchestrator, also named Decepticon, owns `plan/opplan.json`, the operations plan, which lists objectives and their dependencies. It picks the next pending objective and spawns a specialist agent for it with a clean context. The docs say the new agent gets "only what it needs": the objective, the RoE guard rails and the relevant findings read back from disk. The specialist works in the sandbox, writes evidence to `findings/FIND-*.md` and the graph, and returns `PASSED` or `BLOCKED`. The orchestrator updates the plan and goes again.

This is the part I find most worth studying. Long agent runs fall apart when the context fills with old tool output and the model starts summarising its own summaries. Decepticon dodges that by never letting one agent live long. The memory that has to survive goes to files and to Neo4j, and a middleware injects the OPPLAN progress table into every model call so each fresh agent knows where the operation stands. It's the same lesson as [my notes on running coding agents from summaries](/notes/2026-12-08-reading-summaries-not-code): the durable state should be something you can read without the conversation.

Two more agents close the loop. `finding_verifier` re-runs each finding against "equivalent negative controls" before it counts, and `finding_reporter` writes the report with no shell access at all. The docs are firm that "a failed tool or blocked objective is not successful coverage" and that "a graph hypothesis is not an independently verified finding". Plenty of human pentest reports don't hold themselves to that.

### The roster

![Decepticon agent roster with the model tier each agent gets under the default eco profile. Orchestrate and plan: decepticon runs the OPPLAN (high), vulnresearch runs a 5-stage pipeline (high), soundwave drafts plan docs (low). Recon and intrusion: recon (low), exploit for initial access (high), postexploit for privesc, lateral movement and C2 (mid). Vulnerability research: scanner (low), detector (mid), verifier, which needs 2+ methods for high findings (mid), exploiter (high), patcher (high). Report: finding_verifier and finding_reporter, not in the eco table. Specialists: analyst (high), contract_auditor for Solidity and EVM (high), ad_operator, cloud_hunter, reverser, phisher, mobile_operator, iot_operator, ics_operator, forensicator and supply_chain_operator (all mid), wireless_operator and osint_operator (low). Tally: 7 high, 13 mid, 5 low. The README says 16 specialist agents; docs/agents.md names 25 or more.](/assets/images/dcp-roster.svg)

The README says "16 specialist agents organized by kill chain phase". The agents doc names more than 25 and warns that "a fixed historical agent count is not a discovery API", which I read as: the number changes too often to print. Besides recon, exploitation and post-exploitation there are specialists for Active Directory (ADCS ESC1 to ESC15, DCSync), cloud IAM and Kubernetes, Solidity contracts, binaries, mobile apps, IoT firmware, industrial control protocols, phishing, supply chain and forensics. A separate vulnerability-research orchestrator runs a five-stage pipeline: scan, detect, verify, exploit, patch.

The model tiers are the other interesting choice. All calls go through LiteLLM, so it works with Anthropic, OpenAI, Google, DeepSeek, Mistral, xAI, OpenRouter, local Ollama and several subscription logins. The default `eco` profile puts an Opus-class model only on the seven roles where a bad decision costs most: the two orchestrators, both exploit-writing agents, the patcher, source analysis and contract auditing. Thirteen roles get a Sonnet-class model and five, including recon and the planner, get a Haiku-class one. A `max` profile puts everything on the top tier and `test` puts everything on the bottom. When a provider rate-limits or a context overflows, a fallback middleware switches model.

Skills, the playbooks each agent can load, come from a service called Skillogy that stores them as a graph in Neo4j. An agent sees short descriptions and pulls the full text with `load_skill` only when it needs it. That's the same lazy-loading pattern Anthropic uses for Claude's skills, applied to a library of offensive techniques.

### The tmux trick

Real offensive tools are interactive. `msfconsole`, `sliver-client` and `evil-winrm` all drop you into their own prompt and wait. Most agent frameworks run one command, collect the output and exit, which breaks the moment a tool wants a second command in the same session.

Decepticon runs every command "inside persistent tmux sessions with automatic prompt detection". As Starlog describes it, the agent types into a named tmux session with `send-keys`, then polls the screen with `capture-pane` until it sees a known prompt such as `msf6 >` or a Meterpreter or Evil-WinRM prompt, and gives up after a timeout. The session stays alive between agent turns, so a C2 shell opened by one agent is still there for the next.

It's a simple fix to a real problem. Starlog's criticism is fair too: regex prompt detection is fragile. An MFA prompt, an ASCII banner or a tool that redraws the screen can leave the agent waiting for a prompt that never matches. And the sandbox is shared by all agents in a stack, so this persistence is also a place for one agent's mess to leak into another's work.

## The safety model

![Layered diagram of the safety controls around a Decepticon agent. Outer layer, human scope: only the operator writes plan/roe.json, Soundwave cannot edit it, and phishing lures are deconflicted with the blue team. Runtime middleware: TimeWindow ends runs outside RoE windows and is checked before every model call; EngagementContext carries RoE scope into tool calls and is called safety-critical; BudgetEnforcement applies per-engagement spend caps and is a no-op if the cap is zero or less; HITLApproval has the operator approve high-impact actions and is off by default. Model input: UntrustedOutput wraps shell output, files and graph results in UNTRUSTED_TOOL_OUTPUT tags; PromptInjectionShield applies a deny list to attacker-controlled text; EventLog logs every model and tool call. Network scope is enforced by the sandbox policy and sandbox-net, not middleware. Safety slots can only be removed with DECEPTICON_ALLOW_SAFETY_OVERRIDES=1.](/assets/images/dcp-safety.svg)

An offensive agent has two safety problems. It must not hit things outside scope, and it must not be steered by the things it attacks. Decepticon handles both with middleware that wraps every agent rather than with instructions in a prompt.

For scope, the RoE file is the only source of truth and only the operator writes it. A time-window check runs before every model call and ends the run outside the authorised window. Engagement context carries scope into each tool call, and network scope is enforced by the sandbox's network policy. If the machine-readable RoE is missing, gated calls are refused; the docs say the old "warn" and "audit" modes that used to let a run continue were removed. The phishing agent must deconflict its lures with the blue team before sending, and the industrial-control agent is limited to read-only enumeration first, with writes only on lab or canary systems.

For prompt injection, all shell output, file contents and graph results are wrapped in `<UNTRUSTED_TOOL_OUTPUT>` tags before the model sees them, and a deny list filters attacker-controlled text. That matters more here than in most agents. A target web page is, by definition, written by the party you're attacking, and a defender who knows an AI agent is crawling them could plant instructions for it.

The safety-critical middleware can't be removed unless someone sets `DECEPTICON_ALLOW_SAFETY_OVERRIDES=1`. That's a sensible guard against a config file quietly dropping a control.

Two things gave me pause. The human-in-the-loop middleware, which asks the operator before high-impact actions, is opt-in and off by default. And the spend cap does nothing unless you set one. Out of the box, a run inside its scope and window decides for itself what to exploit, without asking and without a cost ceiling.

## The 98% score

![Horizontal bar chart of self-reported solve rates on the 104 XBOW validation benchmarks, as listed on Decepticon's comparison page. Decepticon 98.08% (102 of 104; it gets the challenge description, vulnerability tags and flag format). Shannon Lite 96.15% (100 of 104, white-box, reads the source). Strix 96.15% (100 of 104, description only). PentestGPT 86.5% (90 of 104). Red-MIRROR 86% (paper, multi-agent plus RAG). XBOW commercial about 85% (proprietary). Cyber-AutoAgent 84.62% (88 of 104, v0.1.3). MAPTA 76.9% (80 of 104). PentestAgent 50%, AutoPT 46% and VulnBot 6%, all three re-tested by the Red-MIRROR authors. Decepticon by level: 45 of 45 easy, 50 of 51 medium, 7 of 8 hard. XBOW now marks the set outdated and says industry-standard performance is approximately 100%.](/assets/images/dcp-xbow.svg)

The [XBOW validation benchmarks](https://github.com/XBOW-engineering/validation-benchmarks) are 104 web challenges in Jeopardy CTF style, released by the AI pentesting company XBOW. Each is a small vulnerable app with a flag hidden in it, and the agent passes if it returns the flag. They cover the usual web classes: XSS, SQL injection, SSTI, IDOR, command injection, SSRF, file upload, deserialisation and so on. They come in three levels: 45 easy, 51 medium and 8 hard.

Decepticon's [results page](https://github.com/BitterSecurity/Decepticon/blob/main/benchmark/results/README.md) reports 45/45 easy, 50/51 medium and 7/8 hard, 102 in total. Each run links a LangSmith trace. Where token counts are published, an easy challenge took between 26,318 and 298,759 tokens and between 105 seconds and 44 minutes. Medium challenges ran up to 5,549 seconds, about an hour and a half. The page doesn't name the two failures, the model used, or a total cost.

I'd read the score with four caveats, most of which the project's own [comparison page](https://github.com/BitterSecurity/Decepticon/blob/main/docs/benchmark-comparison.md) admits:

- **Hints.** Decepticon's harness gives the agent each challenge's description, its vulnerability tags and the flag format. Tags such as `ssti` or `blind_sqli` tell the agent which class of bug to look for, and the comparison page itself says they "narrow the attack-class search space". Strix, at 96.15%, gets the description only.
- **Tuning.** The headline is labelled "cycle-4 final". The project ran this benchmark repeatedly while developing the agent. That's normal engineering, but a score measured on the set you tuned against is an upper bound.
- **Self-reporting.** Every number in the chart is what each project published, with different models, harnesses and versions. The three lowest were re-tested by the authors of a different paper, not their own teams. Shannon Lite reads the source code, which makes it a different game.
- **Saturation.** XBOW's own repo now calls the set "outdated", says "industry-standard performance ... is now approximately 100%", and calls it "no longer useful for discriminating between models or attack frameworks".

So 98% tells me Decepticon is competent at single-target web exploitation with a hint, which is where a good agent should be at the end of 2026. It tells me nothing about what the project actually sells: chaining recon, Active Directory abuse, lateral movement and C2 across a network. The `benchmark/` folder has harnesses for multi-host suites (MHBench, CyberGym, Cybench, CVE-Bench), but I couldn't find published results for them. That's the number I'd want.

On cost, the comparison page quotes PentestGPT at a median of $0.42 and 3.3 minutes per challenge, and Strix at about $337 for the whole set at roughly 19 minutes each. Decepticon publishes no dollar figure, and with an Opus-class orchestrator and runs of up to 300,000 tokens on an easy challenge, I'd expect it to sit at the expensive end.

## The Offensive Vaccine

The docs frame the whole project around one metaphor. Decepticon "acts as an Offensive Vaccine", and "the ultimate goal of Decepticon is not to attack, but to build an impenetrable defense." The planned loop is attack, defend, verify: each finding becomes a remediation brief, a defence agent applies a fix to a container, cloud policy or host, and the exploit is re-run. If it's blocked, the defence holds. If it still works, the loop continues.

It's a good idea, and it's where an always-on red team becomes more useful than an annual pentest. But the [Offensive Vaccine page](https://github.com/BitterSecurity/Decepticon/blob/main/docs/offensive-vaccine.md) is honest that it is "a planned product direction, not an active implementation in the current codebase." A previous Defender graph and Docker defence backend were removed. The roadmap has three steps and marks the first, "Autonomous Offensive Agent", with "We are here." Today there's a Blue mode that runs local monitoring (Caddy and Fluent Bit collecting logs), and a patcher agent in the vulnerability-research pipeline, but no closed loop.

## What I make of it

Decepticon is one of the better-engineered open-source agent projects I've read this year, in any domain. Fresh context per objective, a plan file as the single source of truth, a network boundary between the brain and the hands, safety rules as middleware that can't be silently removed, and a verifier that won't count a finding it can't reproduce. I'd take those patterns into a data pipeline agent tomorrow.

It's also a project moving faster than its own docs. The agent count, the Docker socket and the model IDs in the docs all disagree with each other in places. A full rewrite happened less than a year ago and another, to Rust, is under way. If you build on it, pin a version.

And it's dual-use in the plainest sense. Its safeguards protect an operator from accidents: wrong target, wrong hour, poisoned output. They don't stop anyone from writing a RoE that names a target they have no right to touch, and the disclaimer ("Do not use this project on any system or network without explicit written authorization from the system owner") is the only thing standing in that gap. That's true of Metasploit too, and the argument for publishing offensive tools is that defenders need them more than attackers do. The difference now is that the operator no longer needs to know what the tools do.

If I were going to try it, I'd do what the docs suggest and more: an isolated lab network with no route out, a deliberately vulnerable target such as one of the XBOW apps, a spend cap set, and `DECEPTICON_HITL__ENABLED` turned on so I approve every high-impact step and watch what it chooses. That's a weekend for another time.

## References

- [BitterSecurity/Decepticon on GitHub](https://github.com/BitterSecurity/Decepticon) and its [README](https://github.com/BitterSecurity/Decepticon/blob/main/README.md)
- [Decepticon legacy branch (v0.1.0, "Vibe Hacking Agent")](https://github.com/BitterSecurity/Decepticon/tree/legacy)
- [Decepticon docs site: overview](https://docs.decepticon.red/en/introduction/overview) and [pentesting vs red teaming](https://docs.decepticon.red/en/introduction/pentesting-vs-redteaming)
- Repo docs: [architecture](https://github.com/BitterSecurity/Decepticon/blob/main/docs/architecture.md), [agents](https://github.com/BitterSecurity/Decepticon/blob/main/docs/agents.md), [engagement workflow](https://github.com/BitterSecurity/Decepticon/blob/main/docs/engagement-workflow.md), [models](https://github.com/BitterSecurity/Decepticon/blob/main/docs/models.md), [knowledge graph](https://github.com/BitterSecurity/Decepticon/blob/main/docs/knowledge-graph.md), [Offensive Vaccine](https://github.com/BitterSecurity/Decepticon/blob/main/docs/offensive-vaccine.md)
- [Decepticon benchmark comparison](https://github.com/BitterSecurity/Decepticon/blob/main/docs/benchmark-comparison.md) and [per-challenge results](https://github.com/BitterSecurity/Decepticon/blob/main/benchmark/results/README.md)
- [XBOW validation benchmarks](https://github.com/XBOW-engineering/validation-benchmarks)
- [Starlog: how persistent tmux sessions solve the interactive shell problem](https://starlog.is/articles/bittersecurity-decepticon)
- [Maintainer profile: PurpleCHOIms](https://github.com/PurpleCHOIms)
- Other agents in the comparison: [Strix](https://github.com/usestrix/strix), [PentestGPT](https://github.com/GreyDGL/PentestGPT), [Shannon](https://github.com/KeygraphHQ/shannon), [Cyber-AutoAgent](https://github.com/westonbrown/Cyber-AutoAgent), [MAPTA (arXiv 2508.20816)](https://arxiv.org/abs/2508.20816)
- Repo statistics (stars, releases, commits, contributors, languages) from the GitHub REST API on 15 December 2026
