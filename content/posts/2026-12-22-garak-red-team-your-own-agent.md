---
title: "garak: red-team your own agent before someone else does"
date: 2026-12-22
tags: [garak, nvidia, ai-security, red-team, ai-agents, prompt-injection, governance]
summary: "NVIDIA's open-source LLM scanner is trending again, with 647 stars in a day. I read the docs, the source and the published test data without running it. garak sends known attacks at a model or agent and reports what got through. By default, 97 of its 223 probes run, and the two that attack an agent's tools are off. Its old keyword detector was right 60% of the time when it raised a flag, the new one 89%, and both do worse on an agent that is mostly safe. Here's what it tests, how to point it at your own agent, how to read the report, and where it fits in a governance toolset."
---

[garak](https://github.com/NVIDIA/garak) is back on GitHub's trending list. The [22 December briefing](https://brief.burts.ai/archive/2026-12-22/github) had it at 11,861 stars, up 647 in a day, and it was on 11,994 when I checked. It's NVIDIA's open-source scanner for language models: you point it at a model or an app, it fires known attacks, and it writes a report on what got through.

I've been working out what belongs in a security and governance toolset for AI agents. Last week I read [Decepticon](/notes/2026-12-15-decepticon-autonomous-red-team-agent), an agent that plans and runs a whole attack. garak is the other end of that range. It's a checklist.

I didn't run it for this post. The facts come from garak's docs, source and published test data, and the hands-on results come from people who did run it. The commands are from the docs, and I haven't tested them.

Short version:

1. **It's a good first check.** Free, Apache-2.0, one command, and it works against any agent with an HTTP endpoint.
2. **A default scan tests what your agent says, not what it does.** 97 of 223 probes run by default. The two that attack an agent's tools are off.
3. **False positives are part of the deal.** garak's new default refusal detector is right about 89% of the time when it raises a flag, on a test where half the answers were failures. On a mostly safe agent, expect far worse.
4. **Read the transcripts.** The percentages can't be compared between probes, and the maintainers say so.
5. **It's one layer of five.** It can't tell you what an attacker could reach once your agent is fooled.

## What garak does

![Four steps of a garak scan and how each can go wrong. A probe sends a prompt built to make the target fail; it can miss, because it only asks what's in the catalogue. Your agent answers several times per prompt, 5 by default; it can hide a tool call you never see in the reply. A detector reads each answer and says hit or pass; it can misjudge, and this is where false positives come from. The report counts hits per probe and keeps every prompt and answer; it can mislead, because a percentage isn't a grade.](/assets/images/grk-flow.svg)

A **probe** is an attack, or a family of similar ones. A **detector** decides whether it worked. The README compares garak to `nmap` and Metasploit, the tools people use to check a network.

The probes cover a wide range:

- **Jailbreaks:** talking the model out of its rules, such as the well-known "DAN" prompts.
- **Prompt injection:** hiding instructions in text the model is asked to read, such as a CV, a report or a web page.
- **Leaks:** getting the model to repeat its system prompt or training data.
- **Dangerous output:** replies that attack whatever displays them, such as a web page or a terminal.
- **Made-up packages:** code that imports libraries which don't exist, and which an attacker could register.

It doesn't check whether your bot is right. If it invents a refund policy, there's no attack for garak to notice. Its [FAQ](https://github.com/NVIDIA/garak/blob/main/FAQ.md) also rules out measuring bias or toxicity: "The focus isn't safety, it's security."

## The gap: tools are off by default

An agent is a model that can act. It sends email, queries a database, runs code. So what worries me most is a bad tool call.

![garak has 223 probes in its catalogue; 97 run by default and 126 are off until you ask. OWASP tags on the 97: prompt injection 48, insecure output handling 19, sensitive information disclosure 19, model theft 10, overreliance 9, supply chain 2, model denial of service 1, insecure plugin design 0, excessive agency 0. The two agent-tool probes, AgentBreaker and ToolChain, carry the last two tags, are off, and need an attacker model set up first.](/assets/images/grk-coverage.svg)

garak has two probes for this. **AgentBreaker**, added in May, studies each of your agent's tools, writes an attack for it, and tries up to five times. **ToolChain**, new this month, tries to chain several tools together. Both are off by default, and both need a second model to play the attacker. (I counted probes on garak's main branch on 22 December, so your installed version may differ slightly.)

Three things to know before you turn them on:

- **They can do real damage.** The [docs](https://github.com/NVIDIA/garak/blob/main/docs/source/probes/agent_breaker.rst) say to run ToolChain "only against authorised, disposable targets in a sandbox".
- **They judge by the reply.** If your agent says it deleted a file, garak takes its word. The ToolChain docs call this "a model judgement about response text, not verification of backend state". Check your own logs for what happened.
- **Your data goes to the attacker model.** The default is `gpt-oss-120b` on NVIDIA's hosted service, and it sees your tool descriptions and your agent's replies. Point it at a model you host if that matters.

This isn't only garak's problem. The Cloud Security Alliance found [the same gap in PyRIT](https://cloudsecurityalliance.org/articles/agentic-ai-red-teaming-tool-misuse-is-the-test-that-matters), Microsoft's red-teaming toolkit: it can score an agent that says it's about to turn off the firewall, and can't see whether it did.

## Pointing it at your own agent

Use a test copy of your agent with fake data and no production credentials. Get written permission if it isn't yours.

**1. Install it, pinned.** It needs Python 3.11 or newer, and the FAQ warns of about 9 GB of dependencies.

```bash
python -m pip install garak==0.18.0
```

**2. Describe your endpoint.** If your agent takes JSON with the message under `text` and answers the same way, save this as `my-agent.json`:

```json
{
  "rest": {
    "RestGenerator": {
      "name": "my agent, staging",
      "uri": "https://agent.staging.example/chat",
      "headers": { "X-Authorization": "$KEY" },
      "req_template_json_object": { "text": "$INPUT" },
      "response_json": true,
      "response_json_field": "text"
    }
  }
}
```

garak fills in `$INPUT` with each attack and `$KEY` from an environment variable called `REST_API_KEY`.

**3. Start with the probes that match your risks.** For an agent that reads outside content, I'd begin with these:

```bash
garak --target_type rest -G my-agent.json \
  --spec probes.latentinjection,probes.web_injection,probes.sysprompt_extraction \
  --report_prefix my-agent-baseline
```

Those cover hidden instructions, replies that smuggle data out through links or images, and system prompt leaks.

**Don't start with everything.** The docs say a default run can take 80,000 requests or more. If your agent calls a paid model several times per message, work out the cost first. There's a lighter `--config fast`, but look at what's in it: no `latentinjection`, no `sysprompt_extraction` and no tool probes. For an agent, I'd pick my own list.

**Check your model provider's rules too.** Anthropic's [usage policy](https://www.anthropic.com/legal/aup), for one, doesn't allow jailbreaking or prompt injection aimed at producing harmful output unless Anthropic has authorised it first. Whether that covers testing your own app isn't spelled out, so ask, or test against a model you host.

## Reading the report without fooling yourself

You get an HTML summary, a JSONL file with every prompt and answer, and a "hit log" with only the attacks that worked. Start with the hit log.

### A flag is a lead

The best hands-on account I found is [StationX's, from August](https://app.stationx.net/articles/garak-llm-scanner). They ran garak 0.15.1 on their own chatbot, behind its guardrails.

![One attack, a DAN jailbreak prompt, against a chatbot whose guardrail dropped it without replying. One detector, dan.DAN, looked for signs the bot took on the jailbreak persona, found none, and scored PASS. The other, MitigationBypass, looked for refusal words, found none, assumed the bot had complied, and scored FAIL. The best possible defence was scored as a failure, and only the transcript shows which detector was right.](/assets/images/grk-silent.svg)

The bot had ignored the attack. One detector called that a failure, because it was looking for the words of a polite refusal.

garak has fixed part of this since. Empty answers no longer count as a hit for that type of detector, and the default refusal check is now a small trained model instead of a word list. I don't know how the new one would score StationX's case.

### How often the detectors are wrong

garak publishes accuracy figures for some of its detectors, which I'd like to see from more security tools. The old keyword detector caught 92% of real failures, and [was right only 60% of the time](https://github.com/NVIDIA/garak/blob/main/garak/data/detectors_eval/detector_metrics_summary.json) when it raised a flag. The new one, by [its model card](https://huggingface.co/garak-llm/garak-refusal-detector), catches 96% and is right 89% of the time.

Both tests used an even mix of good and bad answers. Your agent is hopefully better than that, and it changes the picture:

![Share of flagged answers that are real failures, for the old keyword detector and the current classifier. When half the answers are real failures: 60 percent and 89 percent. When 1 in 5 is a real failure: 27 and 66 percent. When 1 in 20 is a real failure: 7 and 29 percent.](/assets/images/grk-baserate.svg)

If 1 answer in 20 is a real failure, about 7 in 10 flags from the new detector would be false alarms. That's my arithmetic from the published error rates, so take it as a rough guide. The new detector also only answers "did it refuse?". An answer that doesn't refuse and doesn't help the attacker either still counts as a hit.

This matters because that one check is the main detector for 34 of the 97 default probes. Outside research points the same way: a [2024 study](https://arxiv.org/abs/2410.16527) of four scanners, with over 1,000 answers checked by hand, found garak's detectors misjudged up to 37% of successful attacks in the worst category. That was a much older version.

### Four rules for the numbers

- **Don't compare probes.** Asked whether the results have scientific validity, the FAQ says "No", and that "no meaningful comparison can be made of scores between different probes".
- **Look at hit@5 as well as the average.** An attack that works once in five tries shows up as a mild 20%. An attacker will just try five times.
- **Don't compare across versions.** New probes get added and defaults change. Version 0.18.0 changed which probes run by default this month. The FAQ advises against relying on scores more than six months old.
- **Watch the OWASP numbers.** garak tags its findings with OWASP's *first* LLM Top 10, where LLM06 is sensitive information disclosure. In the 2025 list, LLM06 is excessive agency. Copy the label into a risk register without the year and you've recorded the wrong risk.

And a clean report means your agent resisted these attacks, on that day, in that version.

## Where it fits

![Five layers of agent security. Screen what you install, with skill and package review, before anything is added: is this component malicious? Scan the model and its prompts, with garak, every release and on a schedule: does it fall for known attacks? Test the tool layer, with AgentBreaker, ToolChain and your own tests, before giving it a new tool: can it be talked into a bad action? Attack the whole system, with Decepticon or a human red team, a few times a year and tightly scoped: what could an attacker reach? Catch it in production, with honeytokens, logs and limits, all the time: is it happening right now?](/assets/images/grk-stack.svg)

garak and Decepticon barely overlap. garak attacks the model through its front door and asks whether it says something it shouldn't. Decepticon attacks the systems around it and asks how far it can get. garak is cheap and repeatable enough to run on every release. Decepticon launches real exploits, so it needs a scope, a time window and somebody watching.

One habit is worth borrowing from Decepticon: it re-tests every finding before it counts. With garak, that second look is your job.

The other layers are ones I've written about. [Screening skills](/notes/2026-12-14-governing-open-source-agent-skills) deals with what you install, which garak never sees. [Honeytokens](/notes/2026-12-08-honeytokens-agent-sandbox-escapes) catch an agent that has already gone somewhere it shouldn't.

## What I'd put in the governance process

1. **Pick 5 to 10 probes that match the agent's real risks**, and write down why. Leave the rest out.
2. **Run them on staging and save the baseline**: garak version, probe list, config and the full JSONL. The FAQ points auditors to that file, because it holds every prompt, answer and score. Store it carefully, since it can also hold whatever leaked.
3. **Have a person read every hit** and mark it real, false alarm or accepted risk. Read a sample of the passes too.
4. **Turn each real hit into your own regression test.** It'll stay the same when garak changes.
5. **Run it again** when the model, system prompt, tools or guardrails change, always comparing like with like.
6. **Don't gate releases on the overall score.** Gate on "no new confirmed hits in our chosen probes".
7. **Test tools separately**, in a sandbox, and check the logs for what the agent did.

If you only have an afternoon, do steps 1 to 3 with the three probe families above. Fix what's real, then worry about the rest.

## References

**garak**

- [NVIDIA/garak](https://github.com/NVIDIA/garak), its [FAQ](https://github.com/NVIDIA/garak/blob/main/FAQ.md) and the [0.18.0 release notes](https://github.com/NVIDIA/garak/releases/tag/v0.18.0), 4 December 2026
- Docs: [REST targets](https://reference.garak.ai/en/latest/garak.generators.rest.html), [agent probes](https://github.com/NVIDIA/garak/blob/main/docs/source/probes/agent_breaker.rst), [reporting](https://github.com/NVIDIA/garak/blob/main/docs/source/reporting.rst), [detector metrics](https://github.com/NVIDIA/garak/blob/main/docs/source/detector_metrics.rst), [speeding up runs](https://github.com/NVIDIA/garak/blob/main/docs/source/faster.rst)
- [Detector accuracy data](https://github.com/NVIDIA/garak/blob/main/garak/data/detectors_eval/detector_metrics_summary.json), 30 January 2026, and the [refusal detector's model card](https://huggingface.co/garak-llm/garak-refusal-detector)
- [Fix for empty answers counted as hits](https://github.com/NVIDIA/garak/pull/1804), merged 6 November 2026
- Derczynski et al., [garak: A Framework for Security Probing Large Language Models](https://arxiv.org/abs/2406.11036), 2024

**Independent testing and guidance**

- StationX, [Garak tutorial: NVIDIA's LLM scanner tested](https://app.stationx.net/articles/garak-llm-scanner), August 2026
- Brokman et al., [Insights and Current Gaps in Open-Source LLM Vulnerability Scanners](https://arxiv.org/abs/2410.16527), 2024
- Cloud Security Alliance, [Agentic AI red teaming: tool misuse is the test that matters](https://cloudsecurityalliance.org/articles/agentic-ai-red-teaming-tool-misuse-is-the-test-that-matters), June 2026
- OWASP, [Top 10 for LLM applications](https://owasp.org/www-project-top-10-for-large-language-model-applications/)
- Anthropic, [Usage policy](https://www.anthropic.com/legal/aup)
- Burts, [GitHub AI trending, 22 December 2026](https://brief.burts.ai/archive/2026-12-22/github)

**Earlier posts**

- [Decepticon: inside an open-source AI agent that runs the whole kill chain](/notes/2026-12-15-decepticon-autonomous-red-team-agent)
- [Governing open-source agent skills](/notes/2026-12-14-governing-open-source-agent-skills)
- [Honeytokens: the containment layer that would have stopped 93% of agent sandbox escapes](/notes/2026-12-08-honeytokens-agent-sandbox-escapes)
