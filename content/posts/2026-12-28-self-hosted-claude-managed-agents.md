---
title: "The harness moved in, the model stayed out: Claude Managed Agents inside your perimeter"
date: 2026-12-28
tags: [anthropic, claude, managed-agents, ai-agents, ai-security, ai-governance, self-hosting, data-sovereignty]
series: building-ai-systems
summary: "You can now run Anthropic's whole agent service on your own servers: the loop, the sandboxes, the credentials and the session history. The model still runs elsewhere, and every call sends it the conversation so far. I read the docs and the licence to see what really stays inside, what a pause doesn't stop, and what to ask before joining the private beta."
---

Say you host an AI agent on your own servers. The database is yours, and so are the sandboxes and the logs. The agent opens a customer file to fix a bug. Where is that file now?

It's in your database, and it has also gone to whoever runs the model. It will go again on the next call.

That's the catch in self-hosted Claude Managed Agents. Anthropic opened it as a [private beta on 12 November](https://claude.com/resources/articles/self-hosted-claude-managed-agents), and [Agent Log's write-up](https://theagentlog.com/updates/2026-12-18-claude-managed-agents-self-hosted/) this week says "only model calls leave". That's nearly right. The question is what's in them.

Short version:

1. **You run everything except the model.** The agent loop, sandboxes, credentials and session history are on your side.
2. **The conversation still leaves**, a bit more of it on each call.
3. **You control what an agent can reach.** You also own the clean-up, and some work can carry on after you press pause.
4. **Read the licence.** It gives you 8 hours to roll back a version Anthropic says is risky.
5. **Most teams need less than this.** Hosting only the sandboxes may be enough.

I haven't run it, because the download needs approval from Anthropic. This comes from the public docs and the licence. Claude also helped me research and draft it, and it's Anthropic's product, so check the links.

## What moved inside

An agent has two halves. The model decides what to do next. The **harness** is everything around it: the loop that calls the model, runs the tools, keeps the history and holds the passwords.

Earlier this month I wrote about [Claude moving into customers' data centres](/notes/2026-12-03-claude-on-prem-aws-ai-factories) through AWS AI Factories. That moved the model. This moves the harness.

![Five ways to run Claude agents. Hosted Managed Agents: Anthropic runs the tools, agent loop, session history and model. Self-hosted sandboxes: you run the tools, Anthropic the rest. Self-hosted Managed Agents: you run the tools, loop and history, and choose the model provider. Managed Agents on Bedrock: you run the tools, AWS runs the loop, history and model. Claude in an AWS AI Factory: AWS runs the model on your site, and tools, loop and history are not included.](/assets/images/cma-who-runs.svg)

In practice you run a server, a PostgreSQL database, and workers that run the agent's commands in sandboxes. Anthropic says it has "no remote access to the server or its log", and it holds none of the credentials the server accepts.

That's a real gain. When Anthropic hosts the service, it keeps your session transcripts until you delete them, even if you host the sandboxes. Here they're in your own database.

## What still leaves

![Inside your network: your apps call the server; the server runs the agent loop, holds the model credential and stores agents, sessions, history and by default secrets in the database; sandboxes take work from the server and run shell and file tools. Three things cross out. The server sends the model provider the whole conversation so far, with tool inputs and results, on every model call. The server also reaches the services you allow, such as MCP servers, Git hosts, sign-in and monitoring. The sandboxes reach whatever your firewall or the egress gateway allows.](/assets/images/cma-perimeter.svg)

The orange arrow is the one to think about. The model remembers nothing between calls, so the server sends the conversation again each time. That includes whatever the tools returned.

![Example of four model calls. Call 1 sends the task. Call 2 sends the task and a source file. Call 3 sends the task, the source file and a build log. Call 4 sends the task, the source file, the build log and rows from a database query. Everything from earlier calls is sent again.](/assets/images/cma-calls.svg)

So if a rule says "customer data can't leave our network", this doesn't meet it. If the rule says "we must hold the records", it does.

You choose where those calls go: Anthropic, Amazon Bedrock, Google Cloud, Microsoft Foundry or your own gateway. Three details matter here:

- **Foundry doesn't take Anthropic out of the picture.** The docs say Anthropic "still operates the model and processes the calls".
- **Bedrock defaults to US routing.** The server puts `us.anthropic.` before each model name, which picks a US cross-region profile. If you need another region, change it before the first session.
- **Zero data retention depends on the model.** An existing zero-retention deal with Anthropic covers these calls, but Opus 5.6 and the Fable models need 30-day retention unless your organisation qualifies for an exception. On Bedrock and Google Cloud, that retained data stays with the cloud provider.

## You own the blast radius

On Christmas Day I asked [who revokes Claude's saved logins](/notes/2026-12-25-claude-saved-logins-who-revokes-them). For self-hosted agents the answer is simple: you do, all of it.

There's a pause button for each agent, which is more than many homemade setups have. The docs are honest about its limits:

![What can continue after pausing an agent. Git transfers: about 10 seconds. Running commands: about 30 seconds, usually. The gateway adding credentials: 1 minute. Gateway connections: 2 minutes. Memory store writes: up to 1 hour. No time limit given: tool calls already sent to other systems, background processes until the sandbox ends, and sessions where the agent works as a subagent.](/assets/images/cma-pause.svg)

If you think a sandbox has been taken over, pausing isn't enough. You have to pause the agent and then kill the sandbox yourself. I'd write those commands down and practise them before giving an agent anything important.

Some defaults are worth checking on day one too:

- **Secrets go in the database** unless you connect a secret manager.
- **The egress gateway is off.** It's the part that keeps real keys out of the sandbox and limits which sites commands can reach.
- **Single sign-on is off**, so one server key can do everything.
- **Agents can run scripts inside the server.** Anthropic's pitch is that the "brain" and the "hands" are kept apart. With dynamic workflows, scripts the agent writes run in the server's own process. An interpreter blocks files, network and credentials, but the docs say there's "no sandbox around the interpreter". It's on by default, and you can turn it off.

## The licence has deadlines

Read [the licence](https://www.anthropic.com/legal/self-hosted-managed-agents-license) before you ask for a demo. It says things the announcement doesn't.

![Deadlines in the licence. 8 hours: turn off or roll back if Anthropic says a feature or version is a risk. 1 business day: install a safety update in every deployment. 48 hours: report an agent incident after confirming it, by thresholds agreed with Anthropic. 30 days: install other updates with commercially reasonable efforts. 90 days: notice to end the licence, either side, for any reason.](/assets/images/cma-licence.svg)

Those are fair things to want for software that runs agents. But if your company needs a week of approvals to change production, you can't meet them. A normal upgrade also needs a maintenance window, because the server goes down while you switch.

Another clause says the software "may send observability signals" to Anthropic, and you may not block or alter them. The docs list every connection the server makes, and I found no separate reporting channel there. What they do describe is a label and version number on model calls, which Anthropic can count. Ask whether that's all the clause covers, today and after updates.

The software comes "as is", with Anthropic's liability capped at US$100,000. I'm not a lawyer, and your contract may differ from the public version. Get yours to read it early.

## What to ask before you sign

You can't just download the beta and try it, so start with questions.

**Credentials**

- Which secret manager will hold the agents' keys, and who can read it? One identity reads everything under its prefix.
- What happens if a tool prints a secret? Vault secrets aren't removed from tool results, so one could end up in the history, the backups and the next model call.
- Can we rotate every key in an hour? Have we tried?

**Session history**

- How long do we keep it? Sessions stay until you delete them, and backups keep their own copies.
- Who can read it? A worker's environment key can read events in every session in that environment.
- Do trusted and untrusted jobs share a server? The docs say each trust level needs its own deployment.

**What leaves**

- Which provider gets the calls, in which region, and how long do they keep them?
- Does our firewall log show only the hosts we expect? The docs list them, so you can compare.
- Do we want risk detection? It can catch misbehaving agents, but it sends the session content to your model provider again for review.

**Stopping and leaving**

- Who can pause an agent at 3am, and who kills the sandbox?
- Can we meet the 8-hour and one-day deadlines?
- What's the plan if the licence ends? You get up to 90 days to move off after that, unless it ended because you broke it.

If I could ask only one, it would be this: "Show me everything that left the network during one session." Run a test session and compare the firewall log with the list in the docs.

## Who this helps

![Start at the top and stop at the first that is true. Prompts may not leave the building at all: Claude in an AI Factory, or your own open model. You must store the history and secrets yourself: self-hosted Managed Agents. Only the code and tools must stay with you: self-hosted sandboxes, far less to operate. You are on AWS and trust AWS to run it: Managed Agents on Bedrock, in preview. None of these: the hosted service.](/assets/images/cma-choose.svg)

It suits a company that already sends prompts to a cloud model but has to keep its own records and keys. It needs a team that can run Kubernetes and PostgreSQL, because Anthropic's quick Docker setup is for development only.

AI Factories solve the opposite problem. The prompts stay in your building, but AWS runs the hardware, and you still need a harness from somewhere.

Could you have both, with your own harness calling a model in your own building? The server can call Bedrock, or a gateway that speaks Bedrock's format, so it looks possible on paper. I found nothing from Anthropic or AWS that says it's supported. A bank should ask both of them that first.

For everyone else, I'd start with self-hosted sandboxes. Your code and tools stay on your machines, and you don't have to look after a server. Move the rest in when somebody can name the rule that requires it.

The harness is a good thing to own. It's where you decide what an agent can touch, and where you find out what it did. Just don't tell your auditor that nothing leaves.

## References

- [Operate Claude Managed Agents inside your security perimeter](https://claude.com/resources/articles/self-hosted-claude-managed-agents), Anthropic, 12 November 2026
- [Self-hosted Claude Managed Agents](https://platform.claude.com/docs/en/managed-agents/self-hosted), and the pages on [data and access](https://platform.claude.com/docs/en/managed-agents/self-hosted-data-and-access), [agent identity and credentials](https://platform.claude.com/docs/en/managed-agents/self-hosted/agent-identity), [inference providers](https://platform.claude.com/docs/en/managed-agents/self-hosted/inference-provider), [pausing an agent](https://platform.claude.com/docs/en/managed-agents/self-hosted/pause-an-agent), [dynamic workflows](https://platform.claude.com/docs/en/managed-agents/self-hosted/dynamic-workflows), [risk detection](https://platform.claude.com/docs/en/managed-agents/self-hosted/risk-detection) and [upgrades](https://platform.claude.com/docs/en/managed-agents/self-hosted/upgrade)
- [Software License Agreement: Claude Managed Agents Server](https://www.anthropic.com/legal/self-hosted-managed-agents-license), effective 21 December 2026
- [API and data retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention), for the 30-day models
- [AWS and Anthropic bring Claude on-premises via AI Factories](https://www.aboutamazon.com/news/aws/aws-anthropic-claude-on-premises-managed-agents), Amazon, 2 December 2026
- [Claude Managed Agents can now run entirely inside your own perimeter](https://theagentlog.com/updates/2026-12-18-claude-managed-agents-self-hosted/), Agent Log, 27 December 2026
- [Claude moves in: what on-prem frontier models change for regulated teams](/notes/2026-12-03-claude-on-prem-aws-ai-factories)
- [Claude can hold your logins now. Who revokes them?](/notes/2026-12-25-claude-saved-logins-who-revokes-them)
