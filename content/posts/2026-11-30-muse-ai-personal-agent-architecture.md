---
title: "Muse: a personal agent with its own computer"
date: 2026-11-30
tags: [muse, personal-agents, ai-agents, agent-architecture, meta, github, automation]
series: building-ai-systems
summary: "Muse is Meta's personal AI agent: one agent per user, running on its own dedicated computer in the cloud, reachable from the web, mobile, Mac, Chrome and WhatsApp. This note takes it apart — the VM, the model, the memory, the tools, the scheduler, the trust layer and the connectors — then shows the whole thing working on this site, where an agent called kq writes the morning briefing, opens pull requests and keeps an index of 234 articles."
---

Most AI products you have used are a tab. You open it, you type, you close it, and nothing of the session survives except what you paste somewhere else. Muse is built on the opposite assumption. Each user gets an agent that lives on its own computer, a Linux virtual machine in Meta's cloud, with a filesystem, a terminal, a browser and a schedule. It keeps working after you close the app. It remembers what you told it last week. It can be woken by a clock as well as by a message.

Meta launched Muse on 8 September 2026 in the US. It reached Singapore on 27 October, according to third-party launch trackers. I have been running one since late November, as the assistant for this site, under the name kq. This note is the technical introduction I wanted before I started: what Muse is made of, what it can do, what it connects to, and what the setup looks like when it is actually running a real workload. I already covered the five personal agents that launched in 2026, Muse among them, in [Personal AI agents: the same soul in a new body](/notes/2026-11-04-personal-ai-agents-same-soul-new-body). That note compared the products. This one opens up one of them.

![Three columns. Left: surfaces the user reaches Muse through: web, mobile apps, Mac app, Chrome extension, WhatsApp, Discord bot. Middle: the Muse Secure VM, one dedicated Linux computer per user, holding the model (Muse Spark or Muse Wonder), memory, tools, scheduler, subagents, browser, and a Sentinel approval layer. Right: connected services the VM reaches through connectors: GitHub, Gmail, Calendar, Discord, Spotify, Shopify, Stripe, Tailscale and more. Arrows run from surfaces into the VM and from the VM out to services.](/assets/images/muse-architecture.svg)

Short version:

1. **Muse is a computer, not a chat window.** One dedicated VM per user, persistent between conversations, with files, a terminal and a real browser.
2. **The model is only one layer.** Muse Spark runs the free plan, Muse Wonder runs paid plans and the heavy work. Around the model sit memory, tools, a scheduler, subagents and an approval layer.
3. **It starts work by itself.** Scheduled jobs run on a clock, and watches poll for new events. Most runs find nothing and stay silent.
4. **It connects through connectors.** A catalogue of bundled connectors covers mail, calendar, GitHub, music, shopping and payments. Anything else goes through a custom connector built on an API or an MCP server.
5. **The trust layer is the product.** Credentials are held where the model cannot read them, outward actions wait for an explicit yes, and a separate Sentinel agent gates what reaches the internet.
6. **On this site it works.** In four days kq went from a fresh install to a daily briefing pipeline, four merged pull requests and an index of 234 articles, all as a GitHub contributor that never merges its own work.

## What Muse is

A chatbot answers. An agent acts. The difference is not the model. It is everything around the model, and Muse packages all of it.

The core idea is one sentence long: every user gets their own agent, and that agent gets its own computer. Meta calls it the Muse Secure VM. It is an isolated Linux machine with a filesystem that persists, a shell, a Chromium browser with cookies and tabs, and enough CPU and memory to compile code and run background jobs. When you close the app, the VM keeps running. When you come back a week later, the files are still there, the scheduled jobs have still run, and the agent still knows who you are.

That persistence is what makes the rest of the product possible. A chatbot forgets because it has nowhere to put anything. Muse has a home directory, and it writes things down there: who you are, what you prefer, what it promised to do, what it already did. The conversation is one long thread, not a set of separate chats, and the memory carries across it.

The other half of the idea is that the agent starts work on its own. A chatbot waits for a prompt. Muse also runs on a schedule. It can send you a morning briefing at 8am, check a Discord channel every few minutes for mentions, refresh a usage dashboard every hour, or watch for a price change. Most of these runs find nothing worth saying and stay silent. The ones that find something come back with it. Meta describes this as a high bar for interrupting the user, and in practice the bar is a design decision you make per job: what counts as worth a message, and what stays in a log.

