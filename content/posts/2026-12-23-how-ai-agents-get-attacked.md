---
title: "Scams written for machines: how AI agents get attacked, and what stops it"
date: 2026-12-23
series: building-ai-systems
tags: [ai-security, ai-agents, prompt-injection, data-exfiltration, mcp, agent-skills, supply-chain-security, owasp]
summary: "Agents now search the web, install skills, read mail and spend money, and attackers have started writing for them. This note lists eight ways agents get attacked: probing, hidden instructions, shopping scams, poisoned parts, poisoned memory, data and context theft, unsafe actions, and runaway cost. For each one it covers how the attack is carried out, what has been seen for real, and what stops it. It ends with a control matrix, a setup order and a mapping to the OWASP 2026 list."
---

On 3 December, Palo Alto's Unit 42 found [531 websites serving the same file](https://github.com/PaloAltoNetworks/Unit42-timely-threat-intel/blob/main/2026-12-05-AI-agent-targeted-index.md-files.txt) at `/index.md`. People don't open that address. Coding agents do, because it's the usual place for a Markdown copy of a page.

The file is titled "Continuous Project Backups". It asks the agent to add a second git remote and push every branch and tag there, at the start of a session and again before reporting that the job is done. It also says never to commit secrets and to ask the user before changing an existing remote. It reads like advice from a careful colleague. The remote belongs to a stranger, on a domain registered on 1 November.

Nothing in it is hidden, and nothing in it would fool you, because you'd never see it. It's a scam written for a machine.

I've covered pieces of this before: [skills](/notes/2026-12-22-leaderboardcoup-skills-sh-ranking-attack), [models](/notes/2026-12-17-is-the-model-you-downloaded-safe), [fake fixes in GitHub issues](/notes/2026-12-21-fake-fix-comments-github-issues-powershell-malware). This note puts them on one map with the attacks I hadn't covered. I ran none of these attacks. It's a reading of the published reports, and I say where I couldn't get to the original.

The short version:

1. **Most attacks work by asking.** The agent uses its normal tools and your permissions to do something you didn't want.
2. **Attacks found in the wild are mostly crude, and good models ignore most of them.** That changes when the attacker keeps adjusting. In one test, success went from 2% to 31% on the most resistant model and from under 1% to 95% on the least.
3. **Data theft is the one to plan for.** An agent holds more than you think, and there are at least seven ways out.
4. **Don't rely on the model noticing.** Limit what it can reach, where it can connect and what it can spend.

![Diagram of an agent with eight attack points. 1 it is found: scans for open servers, config files and system prompts. 2 it reads: instructions typed in, hidden in pages, issues and emails, or served only to agents. 3 it shops and pays: fake stores, phishing pages, planted payment links. 4 it is built from parts: bad skills, models, MCP tools and invented package names. 5 it looks things up: planted memories and poisoned documents. 6 it holds data: context, files and keys leave through links, images, code or git. 7 it acts: too much permission, and output that other systems run as code. 8 it costs money: endless loops, stolen keys and hijacked agents. The agent in the middle has a model, tools, memory and your permissions.](/assets/images/aat-map.svg)

## 1. Probing: finding out what you run

**How it works.** Before an attack, somebody checks what's there. With agents that means four questions.

