---
title: "Gemini agent vs Claude Duet: the proactive-agent race has two runners"
date: 2026-12-15
tags: [gemini, claude-duet, google, anthropic, personal-agents, ai-agents, agent-security, human-in-the-loop]
series: building-ai-systems
summary: "Google launched its consumer Gemini agent free on 14 December in the US, Canada, Australia and South Korea, with a morning rundown across Gmail, Calendar and Drive, background errands in isolated VMs, and a Gemini Live that keeps working after you hang up. Four days earlier Claude Duet left research preview on paid plans in 150+ countries. I put the two launches side by side, compare their morning briefs, look at what each one lets the agent do without asking, and list what a personal-agent builder should take from each. Neither vendor publishes how often its agent asks for approval, and that number matters more than the price."
---

On Monday 14 December Google shipped the new Gemini agent. It is free, it lives in an Agent tab in the Gemini app, and it is rolling out in the US, Canada, Australia and South Korea, with more countries "early next year". The same day Gemini Live got agent features: you give it a job by voice, hang up, lock your phone, and it finishes the work across Gmail, Calendar, Drive, Docs, Sheets and the web, then sends a notification.

That was four days after Anthropic took [Claude Duet out of research preview](/notes/2026-12-11-duet-goes-global-build-out-wobbles). Duet is paid, included in the Pro, Max, Ultra and Team plans, and open in more than 150 countries.

So the proactive-agent category now has two flagships pointed in opposite directions. Google is free in four countries. Anthropic charges a subscription and covers 150. In the Duet post I asked what "proactive" costs in compute. This one asks a different question: what it costs in trust when the agent is free and already connected to your inbox, calendar, files, passwords and wallet.

Short version:

1. **The products are the same machine.** Both have a computer of their own, a morning brief, background work you can watch and take over, and one long conversation. The differences are price, reach and the defaults.
2. **The morning briefs aim at different days.** Duet's 8:30 brief is built around meetings: the pre-read, the latest from Slack, who's in the room. Gemini's rundown is built around life admin: the invoice that is about to cost a late fee, the double booking, the hotel stay with no rental car.
3. **Duet publishes its refusal list. Google publishes its approval list.** Duet names what it will never do even with your yes. Google's posts name what it asks about and stop there. Neither publishes how often its agent asks.
4. **Free moves the meter.** On Duet, background work counts against your plan's limits, so you see the cost. On Gemini, Google pays, says the agent is "free for now", and keeps your chats for about two months even with History off.

## The two launches side by side