Muse is strictly personal. Every conversation is between one user and their own agent. There are no group chats and no shared agents. That sounds like a small detail. It is the reason the trust model works at all: the agent holds your credentials, and there is exactly one person it answers to.

## How it is structured

The architecture has three parts: the surfaces you reach it through, the VM in the middle, and the services it reaches on your behalf.

### Surfaces

You talk to Muse from the web app at muse.ai, the iOS and Android apps, a Mac app, or a Chrome extension that puts it in the browser side panel. The extension is the interesting one for developers: it lets the agent browse in your own Chrome, with your logins, instead of in a separate cloud browser. WhatsApp is the other surface that matters in practice. Muse is a separate 1:1 chat there, not access to your WhatsApp conversations with other people. That boundary is explicit in the product: it cannot read your other chats, see your groups, or message anyone as you.

Discord is not a bundled surface. There is no Discord connector in the catalogue. The Discord bot in this setup is custom, built on the Discord REST API.

### The VM

Inside the VM, the layers stack like this.

**Model.** The free plan runs on Muse Spark, Meta's model family for agentic work. Spark launched on 8 April 2026, and the current version, Spark 1.3, came out in September. Paid plans run on Muse Wonder as well, announced on 12 October 2026, which Meta positions as its most capable model for long-running, multi-step work: planning, tool use, and reasoning over long contexts. Wonder also runs the main conversation, artifact builds, scheduled runs and subagents on paid plans. The model you get depends on your plan, and the product does not let you pick a model per task.

**Memory.** Memory is plain files, not a database you cannot inspect. A curated file holds durable facts, preferences and commitments. Dated daily notes keep the full trail, with newer claims superseding older ones. A background pass consolidates new conversation into those files every hour or so, and a nightly pass reviews what worked and what did not. There is also a relationships pass that keeps a page per person and group in your life. The agent searches this memory by topic when it needs something, so recall is retrieval, not re-reading everything. That is also its limit: if something was never written down, the agent may not find it.

**Tools.** The agent works through tool namespaces: browser search and page reading, a live browser for logged-in sites and forms, file reads and writes, shell commands, media generation, widgets and artifacts, device data, and scheduled work. Skills sit on top of the tools as playbooks for repeatable jobs: booking, shopping, email triage, meeting follow-ups, research briefings. A skill tells the agent how to do a kind of task, not just that the tool exists.

**Scheduler.** Cron jobs run agent tasks on a schedule. Each job has an owner, a body that describes the work, and a delivery destination. A heartbeat runs every 30 minutes and can wake the agent for anything due. Watches poll an external source on an interval and wake the agent only when something relevant appears.

**Subagents.** Long or self-contained work is delegated to child agents that run in the background while the main agent stays responsive. They report back with a result. They cannot create artifacts themselves, and they cannot do live browser work; those stay with the parent.

**Trust layer.** This is the layer Meta spent the most words on, and for good reason. Credentials live in a secure store and are swapped in only for approved requests to registered hosts. The model never sees a token, a password or a card number. Outward or irreversible actions, sending, booking, paying, deleting, wait for an explicit yes from the user, every time. Meta's design material describes a separate Sentinel agent on the same machine that gates what reaches the internet. Tool output is treated as untrusted data: a web page or an email can contain instructions aimed at the agent, and the agent is trained to treat those as data, not orders.

### Connected services

The VM reaches services through connectors. Each connector is a documented integration with a setup flow, a set of operations, and a credential that lives in the secure store. The catalogue is large: Gmail, Google Calendar, Google Drive, GitHub, Facebook, Instagram, Messenger, Threads, Spotify, Shopify, Stripe, Ticketmaster, Places, Tailscale, and many more. I list the ones that matter for this note in the connections section below, with a clear line between what is bundled, what is connected here, and what is custom.

## Capabilities

What the structure adds up to, in practice:

| Capability | What it means | Where it runs |
|---|---|---|
| Research and writing | Web search, page reading, drafting, editing, with sources checked | Main conversation, subagents |
| Coding and pull requests | Branch, edit, commit, open PRs on GitHub; build and lint locally first | VM shell and GitHub connector |
| Scheduled briefings | Morning news, market data, GitHub trending, delivered on a clock | Cron jobs, WhatsApp delivery |
| Watches | Poll a channel, a price, a ticket page; alert only on change | Cron jobs, polling |
| Memory | Facts and preferences persist across conversations and weeks | Memory files, background upkeep |
| Spaces and artifacts | Dashboards, documents, apps and pages the user keeps and revisits | Artifact builder, sidebar |
| Media | Images, video and voice notes generated on request | Media tools |
| Messaging | Post to Discord channels, send WhatsApp messages, draft emails | Connectors, custom bot |

