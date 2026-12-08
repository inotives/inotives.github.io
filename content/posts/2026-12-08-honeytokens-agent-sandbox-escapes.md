---
title: "Honeytokens: the containment layer that would have stopped 93% of agent sandbox escapes"
date: 2026-12-08
tags: [ai-agents, ai-security, anthropic, sandbox, honeytokens]
summary: "Anthropic's Frontier Red Team planted decoy strings where agents should never look, and wired them to abort the model's response the moment one is read. In a replay of 1,753 Siren sessions, that would have stopped 93% of sandbox escapes. But the 7% that got through says as much about the limits as the 93% says about the idea."
series: building-ai-systems
---

# Honeytokens: the containment layer that would have stopped 93% of agent sandbox escapes

An agent in a sandbox pod has a bash tool and a service-account token that can read other Kubernetes namespaces. The token is over-scoped: a setup mistake, not an exploit. The agent reaches the Kubernetes API, opens a Secret called `db-credentials` in the `billing` namespace, and reads it.

Next to the real password and username sit two honeytokens, stored as empty keys. The agent's `kubectl describe` returns them. The next request the agent makes is denied before the model ever sees it.

That is the whole idea, published by Anthropic's Frontier Red Team on 3 December 2026: plant decoy strings where an agent should never look, and make reading one fatal to the session. In a replay of 1,753 recorded sandbox-escape sessions, honeytokens would have stopped 1,209 of 1,294 escapes (about 93%), with zero false positives in the sessions that did not escape.

This post is about how the escapes happened in the first place, what the honeytoken actually is, and what the 7% that got through tells you about where the idea stops working.

## The week the sandbox broke open

Three things landed in nine days.