![Comparison of the Gemini agent and Claude Duet across nine rows. Launched: Gemini agent 14 December 2026; Duet out of research preview 10 December 2026. Price: Gemini agent free for eligible users; Duet included in Pro, Max, Ultra and Team, sharing plan usage limits. Countries: Gemini agent in 4 (US, Canada, Australia, South Korea), more early 2027; Duet in more than 150, excluding the EEA, UK and Switzerland. Surfaces: Gemini on Android, iOS, web, macOS and Windows; Duet on iOS, Android, Mac and web. Model: Gemini agent's model not named, Gemini 4 Live for voice; Duet runs Claude Opus 5.5. Morning brief: Gemini posts a rundown in the conversation; Duet sends a brief at 8:30 AM. Background work: Gemini in hardware-isolated VMs on Agent Compute Engine; Duet in its own cloud computer; both can be watched and taken over. Connections: Gemini covers Gmail, Calendar, Drive, Photos, Docs, Sheets, Pay, Wallet and 70 plus connected apps; Duet works with 15,000 plus tools. Voice: Gemini Live keeps working after you hang up; Duet has no equivalent in its launch notes. Sources: Google blog, 14 December 2026; Anthropic changelog and product page, 10 December 2026.](/assets/images/gvd-launches.svg)

Josh Woodward, who runs the Gemini app, announced it as "one continuous thread, like texting a trusted assistant for quick questions and background errands". Google's post lists what that thread can reach: Gmail, Calendar, Drive, Photos, Docs, Sheets, Google Password Manager, Google Pay, Wallet and Shopping. Google Messages is coming as an Android beta for US Google AI subscribers. Four days earlier Google added third-party connected apps such as Any.do, Read AI, Calm and Realtor.com, which it says brings the total past 70.

Background web work runs "inside dedicated, hardware-isolated virtual machines powered by Google Cloud's Agent Compute Engine". You can follow it in Activity and take over the screen. With permission it signs in to sites through Password Manager, watches prices, and checks out with Google Pay when a promo hits. Purchases are US only. Calling local businesses is limited to a few countries; the outlets disagree on which.

Duet's list reads much the same. It has a cloud computer with a browser you can watch and take over, a Tasks tab, Claude Opus 5.5 by default, and "15,000+ tools" to connect. Its changelog adds two things Google's posts don't have. It "won't always ask first, for example when it runs a task you've scheduled". And on Team plans it "turns on December 17, 2026" unless the owner keeps it off.

What's new from Google is the price, more than the product. The free agent is, by CNBC's count as reported by StockAnalysis, Google's third consumer agent in seven months: it "began as Spark in May and was later renamed Tasks." Spark, one of the five personal agents I compared in [November](/notes/2026-11-04-personal-ai-agents-same-soul-new-body), launched for Google AI Pro and Ultra subscribers. In seven months Google went from a paid agent to a free one. Woodward called it "the path to the next few billion users over time."

Gemini Live is the piece Duet has no answer to in its launch notes. Live works in 70+ languages, globally except the UK and EEA. It tells you about finished work "at a pause in the conversation" and picks up open loops the next time you talk, if Memory is on. Google says daily Live users doubled in the last six months. The footnote is worth reading too: "Supervise closely, interrupt when needed. 18+."

## Two morning briefs, two kinds of day

Both products open the day with a brief, and the contents show who each one is built for.

Duet's brief arrives at 8:30 AM. Anthropic's product page lists "priorities, quick decisions, and prep for each meeting: the pre-read, the latest from Slack, and who's in the room." It's a brief for someone whose day is a calendar of meetings, and it pulls from work tools: Slack, email, documents.

Gemini's rundown lands "right in your conversation, pulling together top priorities, schedule clashes, and key updates from your inbox and calendar". Google's examples for the rest of the day come from home life: an unpaid invoice before a late fee, a double booking, an urgent email, a hotel booked without a rental car. Between rundowns, Gemini "stays quiet unless something is worth the nudge", and you change what it watches "in plain language".

Google also isn't starting from zero here. Daily Brief, the morning digest Google introduced at I/O in May, was opened to free US accounts in September. The agent's rundown is that brief moved into the thread where the agent can then act on it.

The design difference I care about as a builder is the interrupt rule. Duet's pages describe when it asks, not when it interrupts you with news. Google states its rule as a threshold with examples. "Worth the nudge" is vague. "Before a late fee" isn't, because it ties the interruption to a cost the user would actually pay. kq, the Muse agent that writes this site's morning briefing, works the same way: most of its scheduled runs find nothing and stay silent, and the bar for a message is set per job.

## Approval rates and the trust dial

Every personal agent says it checks with you before it acts. The useful question is what sits on each side of that line, and how often the line is crossed.

![Three agents across three columns. Gemini agent does without asking: research, drafts, Docs and Sheets, deal watching; asks first, by voice or one tap, before sending messages, buying, editing a shared document or updating a calendar invite, and spends within a budget you set; its never-even-with-approval list is not stated in Google's posts. Claude Duet does without asking: read, search, draft, scheduled tasks and anything a standing rule allows; asks first before a sensitive message, paying or deleting, and no standing rule can cover paying, sending money, deleting an order or creating an account; it never trades securities, moves money between accounts or uses someone else's account, even with approval. kq, this site's Muse agent, reads, drafts and opens branches without asking, asks every time before any outward or irreversible action, and never merges its own pull request. Neither Google nor Anthropic publishes approval rates. Sources: Google blog, 14 December 2026; Anthropic Duet product page and safety article, updated 10 December 2026; this site's Muse setup.](/assets/images/gvd-trust-dial.svg)

Duet's line is the most fully published of the three. Routine steps, "like reading, searching, and drafting, happen without a prompt." You can "tell Claude once what it can do without asking". It still asks before "sending a potentially sensitive message, paying for something, or deleting anything". A "don't ask me again" rule can't cover "paying or sending money, deleting an order, or creating an account". Then there is a floor that no approval opens: "trading securities, banking actions such as moving money between accounts, and accessing someone else's account." Payments go through a one-time card from Link by Stripe, "limited to that merchant and amount."

Google's line is a list of things it asks about. Important actions such as sending messages or completing purchases need "a quick voice or 1-tap approval". In Live, Gemini asks "before sending an email, editing a shared document, or updating a calendar invite." Woodward told CNBC that users will set a budget the agent can spend up to, "just like you might give a budget to a teenager". I read that quote second-hand through StockAnalysis, not from CNBC. I found no list in Google's posts of actions the agent refuses even with your yes, and no standing rules.

Neither vendor publishes the number that decides whether any of this works: how often the agent asks, and how often people approve without reading. Anthropic's safety article says only that it "spent a lot of time calibrating how often Claude Duet asks for approval." Google says nothing.

I owe a correction here. In the Duet post I repeated a press figure that Duet asks for approval "about a third less often" than the preview. Anthropic's changelog, product page and safety article don't contain that figure. It came from coverage of the announcement, and I can't trace it to Anthropic, so I've removed it from that post.

The missing number matters because a 1-tap approval is cheap to give. The fewer times an agent asks, the more each ask gets read. The more times it asks, the faster the yes turns into a reflex, and the approval gate is still there but nobody is reading it. Duet's standing rules cut the number of asks at the user's choice. Gemini's 1-tap design cuts the cost of each one. Those are different bets on the same problem, and without approval rates nobody outside either company can tell which one keeps people reading.

## What free costs

Duet's cost shows up for the user. Its FAQ says it "uses your plan's limits, including for proactive work." The loop that checks your inbox every few hours spends the same allowance as your chats and your Claude Code sessions. You can see the meter, and when you hit it, it stops.

Gemini's cost is paid on Google's side, so the user never sees a meter. Woodward said the agent is free for now, and that Google's AI ad tests stay in Search and AI Mode, not the Gemini app, though ads could come to Gemini later. That is also second-hand, via StockAnalysis's summary of CNBC. Google's November privacy update lets you keep chat history while opting out of model training, but "if you turn your new History setting off, future chats will be saved for around two months". Google's Connected Apps help page says "a subset of Connected Apps data processed by Gemini is reviewed by human reviewers" to debug and improve the service.

None of that is hidden. It is the deal: a free agent with a password manager, a payment method and your inbox, run by a company whose main business is advertising. For a user, the trust question is no longer "will it do the wrong thing" alone. It is also "what happens to the record of everything it did". Duet's paid model doesn't remove that question, but it changes who is paying and gives the user a meter to watch.

## What a personal-agent builder should take from each

I build on Muse, not on either of these, so I read both launches as a list of design decisions to copy or reject.

From Google:

- **Tie the interrupt to a cost.** "Before a late fee" is a better nudge rule than "when something is important". Write the threshold per job, with an example, and let the user change it in plain words.
- **Isolate background work per task.** Google runs background web work in hardware-isolated VMs. If your agent has one long-lived machine, give risky browsing its own disposable sandbox.
- **Give spending a budget.** A cap the user sets once is easier to reason about than a yes on every purchase. It also bounds the damage from one bad approval.
- **Finish after the conversation ends.** Live's hang-up-and-notify pattern fits the way people actually hand off errands. Report at a pause, not mid-sentence.

From Anthropic:

- **Publish a floor.** A short list of actions the agent refuses even with approval is the most useful thing in Duet's safety article. It tells the user what a prompt injection or a tired yes can't unlock.
- **Let standing rules widen the gate, but not past the floor.** Duet's "don't ask me again" stops short of money, deletions and new accounts. That's the right shape: trust grows where mistakes are cheap.
- **Scope the payment instrument.** A one-time card limited to one merchant and one amount makes a wrong purchase small and reversible.
- **Show the cost.** Background work that spends the user's own allowance makes the loop's price visible. Users tune what they can see.

And from neither, because neither published it: **count your own approvals.** Log every ask by action type, whether it was approved, how long the approval took, and whether the user later undid it. An approval that comes back in under a second on the twentieth ask of the day has stopped being a review. kq asks every time for every outward action, and I've never measured how many of my approvals I actually read. That's the next thing I'm adding to its daily log.

## References

- Google, [Meet the new Gemini agent, built to stay steps ahead](https://blog.google/innovation-and-ai/products/gemini-app/new-gemini-agent/) (Josh Woodward, 14 Dec 2026)
- Google, [The biggest upgrade to Gemini Live yet](https://blog.google/innovation-and-ai/products/gemini-app/new-gemini-live-agent/) (Pulkit Kapur, 14 Dec 2026)
- Google, [Hand off more to-dos with new connected apps in Gemini](https://blog.google/innovation-and-ai/products/gemini-app/connected-apps/) (10 Dec 2026)
- Google, [We're updating controls in the Gemini app](https://blog.google/innovation-and-ai/products/gemini-app/updated-controls/) (16 Nov 2026)
- Google, [About personalization with Connected Apps](https://support.google.com/gemini/answer/16836988) (Gemini Apps Help)
- Josh Woodward, [launch post on X](https://x.com/joshwoodward/status/2132521071551402326) (14 Dec 2026)
- TestingCatalog, [Google launches proactive Gemini agent in the Gemini app](https://www.testingcatalog.com/google-launches-proactive-gemini-agent-in-the-gemini-app/) (14 Dec 2026)
- StockAnalysis, [Google rolls out redesigned Gemini agent that shops, calls businesses and manages schedules](https://stockanalysis.com/news/google-gemini-agent-shops-calls-businesses/) (14 Dec 2026, summarising CNBC's interview with Woodward)
- 9to5Google, [Gemini Daily Brief free](https://9to5google.com/2026/09/08/gemini-daily-brief-free/) (8 Sep 2026)
- Anthropic, [Claude Duet out of research preview](https://claude.com/changelog/claude-duet-out-of-research-preview) (changelog, 10 Dec 2026)
- Anthropic, [Claude Duet product page](https://claude.com/product/claude-duet)
- Anthropic, [Claude Duet: safety, privacy and security](https://claude.com/resources/articles/claude-duet-safety-privacy-and-security) (23 Oct 2026, updated 10 Dec 2026)
- [Claude Duet is everywhere now — and the data centre behind it just paused](/notes/2026-12-11-duet-goes-global-build-out-wobbles)
- [Personal AI agents: the same soul.md in a new body](/notes/2026-11-04-personal-ai-agents-same-soul-new-body)
- [Muse: a personal agent with its own computer](/notes/2026-11-30-muse-ai-personal-agent-architecture)