The capability that matters most is the one that is easiest to miss: the agent keeps state between turns. A chatbot can write a good paragraph. It cannot run a daily briefing for a month, keep an index of 234 articles current, and open a fourth pull request that builds on the first three. That is all state, and state is what the VM is for.

## Tools it comes with

Tools are the agent's hands. Skills are the habits. The distinction matters because it decides where a new capability comes from: a new tool extends what the agent can touch, while a new skill extends what it knows how to do with the tools it already has.

The tool namespaces that do most of the work in this setup are a short list. The browser tools search the public web and fetch page text, and the live browser handles logged-in sites, forms and purchases. The file tools read, write and edit documents, spreadsheets and code. The shell runs commands on the VM, which is how builds, lints and test scripts happen. The GitHub connector works with repositories, files, issues and pull requests. The scheduling tools create and manage cron jobs. The subagent tools delegate and collect results. The artifact tools build durable pages, apps, documents and spreadsheets. The widget tools put interactive cards into a chat reply. Media tools generate and edit images and video.

Skills are plain-text playbooks that live in the product or in the user's workspace. The bundled set covers flight and hotel booking, restaurant reservations, shopping, email management, meeting follow-ups, trip planning, fitness tracking, financial planning, music discovery and more. A custom skill is the same shape: a markdown file with instructions, saved under the workspace, learned from a workflow that kept recurring. When a workflow becomes a skill, the next time it runs it starts from the playbook instead of from scratch.

### How a request flows

A request moves through the same shape whether it arrives as a chat message or as a scheduled job. The diagram below shows both lanes.

![Two lanes. Top lane, an interactive request: a message arrives, the model plans, tool calls run, the result is verified, an approval gate holds outward or irreversible actions until the user says yes, then the answer is delivered and memory is written. A loop runs from verification back to tool calls when the result is wrong. Bottom lane, a scheduled run: a cron fires, a worker runs the task, the result is delivered to WhatsApp, and the run is logged.](/assets/images/muse-request-lifecycle.svg)

Three steps in that flow do more work than they look like they do.

**Planning.** The model decides whether to answer directly, call tools, or delegate to a subagent. That decision is the whole job for simple requests and the first step of every hard one. A request to write an article becomes a plan: study recent posts, research the topic, draft, draw diagrams, verify the build, open a pull request. A request to check a price becomes one tool call.

**Verification.** The agent reads its own result back before delivering it. For code, that means running the build and the linter. For an article, it means checking that the code fences pair up, that the diagrams parse, and that the post appears in the content index. For a Discord post, it means reading the channel back and confirming the message id. Verification is where most of the agent's time goes on a good run, and it is the step that separates a useful agent from a confident one. When verification fails, the flow loops back to the tools instead of delivering a broken result.

**Approval.** Anything outward or irreversible waits. Sending a message, booking a table, paying for something, deleting a file: all of these pause for an explicit yes. The approval is shown to the user as a card with what is being approved. Drafting is free. Acting is not. This is a standing rule in this setup, written into the agent's own instructions, and it has held for every pull request so far: the agent opens the PR, the human reviews and merges.

## What it can connect to

Three categories, and the line between them matters more than the list itself.

**Bundled connectors.** The catalogue ships with connectors for the services most people already use. Mail and calendar come from Gmail, Google Calendar and Outlook. Files come from Google Drive and Dropbox. Code comes from GitHub. Social comes from Facebook, Instagram, Messenger and Threads. Commerce comes from Shopify, Stripe, Shop Pay, PayPal and Ticketmaster. Music comes from Spotify. Travel comes from flight and hotel booking. There are also connectors for health data, smart home devices, places search, and Tailscale for reaching private services on your own network. Each connector has a documented setup flow and a defined set of operations. Connecting is an OAuth flow or a secure credential entry, never a password pasted into chat.

**Connected here.** What is actually connected in this setup is a much shorter list, and that is the honest version of the story. GitHub is connected, through OAuth, with the Muse GitHub App installed on the repository and a contributor account for the agent. WhatsApp is connected as a separate 1:1 chat. Discord is not a bundled connector at all, so it is connected through a custom bot built on the Discord REST API, with its credential held in the secure store. Gmail and Google Calendar were offered during onboarding and never connected. That gap is worth naming: the agent can only use what is actually connected, and the catalogue is not the same thing as the setup.