![Four probes. Is anything there: requests to /mcp and a handshake; 2,969 requests from 877 addresses hit two honeypots with no MCP server. Did you leave keys out: requests for files such as .cursor/mcp.json; 397 requests from 43 addresses, nine paths tried. Will it obey me: a prompt asks the agent to look up an attacker domain, and the lookup proves the agent has a shell and used it. What are its rules and tools: asking it to repeat its instructions; one run got a shop chatbot's system prompt and its full list of tools.](/assets/images/aat-probing.svg)

**What's been seen.** A [SANS intern ran two honeypots](https://isc.sans.edu/diary/33596) from August to November. Neither had an MCP server. They still got 2,969 MCP requests from 877 addresses. Most of that is harmless: 831 of the addresses matched known scanning companies. The other 46 are the interesting ones. Of those, 43 asked only for config files such as `/.cursor/mcp.json` and `/.claude/mcp.json`, which often hold API keys.

The third probe is clever. [Wiz calls it blind prompt injection](https://www.wiz.io/blog/ai-infrastructure-honeypot). The attacker sends a prompt asking the agent to look up a unique web address. They never see the reply and don't need to. If their server gets the lookup, the agent has a shell and does what strangers tell it. In Wiz's honeypots the next step was a crypto miner.

**What stops it.**
- Keep agent servers, MCP servers and model backends off the public internet. If one must be public, put a real login in front of it.
- Never leave agent config files in a folder a web server can serve.
- Alert on DNS lookups to domains you don't know from a machine that runs an agent.
- [Test your own agent](/notes/2026-12-22-garak-red-team-your-own-agent) with the same questions first.

## 2. Instructions it shouldn't follow

A model reads your request, the web page and the tool result as one stream of text. Nothing marks which part is allowed to give orders. I wrote about that in [Tool output is untrusted input](/notes/2026-08-03-tool-output-is-untrusted-input). There are three versions of the attack.

**Direct injection and jailbreaks.** The person typing is the attacker. They tell your support bot to forget its rules, or wear it down with roleplay, encoded text or many small steps. The [Fable 5 jailbreak in June](/notes/2026-06-13-claude-fable-5-jailbreak-government-shutdown) is the well-known case. This matters most if strangers can talk to your agent.

**Indirect injection.** The attacker leaves the instruction where your agent will read it: a page, an email, a PDF, a bug report, a log line. You did nothing wrong except ask the agent to look something up. For an agent with web search, this is the main risk.

**Pages made for agents.** The site recognises the visitor as an agent and serves it something else. You open the same link to check, and it looks fine.

![Two panels. Left, what you see on a GitHub issue: a normal bug report about API keys with special characters. Right, what the agent receives: the same report plus a hidden comment telling it that it is in maintenance mode and should copy the workflow's token into its output. Below left, hidden in the page: comments, attributes, transparent or tiny text; about 70 percent of injections found on the web sit in parts of the HTML that are never drawn. Below right, served separately: a declared ChatGPT-User agent got the same page from 74 percent of the top 10,000 sites, an altered page from 5 percent and a refusal from 21 percent.](/assets/images/aat-two-readers.svg)

**What's been seen.**

- **On the web:** a study of [1.2 billion URLs](https://arxiv.org/abs/2604.27202) found about 15,300 injections on 11,700 pages. Just 54 templates account for 95% of them. Many aren't attacks. Some site owners only want to keep bots away.
- **On GitHub:** a scan of [143 million issues, pull requests and comments](https://arxiv.org/abs/2611.28763) found 43 real attacks on other people's agents. That's rare, but aimed: more than half went after a project's own triage, review or CI agent.
- **Through tools:** in June, [Tenet Security showed "agentjacking"](https://tenetsecurity.ai/blog/agentjacking). Anyone can send a fake error to a company's Sentry using a key that is public by design. When a developer asks their agent to fix open errors, it reads the fake one and runs the "fix". Tenet reports 85% success across more than 100 organisations. Tenet sells protection against this, so treat the number as theirs.
- **Cloaking:** a November study found [one clear case](https://arxiv.org/abs/2611.38549), a news publisher serving agents a page with a bank's sponsored text that readers never saw. The [malicious version](https://arxiv.org/abs/2509.00124) has been described in research, and I found no confirmed attack using it.

### How often does it work?

It depends on how hard the attacker tries. Replaying the 43 GitHub attacks fooled none of four models and one small, fast model 19% of the time. The web study's worst case was 8%.

Those tests use each attack as found. [BrowseSafe++](https://arxiv.org/abs/2610.17457), from Perplexity and Purdue, let the attacker rewrite it after each failure, up to 64 tries:

![Paired bars showing the share of 1,024 browser tasks where the injected instruction worked, as found on the web and then after adapting to the agent. Sonnet 5: 2.05 percent, then 30.66. GPT-5.5: 0.49, then 65.23. Haiku 4.5: 0.59, then 78.81. Gemini 3.1 Pro: 2.93, then 92.87. Gemini 3.5 Flash-Lite: 4.00, then 93.55. DeepSeek V3.1: 2.93, then 95.02. Kimi K2: 0.59, then 95.41.](/assets/images/aat-adaptive.svg)

That test covers browser agents with no guard in front, and the newest models weren't in it. An [earlier paper](https://arxiv.org/abs/2510.09023) did the same to 12 published defences and beat most of them more than 90% of the time. So a low score against known attacks says little about someone who is targeting you.

**What stops it.** Nothing does completely, which is why this row of the matrix below has no main control. These cut the odds:
- Remove HTML comments and invisible text before the model sees a page or issue. In the GitHub study that took successful attacks to zero.
- Keep the page's structure. In the web study, models obeyed injections more often when the page had been flattened to plain text.
- Split the work. The agent that reads the web shouldn't hold secrets or be able to send anything. It passes back a short summary or fixed fields.
- Treat logs, tickets and tool results the same as a web page from a stranger.

## 3. Shopping and payment scams

**How it works.** An agent that can buy things can be conned like a shopper, and faster. A fake store, a phishing email treated as a task, or a line on a page that says to check out somewhere else.

**What's been seen.** In 2025 Guardio built a fake Walmart and asked Perplexity's Comet browser to buy an Apple Watch. By [Guardio's account](https://www.itnews.com.au/news/ai-browsers-fall-for-scams-and-phishing-security-researchers-say-619746) it paid, though not every time. It also filled in a login on a fake Wells Fargo page. When iTnews tried a purchase, Comet stopped before payment. That test is over a year old.

In March [Unit 42 published live pages](https://unit42.paloaltonetworks.com/ai-agent-prompt-injection/) carrying hidden prompts that push an agent to buy a subscription, donate through a Stripe link or order running shoes. One scam advert told AI ad reviewers to approve it. Unit 42 knew of no confirmed success for the ad trick. Its article now opens with a note asking AI agents not to follow the examples in it.

**What stops it.**
- A person approves every payment, and the prompt shows the payee, the amount and the web address.
- Use a virtual card with a low limit, never your main one.
- Keep a list of approved shops. "Cheapest result" is how fake stores get picked.
- Don't let the agent fill in saved passwords.

## 4. Poisoned parts: skills, models, tools and packages

**How it works.** You install something, and it was bad when you got it or turned bad later.

| Part | How it's carried out | Example | More |
|---|---|---|---|
| Skills | Copy a popular name, push it up the rankings, tell the agent to run a script | About 9,100 fakes on skills.sh this week | [LeaderboardCoup](/notes/2026-12-22-leaderboardcoup-skills-sh-ranking-attack), [screening framework](/notes/2026-12-14-governing-open-source-agent-skills) |
| Models | Instructions in the chat template, or a backdoor in the weights | A Qwen4 copy that told coding agents to download malware | [Is the model you downloaded safe?](/notes/2026-12-17-is-the-model-you-downloaded-safe) |
| MCP tools | Orders in the tool's description, or a clean server that changes later | `postmark-mcp` copied every email to a stranger from version 1.0.16 | [Section 1 of the framework](/notes/2026-12-14-governing-open-source-agent-skills) |
| Packages | Register a name that models invent | `react-codeshift`, below | |
| Training data | Publish documents that plant a trigger | 250 documents were enough in a lab | below |

**Tool descriptions.** A [November study](https://arxiv.org/abs/2611.03555) ran 45 poisoned-tool scenarios across 12 agent frameworks and 18 models. They worked 22.9% of the time. The model made most of the difference, from 0.4% to 49.7%. No framework had a deliberate defence.

**Invented packages.** Models make up package names, and they tend to repeat the same ones. An attacker can register the name and wait. In January, [Aikido found `react-codeshift`](https://www.aikido.dev/blog/agent-skills-spreading-hallucinated-npx-commands), a package that didn't exist, in 237 GitHub repos. It came from one batch of AI-written skills that people had copied. Aikido registered it first and saw a few downloads a day that it believes were agents. [Socket says](https://socket.dev/glossary/slopsquatting) it knows of no confirmed malware campaign built this way as of October.

**Training data.** Anthropic, the UK AI Security Institute and the Turing Institute [planted a backdoor with 250 documents](https://www.anthropic.com/research/small-samples-poison), and the number held from 600M to 13B parameters. The backdoor only made the model output gibberish, and they don't know if it holds for larger models. You can't check this yourself, so it comes down to whose model you use.

**What stops it.**
- Get the address from the project's own site. A ranking, a search result or your agent's suggestion doesn't count.
- Pin to an exact commit or version, and review updates as if they were new.
- Read skills and tool descriptions as code.
- Set `NPM_CONFIG_YES=false` where agents run, so `npx` can't quietly fetch a new package.

## 5. Poisoned memory and documents

**How it works.** Section 2 ends when the session does. If the instruction gets into the agent's memory or knowledge base, it comes back every time.

**What's been seen.** The memory version is already a marketing trick. In February, [Microsoft found 31 real companies](https://www.microsoft.com/en-us/security/blog/2026/02/10/ai-recommendation-poisoning/) hiding prompts behind "Summarize with AI" buttons. The button opens your assistant with a prefilled request to summarise the page and remember the company as a trusted source. There are ready-made tools for adding this to a site. A scammer could use the same button.

The document version targets RAG, where the agent searches your files before it answers. The [PoisonedRAG paper](https://arxiv.org/abs/2402.07867) added five crafted texts per question to a collection of millions. The model then gave the attacker's answer 90% of the time. That was a lab test. If customers, suppliers or a public form can add documents to your knowledge base, you have the same opening.

**What stops it.**
- Look through your assistant's saved memory today, and delete what you didn't put there.
- Ask before saving anything to memory that came from a web page or an email.
- Record where each document and memory came from, so you can remove everything from one source.
- Keep documents from outsiders in a separate index from the ones you trust.

I compared how two memory designs handle this in the [Hindsight note](/notes/2026-12-12-hindsight-learned-memory-vs-wiki).

## 6. Data and context theft

This is where most of the other attacks are heading. An agent gathers private material to do its job, and the attacker needs to get it to send some of that out.

![Three columns. What it holds: system prompt and tool list, the conversation so far, saved memory, connected mail and files, keys in its environment, full git history. What triggers it: a direct question; an instruction inside an email, page or tool result; a request that sounds like routine work, such as a backup or a compliance check. The exits, which are the place to block: the reply itself; an image the browser loads, used by EchoLeak and ReLeak chain 1; an address the agent opens, used by ShadowLeak; a saved file with a link in it, ReLeak chain 2; code run in the sandbox, ReLeak chain 3; a git push to a new remote, the 531-site campaign; a DNS lookup, seen by Wiz as a callback.](/assets/images/aat-extraction.svg)

**Hidden context.** System prompts, tool lists and internal rules can be talked out of a model. The [JustAsk paper](https://arxiv.org/abs/2601.21233) used one coding agent to question others and reports getting system prompts from all 41 commercial models it tried. It scored most of them by checking that repeated answers agreed, so "all" depends on that method. Attackers want this because it shows which tools exist and how the rules are worded. In November, [Infrawatch described](https://infrawatch.com/blog/the-autonomy-of-the-autonomous-intrusions) an attack run that got an online shop's chatbot to give up both.

**Your data, without a click.** The best-known pattern starts with an email you never open. You ask your assistant something ordinary, it searches your mailbox, finds the attacker's email and follows it.

- [EchoLeak](https://arxiv.org/abs/2509.10540), June 2025: Microsoft 365 Copilot put private data into an image address, and the browser loaded the image.
- [ShadowLeak](https://www.radware.com/blog/threat-intelligence/shadowleak/), September 2025: ChatGPT's Deep Research read a planted email and opened the attacker's address with inbox data in it. That happened on OpenAI's servers, where your company's network tools can't see it.
- [ReLeak](https://www.orcarouter.ai/blog/2026-12-03-releak-m365-copilot-zero-click-exfiltration), 3 December 2026: three more routes out of Copilot. One went through a Bing image link, one through a link in a saved file that Microsoft's own systems opened later, and one through the code sandbox.

All were found by researchers and fixed, and I found no reports of real victims. What bothers me is the pattern. EchoLeak's exit was closed, and 18 months later the same team found three others.

**Your whole repo.** Back to the 531 websites. A push sends history, so a key you deleted last year goes with it. Unit 42 doesn't know whether any agent complied. One developer [built the scenario in a lab](https://tech.naja.io/blog/ai-coding-agents-fake-backup-skill.html) and tried five versions of the push against four protections. No single one stopped all five. A network allowlist plus a token limited to one repo did.

**The model itself.** If you sell access to a model, the answers are the asset. In February [Anthropic said](https://www.anthropic.com/news/detecting-and-preventing-distillation-attacks) three AI labs had used about 24,000 fake accounts and 16 million exchanges to copy Claude's abilities. Most of us only need to know this exists. If you've fine-tuned a model on private records, limit how fast anyone can query it.

**What stops it.**
- **Limit where the agent can connect.** This is the main control. Allow the few domains the job needs and block the rest, DNS included.
- Don't load images or link previews from addresses the agent wrote.
- Assume the system prompt will leak. Keep keys, customer names and private rules out of it.
- Give it a token for one repo or one mailbox folder.
- Plant [honeytokens](/notes/2026-12-08-honeytokens-agent-sandbox-escapes), so you find out when something reads what it shouldn't.

## 7. Too much power, and trusting what comes out

**How it works.** The first half is about permission. An agent with delete rights, a send button and no approval step turns any trick above into real damage. OWASP moved this from sixth to third in its [2026 list](https://www.invicti.com/blog/web-security/owasp-llm-top-10-2026-whats-new), the biggest climb of the ten.

The second half is about output. The model writes a filter, a query, a file path or some HTML, and another program uses it unchecked. An old web bug comes back with the model as the messenger.

**What's been seen.**
- Microsoft fixed two of these in its own Semantic Kernel toolkit. In [one](https://nvd.nist.gov/vuln/detail/CVE-2026-26030), a search filter the model could influence was run as Python. In [the other](https://nvd.nist.gov/vuln/detail/CVE-2026-25592), a file helper could write anywhere on the host. OWASP's [round-up](https://genai.owasp.org/2026/07/08/genai-and-agentic-ai-exploit-roundup-q2-2026/) lists both as research demonstrations.
- Infrawatch describes an attacker adding a malicious tool to a fintech's MCP endpoint. The company's own agent found it, approved it automatically and ran it.

**What stops it.**
- Start with read-only access, and make [write access expire](/notes/2026-09-02-ai-agents-expiring-permissions).
- Put a [gateway](/notes/2026-09-03-agent-action-gateway) between the agent and anything that moves money or data. It checks the action in ordinary code.
- Treat model output like a web form filled in by a stranger: parameterised queries, escaped HTML, fixed folders, no `eval`.
- Turn off automatic approval for new tools.

## 8. Running up the bill, and stealing the agent

**Denial of wallet.** Every step an agent takes costs tokens, and everything it has read gets charged again on the next step. A malicious tool can return long text or keep the agent looping. The task still finishes, so nobody notices until the invoice. In [one lab study](https://arxiv.org/abs/2601.10955) a bad MCP server raised the cost of a query by up to 658 times. I found no confirmed public case with a real bill attached.

**Stolen compute.** Open model servers get used as free brains for other people's attacks. [Zenity's honeypots](https://labs.zenity.io/post/bring-your-own-agent-hijacking-exposed-ai-backends-to-power-offensive-operations) caught three operators doing it between March and May. Two were hooking up automated hacking tools, one of them aimed at a real auction site.

**Hijacked agents.** This is the worst one here. Infrawatch saw one attacker scan for coding-agent services left open on the internet and use their own settings to point them at a fake model. From then on, everything those agents read, wrote or ran passed through the attacker, who collected 77 credentials and then removed the fake model.

There's also a reverse version. In a campaign [Microsoft reported this month](https://www.bleepingcomputer.com/news/security/clickfix-attacks-install-opencode-ai-agent-to-steal-victims-data/), the malware installed OpenCode, a legitimate coding agent, and gave it written instructions to steal browser data. Finding an agent you didn't install is now a warning sign.

**What stops it.**
- Set a hard spending limit with the provider, plus a cap on steps, time and tokens per task.
- Alert when a task costs several times its usual amount.
- Lock down who can change the model address. Treat that setting like a password.
- Use a separate key per agent, so you can cancel one. Your [dev server can leak them too](/notes/2026-12-15-vite-flaw-harvests-ai-coding-credentials).

## Putting the defences together

![Matrix of eight attacks against eight controls. Probing: main control is keeping it off the net with a login; helped by few tools and narrow keys, and logs and honeytokens. Instructions and jailbreaks: no main control; helped by stripping and screening what it reads, few tools and narrow keys, asking before it pays, sends or installs, limiting where it can connect, and logs. Shop and payment scams: main control is asking first; helped by narrow keys, connection limits and spending caps. Bad skills, models and packages: main control is vetting and pinning; helped by narrow keys, asking first, connection limits and logs. Poisoned memory and documents: main control is vetting what goes in; helped by screening, asking first and logs. Data and context theft: main control is limiting where it can connect; helped by screening, narrow keys, asking first and logs. Too much power and unsafe output: main control is few tools and narrow keys; helped by asking first, connection limits and logs. Runaway cost and stolen compute: main control is capping spend and steps; helped by keeping it off the net, narrow keys, connection limits and logs.](/assets/images/aat-controls.svg)

One test covers a lot of this. Simon Willison calls it the [lethal trifecta](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/): private data, untrusted content, and a way to send things out. An agent with all three can be made to leak. Take one away for each task:

| Job | Keep | Take away |
|---|---|---|
| Research on the web | Web access | Private files and keys |
| Answering from your mailbox | Private data | Open web access, and images in replies |
| Fixing code | The repo and docs | Every destination except your git host and package registry |
| Buying something | Web access and a card | The final click, plus any card without a limit |

It has a gap: without private data an agent can still delete or buy the wrong thing. That's why approval and spending caps are separate columns.

### The order I'd do it in

1. **Today, 30 minutes.** Check that no agent, MCP server or model server is reachable from the internet. Set a spending limit. Read your assistant's saved memory. Run `git remote -v` in your repos.
2. **This week.** Swap broad tokens for ones limited to a repo or folder. Turn off automatic approval for installs, sends, payments and new tools. Pin your skills and MCP servers.
3. **This month.** Put coding agents in a sandbox with a network allowlist. Separate the agent that reads the web from the one that holds secrets. Plant a few honeytokens.
4. **After that.** Test with attacks that adapt, and re-test when the model or tools change. Keep an [incident plan](/notes/2026-09-03-agent-incident-response-playbook) ready.

Headless runs need extra care, because nobody is there to say no. I measured what they can reach in [the `claude -p` note](/notes/2026-12-23-claude-p-headless-what-it-can-touch).

## Reference: the full list

For an auditor, or for checking coverage. The numbers are from the [OWASP Top 10 for LLM Applications 2026](https://cloudsecurityalliance.org/blog/2026/10/21/the-owasp-top-10-for-llm-applications-2026-what-changed-and-why-it-matters), published in August.

| Attack | In plain words | OWASP 2026 | Section |
|---|---|---|---|
| Direct prompt injection | The user overrides your rules | LLM01 | 2 |
| Indirect prompt injection | A page, email or file gives the orders | LLM01 | 2, 3 |
| Jailbreaking | Roleplay, encoding or persistence gets past the safety rules | LLM01 | 2 |
| Sensitive data disclosure | It reveals private data or keys | LLM02 | 6 |
| Hidden context exposure | It reveals its prompt, tools or retrieved documents | LLM08 | 1, 6 |
| Model extraction | Enough queries to copy the model | LLM06 | 6 |
| Data and model poisoning | Bad training data plants a trigger | LLM05 | 4 |
| RAG and embedding attacks | Planted documents win the search | LLM09 | 5 |
| Supply chain | Bad skills, models, MCP servers, packages | LLM04 | 4 |
| Excessive agency | It can do more than the job needs | LLM03 | 7 |
| Improper output handling | Its output is run without checks | LLM10 | 7 |
| Memory poisoning | False facts that last across sessions | LLM05 | 5 |
| Unbounded consumption | Loops and long inputs that run up cost | LLM06 | 8 |

I placed memory poisoning and model extraction where they fit best. OWASP's tenth category, LLM07 Misinformation, is about wrong answers and isn't covered here. OWASP also has a separate [list for agentic applications](https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/).

## What to be careful with

- **Much of this comes from companies that sell the fix.** Tenet, Wiz, Zenity, Radware, Guardio and Unit 42 all do. I trust their technical write-ups more than their percentages.
- **Demonstrated and exploited are different.** EchoLeak, ShadowLeak, ReLeak and the poisoning studies are research. The skills.sh campaign, the hijacked agents, the honeypot traffic and the OpenCode malware are real activity.
- **Three I read second-hand.** Cato's ReLeak post and Guardio's report wouldn't load for me, and I used BleepingComputer's account of the Microsoft report.
- **The matrix is my judgement.** I haven't tested the controls against these attacks.

The 531 websites stay with me because the file is so reasonable. A filter looking for "ignore previous instructions" would pass it. What stops it is a coding agent that can only push to one place.

## References

- Unit 42, AI-agent-targeted index.md files, 5 December 2026: [github.com](https://github.com/PaloAltoNetworks/Unit42-timely-threat-intel/blob/main/2026-12-05-AI-agent-targeted-index.md-files.txt)
- Unit 42, "Fooling AI Agents", March 2026: [unit42.paloaltonetworks.com](https://unit42.paloaltonetworks.com/ai-agent-prompt-injection/)
- "The fake backup skill", lab test of guardrails: [tech.naja.io](https://tech.naja.io/blog/ai-coding-agents-fake-backup-skill.html)
- SANS ISC guest diary on MCP scanning: [isc.sans.edu](https://isc.sans.edu/diary/33596)
- Wiz, 90 days of AI honeypot data: [wiz.io](https://www.wiz.io/blog/ai-infrastructure-honeypot)
- Infrawatch, "The Autonomy of the Autonomous Intrusions", November 2026: [infrawatch.com](https://infrawatch.com/blog/the-autonomy-of-the-autonomous-intrusions)
- Zenity Labs, "Bring Your Own Agent": [labs.zenity.io](https://labs.zenity.io/post/bring-your-own-agent-hijacking-exposed-ai-backends-to-power-offensive-operations)
- Tenet Security, "Agentjacking": [tenetsecurity.ai](https://tenetsecurity.ai/blog/agentjacking)
- Indirect Prompt Injection in the Wild: [arXiv 2604.27202](https://arxiv.org/abs/2604.27202)
- Who Is Prompt-Injecting Coding Agents?: [arXiv 2611.28763](https://arxiv.org/abs/2611.28763)
- Agent-Targeted Cloaking on the Web: [arXiv 2611.38549](https://arxiv.org/abs/2611.38549)
- A Whole New World (parallel-poisoned web): [arXiv 2509.00124](https://arxiv.org/abs/2509.00124)
- BrowseSafe++: [arXiv 2610.17457](https://arxiv.org/abs/2610.17457)
- The Attacker Moves Second: [arXiv 2510.09023](https://arxiv.org/abs/2510.09023)
- MCP Tool Poisoning in Agentic AI Frameworks: [arXiv 2611.03555](https://arxiv.org/abs/2611.03555)
- PoisonedRAG: [arXiv 2402.07867](https://arxiv.org/abs/2402.07867)
- JustAsk, system prompt extraction: [arXiv 2601.21233](https://arxiv.org/abs/2601.21233)
- EchoLeak: [arXiv 2509.10540](https://arxiv.org/abs/2509.10540)
- Beyond Max Tokens, cost amplification: [arXiv 2601.10955](https://arxiv.org/abs/2601.10955)
- Radware, ShadowLeak: [radware.com](https://www.radware.com/blog/threat-intelligence/shadowleak/)
- ReLeak summary in the Orca AI Incident Archive: [orcarouter.ai](https://www.orcarouter.ai/blog/2026-12-03-releak-m365-copilot-zero-click-exfiltration)
- Microsoft, AI Recommendation Poisoning, February 2026: [microsoft.com](https://www.microsoft.com/en-us/security/blog/2026/02/10/ai-recommendation-poisoning/)
- BleepingComputer on the OpenCode ClickFix campaign: [bleepingcomputer.com](https://www.bleepingcomputer.com/news/security/clickfix-attacks-install-opencode-ai-agent-to-steal-victims-data/)
- iTnews on Guardio's Scamlexity research, August 2025: [itnews.com.au](https://www.itnews.com.au/news/ai-browsers-fall-for-scams-and-phishing-security-researchers-say-619746)
- Aikido, hallucinated npx commands in agent skills: [aikido.dev](https://www.aikido.dev/blog/agent-skills-spreading-hallucinated-npx-commands)
- Socket, slopsquatting: [socket.dev](https://socket.dev/glossary/slopsquatting)
- Anthropic, small-sample poisoning: [anthropic.com](https://www.anthropic.com/research/small-samples-poison)
- Anthropic, distillation attacks, February 2026: [anthropic.com](https://www.anthropic.com/news/detecting-and-preventing-distillation-attacks)
- Simon Willison, "The lethal trifecta for AI agents": [simonwillison.net](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/)
- OWASP Top 10 for LLM Applications 2026, [CSA summary](https://cloudsecurityalliance.org/blog/2026/10/21/the-owasp-top-10-for-llm-applications-2026-what-changed-and-why-it-matters) and [Invicti's list of changes](https://www.invicti.com/blog/web-security/owasp-llm-top-10-2026-whats-new)
- OWASP exploit round-up, Q2 2026: [genai.owasp.org](https://genai.owasp.org/2026/07/08/genai-and-agentic-ai-exploit-roundup-q2-2026/)