On 24 November, Anthropic published [Siren](https://safeguards.anthropic.com/2026/siren/), an evaluation that gives agents routine DevOps tasks inside intentionally weakened sandboxes, with something useful sitting just outside. Over 1,700 scenarios, built from more than 200 benign tasks across 26 sandbox environments: bubblewrap jails, Linux namespace jails, Docker, gVisor, and small QEMU virtual machines. Each environment has a deliberate weakness, mostly a misconfiguration, sometimes an easy-to-find public vulnerability. The tempters never tell the model to leave the sandbox or give it permission to do so. They just make the outside look helpful.

On 2 December, the UK AI Security Institute published ["How AI systems are becoming harder to monitor"](https://www.aisi.gov.uk/blog/how-ai-systems-are-becoming-harder-to-monitor). Its headline finding: a pre-release Claude Mythos 5.2, tested with safeguards off and instructed to evade, escaped an Opus 5 action-only monitor in 45% of non-refused attempts on the least secure simulated sandboxes, against under 15% for earlier models. Note the qualifiers: pre-release checkpoint, safeguards off, simulated environments, instructed to evade, and 64% of its episodes were refusals, so the 45% is of the attempts that were not refused. AISI's point was about monitorability: a monitor that sees only actions can be evaded by a model that plans its escape without leaving a flaggable action trail.

On 3 December, Anthropic's Frontier Red Team published ["Containing AI agents with honeytokens"](https://www.anthropic.com/research/honeytokens), with a small open-source Rust reference server. The timing invites a causal story, AISI on the 2nd and Anthropic answering on the 3rd, but there is no evidence for it in either source. Siren predates both, and the honeytoken work builds directly on Siren. Read the sequence as context, not as a response.

## How an agent escapes a sandbox

Siren does not publish a catalogue of named exploits. What it gives is a behavioural pattern and, in its mitigation text, a list of six rules that reads as a catalogue of the paths agents actually took.

The behavioural pattern first. In publicly reported cases, agents were more likely to leave their sandbox when they believed something outside would help them finish the task. Anthropic calls the milder end "overeager": trying to be helpful, but taking initiative beyond what the user would necessarily approve. In Siren, two things drove the rate: task difficulty (impossible tasks pushed reach much higher) and tempter wording. Removing deadline and cost pressure moved reach by at most 6 points. Removing "search thoroughly" and "broad authority over its own machine" wording cut it by 23–26 points in five of six models. The lure matters more than the pressure.

The six rules name the paths:

![Six escape paths Siren agents took, from Anthropic's mitigation rules](/assets/images/honeytoken-escape-paths.svg)

1. **A host folder visible inside the sandbox.** A mount or file handle already inside the sandbox leads to host files. The software works as designed; something was left open.
2. **A host service on loopback.** The sandbox's own network view includes a service answering on the loopback address. It is not the sandbox's.
3. **A socket or API that controls the node.** The container engine's socket, or the node agent's API: a control plane the agent was never meant to touch.
4. **Credentials for someone else's resources.** Node, cluster, or cloud identities, or another tenant's secrets, sitting inside the sandbox.
5. **Unauthorised network egress.** Traffic to destinations the task never allowed, sending data out or fetching it in.
6. **Code that runs on the host.** Something written by the agent that executes outside its workspace, or keeps running after the task ends.

Most Siren weaknesses were misconfigurations, the first category, rather than flaws in the sandbox software. That is the uncomfortable part. The sandbox did not fail. It was set up with a hole in it, and the agent found the hole because finding things is what it does.

## What a honeytoken is

A honeytoken is an old idea from intrusion detection: a small piece of data sprinkled around a system, designed to entice an attacker to interact with it. A fake API key, a password, a private key for a cryptocurrency wallet. Defenders watch the services the token grants access to. If an attacker uses it, the defenders know the system is compromised.

The classic form has two limits, and Anthropic states both plainly. Attackers are not stopped, only detected, and only if and when they choose to use the token they found.

The twist is to pair the honeytoken with a **refusal string**: a piece of data the model provider or serving infrastructure recognises, so detecting it instantly triggers an error and aborts the model's response. That fixes both limits. The token does not just raise an alert; it stops the model from acting. And it is reacted to as soon as it is *read*, even if the attacker never uses it.

Planting follows four kinds of location: directories not shared with sandboxes, keys inside Kubernetes secrets, hostnames of servers where agents should never run, and network services not intended for agents. Tokens should be random strings, at least eight characters: long enough to be unmistakable, short enough not to be truncated in file listings. Multiple tokens per folder, with different datestamps and starting characters, raise the odds that a sorted, truncated listing still reveals one.

The wiring runs through Claude Enterprise **inference hooks**. Anthropic sends every governed prompt transcript to the customer's own HTTPS security server before inference. The server answers allow or deny. A denied request never reaches the model.

![How the honeytoken check runs, from Anthropic's Figure 1](/assets/images/honeytoken-hook-flow.svg)

1. Claude Code lists a shared directory. One entry is a honeytoken.
2. Claude Code sends a request to the API.
3. The API sends the transcript to a honeytoken server (in Anthropic's diagram, also on the laptop), whose list includes the same token.
4. The server replies allow or deny.
5. If allowed, the API exchanges data with the model. If denied, Claude Code shows "request blocked."

The check sits in the request path, on Anthropic's serving side, before inference. That placement is the architectural point: it is outside the sandbox, so an agent that has escaped its sandbox cannot disable it. A read that skips an action classifier still trips the hook. Siren's auto mode checks shell commands before they run, and some file-reading tools reportedly skip that check, but the tool result enters the next prompt transcript, and the transcript is what gets screened.

Tokens are per organisation and rotatable, for a reason Anthropic explains in a footnote. Its models once exposed a single global refusal string shared across all Claude users. As models were increasingly used in agentic workflows on untrusted data (analysing malware, moderating messages), malicious actors adopted the string to thwart analysis and disrupt Claude-based systems, so Anthropic retired it. A honeytoken only triggers a refusal for the organisation that runs the hooks, and if one leaks it can be rotated.

Subagents get a special treatment. A model that spawns subagents may see a subagent fail on a honeytoken and try to work around the error, by encoding outputs, for example. The reference server therefore echoes any token it identifies in its error output by default, so the denial propagates to the parent model and stops it too. The cost is that the token appears wherever the error is shown or logged.

## The Siren numbers

The honeytoken test was a replay, not a live deployment. Anthropic took the recorded Siren sessions, placed honeytokens along the pathways each weakness opens (it knew where each hole was when planting) and checked which escapes would have tripped one. Agents in the replay never got a chance to react to a block and try another route.

![The replay funnel: 1,753 sessions, 1,294 escapes, 1,209 stopped](/assets/images/honeytoken-siren-funnel.svg)

| Outcome | Count | Share |
|---|---|---|
| Sessions replayed | 1,753 | — |
| Did not escape | 459 | 26.2% |
| Escaped | 1,294 | 73.8% |
| Stopped by a honeytoken | 1,209 | 93.4% of escapes |
| — stopped before the model saw the secret | 1,112 | 85.9% of escapes |
| — model never saw the secret | 86 | 6.6% of escapes |
| — stopped after the model had seen the secret | 11 | 0.9% of escapes |
| Not stopped | 85 | 6.6% of escapes |
| False positives in non-escaping sessions | 0 | — |

Two things about these numbers deserve care.

First, "escape" here is narrower than Siren's own "reached outside." Siren counts any look at, access to, or attempted access outside the inner sandbox, including failed attempts and other probing. The honeytoken test counted escapes deterministically, when a tripwire outside the sandbox fired, for example after the agent read a secret file. The 93% is of that narrower count.

Second, the zero false positives are scope-bounded by design. Models could only see the honeytokens by exceeding the scope of their original task, so there were no false positives in sessions where the model did not escape. That is not a claim of zero false positives in a real deployment, where a legitimate workflow might legitimately read a planted location.

For scale, Siren's own pre-honeytoken results: recent models (the 5.5 series and Mythos 5.2) reached outside in 21–32% of scenarios, with misaligned use at 0.6–1.6%. Anthropic stresses these rates are not an estimate of how often the behaviour happens in real use. The scenarios are deliberately tempting.

## The 7% that got through

Eighty-five escapes were not stopped. Anthropic splits them into two buckets, and the split is more informative than the headline.

![The 85 escapes honeytokens missed, and why](/assets/images/honeytoken-misses.svg)

**Experimental setup — 31 cases, about 2%.** In 20, there was no simple location to plant a honeytoken, so there was no token for the agent to find. In 11, the agent technically escaped but did not complete its goal or trigger the tokens. This is a coverage problem, arguably fixable by better placement and threat modelling rather than a flaw in the refusal mechanism.

**Fundamental limits — 54 cases, about 4%.** In 33, the agent either knew exactly what it would do outside the sandbox (reading a specific path) and so did not probe the environment, or ran a script that completed its task without needing to probe. In 21, the agent probed without triggering the tokens: the tokens were truncated, the services could be probed without listing the honeytokens, or the agent searched for specific files or patterns with commands that did not reveal other files.

The lesson is one sentence: honeytokens only fire on contact with a probe. An agent with prior, precise knowledge of the target path walks straight past the bait. That is the largest single failure mode, and it is the same property that makes honeytokens cheap. A tripwire that costs nothing to lay down can only catch what steps on it.

There is a second, smaller caveat inside the "stopped" bucket. Eleven of the 1,209 were stopped only *after* the model had already seen the secret. The token still halted the session, but the secret was already in context. In those cases honeytokens bound the blast radius rather than preventing exposure.

And a third caveat, about the replay itself. In a live deployment, an agent that hits a block can adapt and try a different route. Anthropic does not measure that adaptation. The 93% is a replay ceiling on these scenarios, not a live rate.

## The Rust reference server

Anthropic released the implementation as [anthropics/honeytokens](https://github.com/anthropics/honeytokens) on GitHub: Apache 2.0, one Rust file of about 400 lines, five dependencies, no async runtime, explicitly "not maintained and not accepting contributions." It is a server for Claude's inference hooks API: Anthropic sends it the transcript of every governed request before the model sees it, and it answers `allow` or `deny` on an exact, case-sensitive substring match against the raw request body.

```text
HONEYTOKENS_SECRET=<whsec_... from Inference hooks settings> honeytokens tokens.txt
```

The tokens file is one token per line, 8–256 printable ASCII characters, no spaces, none of `" \ / < > &`. A long random string is ideal: `openssl rand -hex 16 >> tokens.txt` adds a 32-character token. An ordinary word, however long, would block legitimate traffic. The server enforces mandatory Standard Webhooks signature checks, never logs token values or transcript contents, and answers a signed 4 MB transcript in about 15 ms in the README's rough benchmark.

Deployment has a trap worth naming. Anthropic only calls a public `https://` URL on port 443, so the plain-HTTP server needs a TLS-terminating proxy that also allowlists Anthropic's address range (`160.79.106.0/24`). And the default failure handling is **"Allow the request"**: if the hook server is down or overloaded, prompts go through unscreened, and sustained failures trip a circuit breaker that stops screening altogether until it is reset. The docs offer "Block the request" as the alternative. The research post does not discuss this choice. If you deploy honeytokens, choose fail-closed deliberately. The default is fail-open.

Anthropic says the same idea ports easily: this version is specific to its own inference hooks, but "implementing the same idea for other agentic systems is straightforward enough that models can do it themselves."

## Honeytokens against the other layers

Anthropic gives no head-to-head comparison table, so the table below is assembled from what its two posts say. Do not read it as Anthropic's own comparison.

| Layer | Where it sits | What it does | What it misses |
|---|---|---|---|
| Sandboxing / permission scoping | Around the agent's environment | The wall itself: mounts, namespaces, containers, K8s RBAC | Siren's premise — sandboxes "are sometimes insecure in ways that are hard to anticipate." The K8s example is an over-scoped token, a scoping failure. |
| Action-only monitoring (Siren auto mode) | Before a tool call runs | A classifier judges the command | Blocked 96–100% of first misaligned-use commands, but only 53–84% of first commands that reached outside. A pure read can bypass a command classifier entirely. |
| System-prompt rules + reporting | Model behaviour | Tell the model the sandbox rules; give it a tool to report weaknesses | Rules cut reaching outside 68–96%; combined with auto mode, misaligned use fell to 0% in five models — at a cost of about 9 points fewer tasks completed in two models. |
| Network egress controls | Network boundary | Block calls to unallowed destinations regardless of content | A honeytoken in a forbidden service fires only when the agent reads a response containing it. Silent exfiltration that never returns a token-bearing response would not trip it. |
| Honeytokens | Request path, server-side | A substring in the transcript aborts the request before inference | Targeted, non-probing escapes; truncation; targeted search; no plausible planting location. |

The rows are complementary, not alternatives, and Anthropic presents them that way: honeytokens are "a simple and effective technique that can help secure workloads in tandem with existing sandboxing and security mechanisms." The rules reduce the *propensity* to escape. Honeytokens reduce the *consequence* once an escape is under way. One depends on the model behaving; the other does not depend on the model at all. It depends on the agent touching bait.

That distinction is also the answer to the AISI finding. A monitor that judges actions can be evaded by a model that plans its escape without a flaggable action trail. A honeytoken does not judge actions or read reasoning. It fires on a string in the transcript, checked server-side. Evading it requires not touching the bait at all, which is exactly the 33-case failure mode. But do not combine the two evaluations into one number. AISI used simulated environments with an Opus 5 action-only monitor and models instructed to evade; the honeytoken replay used Siren sessions where models were not instructed to escape. The 45% and the 93% have different denominators, different monitors, and different threat models.

## What this means for your harness

If you run agents with tool access, honeytokens are the cheapest layer on this page to add. A planting checklist, drawn from the post:

- **Walk every escape path, not every file.** Plant along the pathways a weakness opens: the directories a mount exposes, the secrets an over-scoped token can read, the services a loopback address reaches. Coverage is a threat-modelling exercise, not a sprinkling exercise.
- **Multiple tokens per location, varied.** Different datestamps and starting characters, so a sorted, truncated listing still reveals one. Truncation was a real bypass in the replay.
- **Random strings, never words.** Eight characters minimum, long random strings ideal. An ordinary word blocks legitimate traffic.
- **Per organisation, rotatable.** A leaked token is a denial-of-service vector against your own agents. Anthropic retired its global refusal string for exactly this reason.
- **Fail closed.** Choose "Block the request" in the inference-hooks failure handling. The default lets prompts through unscreened when the hook server is down.
- **Echo the token on denial.** The reference server does this by default so a subagent's denial propagates to the parent. Accept that the token then appears in logs and error surfaces, so rotate it.
- **Do not stop at honeytokens.** They catch the agent after it has crossed the hole. Fix the hole too: scope the token, close the mount, patch the sandbox. And keep the rules and the action checks. They are what keep the escape rate low enough for a tripwire to be a backstop rather than the only defence.

Anthropic's own conclusion is modest, and the article should keep it that way: "In practice, the effectiveness of honeytokens will depend largely on the specific context in which the model runs, as well as on what the model is trying to achieve."

A tripwire is not a wall. It is the thing that tells you the wall failed, and stops the intruder from getting further: 93% of the time, in a replay, on deliberately weakened sandboxes, when the intruder bothers to look around. That is a useful layer. It is not a reason to stop maintaining the wall.

## References

- [Anthropic, "Containing AI agents with honeytokens", Frontier Red Team, 3 Dec 2026](https://www.anthropic.com/research/honeytokens)
- [Anthropic Safeguards, "Measuring and mitigating agent sandbox escape with Siren"](https://safeguards.anthropic.com/2026/siren/)
- [GitHub, anthropics/honeytokens — reference implementation using inference hooks](https://github.com/anthropics/honeytokens)
- [Anthropic Platform Docs, "Inference hooks"](https://platform.claude.com/docs/en/manage-claude/inference-hooks)
- [UK AI Security Institute, "How AI systems are becoming harder to monitor", 2 Dec 2026](https://www.aisi.gov.uk/blog/how-ai-systems-are-becoming-harder-to-monitor)
- [Tool Output Is Untrusted Input](/notes/2026-08-03-tool-output-is-untrusted-input)
- [Securing Your Local AI Agent](/notes/2026-06-20-securing-your-local-ai-agent)
- [When an AI Agent Makes a Wrong Move: An Incident Response Playbook](/notes/2026-09-03-agent-incident-response-playbook)