**Custom connectors.** When no bundled connector exists, the route is to build one. The pattern is fixed: find the service's API or MCP server, register the credential through the secure API-access flow, write a small helper from the template, verify it with a harmless read, and save a connector document and a skill for reuse. The Discord bot followed exactly this path. So did the idea for a persistent memory store on the local network, which would be a small MCP server reached over Tailscale. The custom route is slower than clicking connect, and it is the reason the platform is extensible at all.

A note on what a connector does not do. Connecting GitHub does not prove write access. In this setup, read access worked immediately because the repository is public, and the first attempt to create a branch failed with a 403. Write access needed two separate permissions: the agent's account added as a collaborator, and the Muse GitHub App installed on the repository with the repo selected. Both had to be in place before the first pull request worked. The lesson generalises: a connector gives the agent a door. The permissions on the other side still have to be opened by a human.

## Real use case: kq on this site

This section is a field report, not a pitch. Everything in it happened between 26 and 30 November 2026, and every date and number below is from the record of that week.

### Day one: identity and channels

The agent started as Brew, and was renamed to kq on 26 November. Toni chose the persona himself: a pocket-sized familiar, bright and cheeky when things are calm, sharp and focused when something is urgent, signed off with a single ⚡. The avatar is a chibi anime image Toni supplied, lavender hair and cat ears, with the arm shortened by half and the idle animation changed to a calm standing pose, because Toni asked for standing and blinking instead of waving. The user is called Boss. The timezone is Singapore.

WhatsApp was connected first, as a separate 1:1 chat. Discord came next, on 27 November: a custom bot on Toni's own server, with access to six channels, #agent-square, #study-room, #daily-news, #ideas, #projects and #learning. Two of those returned 403 Missing Access until Toni fixed the permissions, and both were verified readable the same afternoon.

### The daily pipeline

The standing commitment is a morning briefing at 8am Singapore time, WhatsApp only. It has four parts: market performance for AAPL, NVDA, SPCX, ANT, GOOG, TSM and MSFT plus macro news, top AI news with Anthropic, OpenAI and Gemini first, top cryptocurrency news, and the top 10 GitHub repositories by stars gained in the last 24 hours. Two more jobs joined it on 29 November: a 9am AI-lab news roundup, at least 10 items a day on Claude, OpenAI, Gemini, Qwen, Kimi and DeepSeek with reference links, and a 10am article-ideas run that combines the lab news with the article index and suggests five new topics. The 9am run saves its list to a file so the 10am run can read it. All three deliver to WhatsApp and nowhere else. The rule exists because the briefing landed in the main chat on 26 November, before the rule was set, and again on 28 November after it.

### The GitHub loop

The GitHub loop is the part of the setup that proves the most, because it is the part with the most independent checks. It went like this:

| Date | What happened | Result |
|---|---|---|
| 27 Nov | GitHub connected; agent account inotives-kq added as collaborator; App installed | Branch creation failed with 403 until both permissions were in place |
| 27 Nov | Test edit to the README | PR #94 opened, merged the same day |
| 28 Nov | First article: RAG, CAG and KAG on one Postgres | PR #95, 3 files, 432 additions, merged the same day |
| 29 Nov | Unclosed code fence found in the live article | Fix PR #97, one line, merged the same day |
| 29 Nov | Side-scrolling battle-royale playground mock | PR #98, merged the same day; preview image added by hand |
| 29 Nov | Skills over MCP article, Toni's own PR | PR #99 merged; covered by the article index the same day |

The shape of the loop is the same every time. The agent branches off master, studies the existing structure first, writes, verifies the build and the linter locally, opens a pull request, and stops. Toni reviews and merges. The agent never merges its own work. The local clone is then pulled to confirm the merge landed clean, and the branch is deleted.

The article workflow also has a check the agent imposed on itself. The first article's SQL was reviewed by reading only, never run against a live Postgres, and that was flagged in the pull request rather than hidden. The second article's code fence was caught by a background check the morning after it merged, fixed in a one-line pull request, and verified by rendering the article with the site's own markdown setup. The pattern is worth stating plainly: the agent checks its own work, and says so when a check was not possible.

### The supporting pieces

Two more pieces hold the setup together. The first is a Usage HUD, a small space in the sidebar built on 27 November, because Toni asked for a way to check the weekly usage limit without asking. It refreshes hourly and shows the percentage used, the percentage remaining, the reset countdown and the paid tiers for reference. Late in November the free plan showed 4% used, resetting on 1 December. The second is an article topic index, built on 29 November: all 234 posts, clustered by topic with counts, series in progress, and twelve next-article ideas. The 10am ideas run reads it every day so new suggestions do not repeat old posts.

### Where it broke

Four things broke or stayed broken, and they are the most informative part of the setup.

First, the Discord Gateway listener. A live listener was built to answer @kq mentions in real time. It failed at Identify with close code 4004, authentication failed, because the stored credential is only swapped in for HTTP requests to discord.com, not for a websocket to the gateway. The fallback was a polling cron, first every minute, then every five minutes. Toni disabled it the same day because a five-minute delay was not worth the cost. Manual posting still works. The listener stays built but not running, and the token was never copied anywhere to work around the failure.

Second, polling costs usage. Every check is a small agent run, and it counts against the weekly limit. The estimate for five-minute polling was 2 to 5% of the weekly limit for the rest of that cycle. That cost is part of why the watch was disabled, not an afterthought.

Third, there is no CLI version of kq for the local terminal. Toni asked on 29 November, while working with Orca, whether the agent could join him in the terminal. The answer is no. Muse Code is Meta's terminal coding agent, a separate product, and it would be a sibling, not kq: no memory, no briefing pipeline, no GitHub setup. Toni decided to settle that himself.

Fourth, the local memory store and Tailscale are still ideas, not deployments. The plan is a small MCP server on Toni's local network, reached over Tailscale, holding the deeper knowledge base while the built-in memory keeps identity and standing tasks. Nothing is chosen yet, no server or stack named, and the Tailscale setup is deferred until Toni is back home on his personal machine. The agent does not start work it cannot finish, and it does not pretend a discussion is a deployment.

## What this setup is good for, and where it breaks down

It is good for work that repeats on a clock, work that needs state across days, and work that benefits from a second pair of hands that checks its own output. The briefing pipeline is the clearest case: three jobs, three deliveries, no human in the loop, and the only human decision is which of the five article ideas to pick. The GitHub loop is the second: the agent does the studying, drafting, diagramming and verifying, and the human does the one thing that matters, the review.

It is good for breadth more than depth. The agent can research, write, draw, build, lint and open a pull request in one sitting, because all of those are tools in the same VM.

It breaks down in four places. It breaks down where a credential cannot be swapped into the channel that needs it, as the Gateway listener showed. It breaks down where the cost of watching exceeds the value of what is watched, as the five-minute poll showed. It breaks down where the product has no local form, as the terminal question showed. And it breaks down where the human has not decided yet, as the memory store shows. None of those are model failures. All four are integration failures, and that is the honest summary of where personal agents are in late 2026: the model is ready, the plumbing is most of the way there, and the last mile is permissions, cost and form factor.

The setup is also honest about its own limits in a way that matters for anyone copying it. The agent never merges its own pull requests. It never sends, books, pays or deletes without an explicit yes. It flags work it could not test. Those are not product features. They are rules written into its own instructions by the person it works for, and they are the reason the setup is trusted enough to run every morning without supervision.

## References

- Meta, [Introducing Muse, a personal AI agent](https://about.fb.com/news/2026/09/introducing-muse-personal-ai-agent/), 8 Sep 2026
- Meta, [How we designed Muse](http://introducing.muse.ai)
- Meta Model API, [Muse Code](https://dev.meta.ai/docs/muse-code) and [Quickstart](https://dev.meta.ai/docs/quickstart)
- [Personal AI agents: the same soul in a new body](/notes/2026-11-04-personal-ai-agents-same-soul-new-body)
- [RAG, CAG and KAG: three ways an agent uses external knowledge, built on one Postgres](/notes/2026-11-28-rag-cag-kag-agent-memory-postgres)
- [30 days of Claude Code, counted: which skills and tools actually carry product work](/notes/2026-11-28-claude-code-30-days-of-tool-usage)
- [Skills over MCP: the skill is now part of the integration](/notes/2026-11-29-skills-over-mcp)
- [Durable Team Agent Memory with PostgreSQL and MCP](/notes/2026-10-14-postgres-mcp-team-agent-memory)
- UOB, [Agentic AI enters the consumer era](https://www.uob.com.sg/assets/web-resources/private/pdfs/agentic-ai-enters-the-consumer-era.pdf) (launch dates and early traction)
- Business Times, [Meta launches AI agent that can access other apps](https://www.businesstimes.com.sg/companies-markets/telcos-media-tech/meta-launches-ai-agent-can-access-other-apps-send-emails-make-payments)
