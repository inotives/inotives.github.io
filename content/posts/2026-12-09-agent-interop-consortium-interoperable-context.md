---
title: "The agent-interop consortium: MCP and A2A were the protocols, now OpenAI, Nvidia and Microsoft want your context to move"
date: 2026-12-09
tags: [ai-agents, interoperability, mcp, a2a, agent-skills, agent-plugins, agents-md, lock-in, agent-identity, trust]
series: building-ai-systems
summary: "On 7 December, OpenAI, Microsoft, Nvidia and Notion published a letter promising that your agents' knowledge bases, skills, instructions and artifacts should move between AI products. Protocols like MCP and A2A settled how agents talk. Portability is a different fight. I sort what moves from what stays behind, count what already moves between the three coding agents on my laptop, look at a study of 68,072 plugin bundles that found the file format is the easy part, and set out seven checks that would show the group is real and not a press release."
---

Bloomberg [reported on 7 December](https://www.bloomberg.com/news/articles/2026-12-07/nvidia-openai-microsoft-unite-to-make-ai-agents-more-useful) that OpenAI, Nvidia and Microsoft are forming a consortium to help people move data and context between AI agents, with Notion also involved. The same day the four published an open letter at [interoperable-context.org](https://interoperable-context.org/letter) under the name **Interoperable Context**.

The timing matters. Five days earlier, OpenAI took its proactive **Dots** agents to every paid ChatGPT plan: [Plus, Pro, Business, and on by default in Enterprise](https://smallbiztrends.com/openai-expands-proactive-chatgpt-dots-to-plus-users-worldwide/), including the EEA, the UK and Switzerland. Dots run in the background, keep track of things you care about and bring them to you without being asked. An agent like that gets more useful the more it knows about you. That makes it harder to leave. So the company with the stickiest agent co-signed a letter about making agents easier to leave. That's worth looking at closely.

I've written about the protocol side before, in [A2A, ACP, ANP and MCP: four agent protocols, four different jobs](/notes/2026-09-01-a2a-acp-anp-mcp-agent-protocols) and in [The Provider Mesh](/notes/2026-06-01-provider-mesh-agent-delegation). This post is about the part protocols don't cover.

First, a correction to how this has been reported. Several write-ups, Reuters's among them, describe the group as building on MCP and Google's Agent2Agent (A2A). The letter itself names four standards: **MCP, AGENTS.md, Agent Skills and Agent Plugins**. A2A appears only in Reuters's background paragraph. The letter doesn't mention it. That isn't a nitpick. It tells you what this group is about.

Short version:

1. **This isn't about protocols.** MCP and A2A standardised how agents talk while they run. The letter is about what survives when you *switch* agents: knowledge bases, skills, instructions and artifacts.
2. **Memory stays behind.** The letter lets each vendor keep conversation histories, memories, personalisation and "other internal states" private. For an always-on agent like Dots, that's most of the value.
3. **The format is the easy part.** A study of 68,072 plugin bundles found that one boilerplate field would make 96.6% of them load. The hard problems are name collisions, discarded fields and duplicate manifests, and the spec's working group chose not to address the main ones.
4. **Nobody vouches for what moves.** The letter says nothing about who wrote a skill, whether it was changed, what it may do in its new home, or how to revoke it.
5. **Today it's a letter, four logos and an email address.** No spec, no dates, no governance, and no Anthropic or Google. Seven checks below would show it's real. Two of them matter most: an export from ChatGPT that loads in a non-member's agent, and an export that goes the other way.

## What was actually announced

Read the letter itself rather than the coverage. It's short. Its core promise is that "interoperable context gives customers the freedom to share their information across the AI tools they choose." It gives three examples of what that means:

- "a knowledge base shared across many agents"
- "plugins, skills, and instructions reused from a single source in any agent"
- "documents and other artifacts that one agent creates and another can use"

The examples are concrete. An engineering team can adopt "a new coding agent that already knows how to work with the codebase." A support team can run several agents from one knowledge base. A person can "try a new agent while bringing along their documents, instructions, and skills."

The letter commits to one method: "Where standards already exist, we will adopt and extend them. Where they don't, we will develop them together." It lists four collaborators, OpenAI, Notion, Microsoft and NVIDIA, and invites others to email `join@interoperable-context.org`. Reuters adds that software makers [can improve compatibility through an API without joining](https://www.investing.com/news/stock-market-news/nvidia-openai-microsoft-to-form-consortium-to-make-ai-agents-interoperable-bloomberg-news-reports-5071503). Nvidia's Kari Briski reportedly said it is "going to have to be something that's shared, open and kind of worldwide," [per ITPro](https://www.itpro.com/artificial-intelligence/agentic-ai/nvidia-openai-and-microsoft-team-up-on-agent-interoperability-consortium), and that it can't be led by a single company.

What the letter does not contain matters as much. There's no spec, no timeline, no export feature and no governance model. As [Techstrong noted](https://techstrong.ai/articles/nvidia-openai-and-microsoft-launch-ai-agent-interoperability-initiative/), it doesn't say how the group will govern its work or whether it will work with the Linux Foundation's Agentic AI Foundation (AAIF), which already hosts most of what the letter builds on. The letter isn't signed by anyone; its voice is "we, the companies."

## Protocols are not portability

![Two panels. Protocols, how agents talk: Agent A reaches a tool over MCP and hands a task to Agent B over A2A; the question is whether the two sides understand each other, and that is mostly settled. Portability, what survives a switch: an old agent's knowledge base, skills, instructions and artifacts pack into a portable bundle that a new agent from another vendor loads; the question is whether you can leave without rebuilding everything, and that is open. Footer: phones had the same split; a signalling standard let any phone call any phone, number portability let you keep your number, and those were separate fights years apart.](/assets/images/ic-protocols-vs-portability.svg)

It helps to keep two questions apart.

**A protocol answers: do the two sides understand each other while they run?** MCP lets an agent call a tool or read a data source. A2A lets one agent hand a task to another and get an artifact back. These are about messages in flight. My September post covered them, and that ground is mostly settled. MCP has been at AAIF since December 2025. A2A became a Linux Foundation project in mid-2025.

**Portability answers: can I leave without rebuilding everything?** That's about things at rest: the instructions you wrote for your agent, the skills your team built, the knowledge base it reads, the documents it produced. A protocol doesn't help here. Two agents can both speak MCP perfectly and still give you no way to move your skills from one to the other.

Phones went through the same split. Signalling standards let any phone call any phone decades before number portability let you keep your number when you changed carrier. Carriers welcomed the first, because it grew the market. They fought the second, because it made leaving cheap. Agent vendors are in the same position now. Protocols grow the pie, so everyone signed up quickly. Portability lowers switching costs, so expect more hesitation.

That's also why A2A's absence makes sense. A2A is agent-to-agent traffic, a protocol. This letter is about the suitcase you carry between products, not the conversation agents have while working.

## The four building blocks, and who runs them

![Table of the four standards the letter names. MCP, tool and data connections, started by Anthropic in November 2024, at AAIF since December 2025, originator not a member. AGENTS.md, project instructions, started by OpenAI in August 2025, at AAIF since December 2025, OpenAI a member. Agent Skills, packaged know-how as a SKILL.md folder, started by Anthropic in December 2025, donated to AAIF in October 2026, used by 70-plus platforms, originator not a member. Agent Plugins, a bundle of skills and MCP config, built by Amazon, Cursor, Microsoft, OpenAI and Vercel with 1.0 in August 2026, run by an independent steering group that is not part of AAIF, with Google joining; OpenAI and Microsoft help run it. A2A, agent-to-agent tasks, started by Google in April 2025, a Linux Foundation project, not named in the letter. Footer: three of the four sit at AAIF; two started at Anthropic, which isn't in the group; the one OpenAI and Microsoft help govern directly is the packaging layer.](/assets/images/ic-who-governs.svg)

Each of the four carries a different part of the suitcase:

- **MCP** carries *reach*: which tools and data sources an agent can connect to.
- **AGENTS.md** carries *instructions*: a markdown file that tells a coding agent how to work in a repo. OpenAI released it in August 2025 and gave it to AAIF that December.
- **Agent Skills** carries *know-how*: a folder with a `SKILL.md` and any scripts or references it needs. Anthropic published it in December 2025 and [donated it to AAIF on 22 October](https://www.anthropic.com/news/donating-agent-skills-to-the-agentic-ai-foundation). Anthropic says more than 70 agent platforms use it, ChatGPT, Cursor, GitHub Copilot and VS Code among them.
- **Agent Plugins** carries *packaging*: one installable bundle that holds skills and MCP server config. Its 1.0 spec came out in July and was announced on 6 August by a steering committee from Amazon, Cursor, Microsoft, OpenAI and Vercel. Google joined the same day. The AAIF blog is explicit: it ["is not an AAIF project and has not submitted a proposal to become one."](https://aaif.io/blog/from-skills-and-tools-to-portable-agent-plugins)

Three things stand out.

**Three of the four already sit at a neutral foundation.** OpenAI co-founded AAIF with Anthropic and Block. If the goal were only portable skills and instructions, AAIF is where you'd do it, alongside everyone else.

**Two of the four started at Anthropic, and Anthropic isn't in the group.** Neither is Google, which helps run Agent Plugins. ITPro called them ["notably missing"](https://www.itpro.com/artificial-intelligence/agentic-ai/nvidia-openai-and-microsoft-team-up-on-agent-interoperability-consortium). I found no statement from either company about why. Maybe they weren't asked, maybe they declined, maybe they'll join next month. Whatever the reason, a portability group without the vendor behind Claude Code and the vendor behind Gemini has an obvious gap. Those are two of the agents people would most want to move to or from.

**The one standard the members govern directly is the packaging layer.** That's not sinister. Packaging is where the work is. But whoever defines what goes in the bundle defines what counts as portable.

## What moves, and what stays behind

![Three columns sorted from the letter's wording. Moves, named in the letter: a knowledge base shared across agents; plugins, skills and instructions from one source; documents and artifacts one agent makes and another uses; what you wrote or uploaded. May stay behind, the letter's carve-out: conversation histories, memories, personalisation, other internal states, proprietary model and system information; what the agent learned about you. Not mentioned: who wrote or signed a skill, credentials behind MCP connections, provenance, revocation, audit logs; whether you can trust what arrives. Footer: an always-on agent like OpenAI's Dots builds most of its value in the middle column, and that's the part the letter lets each vendor keep.](/assets/images/ic-what-moves.svg)

Sort the letter's own words into columns and a pattern shows up.

**What moves is what you wrote.** Knowledge bases, skills, instructions, documents. All of it is stuff a person created or uploaded, and almost all of it is already plain files: markdown, folders, PDFs. Making it portable mostly means agreeing on folder layouts and where to look.

**What may stay behind is what the agent learned.** The letter says conversation histories, memories, personalisation and "other internal states" may be kept private within an agent or host platform, and that providers may protect proprietary model and system information. Commentators spotted this within a day. One [summed it up](https://www.i-scoop.eu/interoperable-context/) as defining context as the good stuff, then excluding the good stuff.

That's a little unfair. There are real reasons not to make memory portable yet. Memories are full of personal data, often about people other than the user. They're stored in model-specific forms nobody has standardised. And a memory that worked for one model can mislead another. Still, think about what a Dots agent actually builds up. After three months it knows which emails you ignore, which vendors you trust, how you like a summary written. You didn't write any of that down; it learned it. Under the letter, that stays with OpenAI. You can take your skills to another agent. You start again on everything it learned about you.

**What isn't mentioned at all is trust.** The third column is empty in the letter, and it's the one I care most about. More on that below.

## What already moves on my laptop

Before judging what the group might deliver, I counted what already moves between the three coding agents I use every day: Claude Code, Codex and OpenCode. I've written about [running OpenCode alongside Claude Code](/notes/2026-05-10-opencode-alongside-claude-code). I read the counts straight from their config folders this morning.

![Table of three agents on my laptop. Instructions, duplicated per agent: Claude Code reads a 44-line CLAUDE.md; Codex and OpenCode read identical 10-line AGENTS.md files, two copies to keep in sync. Skills, shared format: Claude Code has 13 in its own folder, 6 of which also sit in a shared agents folder of 10 that Codex reads, in the same SKILL.md format; OpenCode has none of its own. MCP servers, configured per agent: Claude Code has 6 in JSON, each authorised separately; Codex has 3 in TOML; OpenCode has 1 in JSONC, and the same server appears in all three, set up three times in three formats. Memory: each agent keeps its own memory and session history and none of it moves. Footer: the formats already exist; what's missing is one source every agent reads.](/assets/images/ic-my-three-agents.svg)

What I found:

- **Instructions are copied by hand.** Claude Code reads a 44-line `CLAUDE.md`. Codex and OpenCode each read a 10-line `AGENTS.md`, and the two are byte-for-byte identical: two copies of the same text that have to be kept in sync. This blog's repo has both an `AGENTS.md` and a `CLAUDE.md`, and they say different things. AGENTS.md is a standard, but the standard doesn't stop me keeping three copies.
- **Skills are the best case.** Claude Code has 13 skills in its own folder. A shared `~/.agents/skills` folder holds 10, in the same `SKILL.md` format, and six names appear in both places. The format already moves. What's missing is one location every agent agrees to read.
- **MCP servers are the worst case.** Claude Code has six configured in JSON, Codex three in TOML, OpenCode one in JSONC. One server, my code-graph index, is in all three, set up three times in three formats. MCP the protocol is portable. MCP *configuration* isn't. Agent Plugins' `mcp.json` is supposed to fix this.
- **Memory doesn't move at all.** Each agent keeps its own.

So for my setup, the letter's promise is less about new formats and more about **one source of truth that every agent reads**. That's useful. It's also mostly a matter of agreeing on paths and config formats, which three vendors could do in a quarter if they wanted to.

## The format is the easy part

The best evidence on how far "portable" really goes comes from a paper published in September: [Packaged, But Not Portable](https://arxiv.org/abs/2609.23809) by Tezan Sahu at Microsoft. He collected 68,072 public plugin bundles from 30,655 GitHub repos and checked every one against Agent Plugins 1.0.

![Bar chart of 68,072 plugin bundles checked against Agent Plugins 1.0. The format gap is shallow: 6.2% validate against the spec, 6.4% would load as they are, 96.6% would load after adding one boilerplate field. The real gap is deeper: 40.2% load only because the client discards declared skills, MCP servers, hooks and agents; 14.5% ship two or more manifests, and 95.6% of sampled copies disagree; 81% of the 31,901 bundles that export capabilities share a name with another plugin, with no rule for which one wins. Footer: fixing the file is a one-line job; deciding what a set of plugins means together is the hard part, and the working group called leaving it out an intentional omission.](/assets/images/ic-format-not-portable.svg)

The headline looks awful: only 6.2% of bundles validate. But the paper's own reading is that "the gap is shallow rather than structural." Add one boilerplate field and 96.6% would load. If file format were the problem, a script could fix the ecosystem in an afternoon.

The deeper numbers are the ones that matter:

- **40.2% would load only because the client throws things away.** The spec says a client "MUST report and ignore each unknown field." The fields most often ignored are `skills`, `mcpServers`, `commands`, `hooks` and `agents`. About 32% of bundles declare skills or MCP servers in a place the spec doesn't recognise. The plugin loads, but without parts of what it was supposed to do. It looks portable and quietly isn't.
- **14.5% ship two or more manifests**, one per tool, and in a sample of nearly 4,000 of them, 95.6% of the copies weren't semantically identical. Authors already maintain a version per vendor, and the versions drift, just like my three instruction files.
- **81% of bundles that export capabilities share a name with another plugin.** "code-reviewer" alone is claimed by 300 owners. Install two plugins with a skill of the same name and the spec doesn't say which one wins.

Sahu's argument is that the spec "describes a plugin in isolation" and is "silent on a set of plugins." It standardises a format when what's needed is a model: qualified names like `plugin:skill`, a declared capability surface, a precedence rule for conflicts, and dependency and compatibility relations between plugins. He proposed these as an add-on profile. The working group declined two of the four, qualified identity and precedence, as "an intentional omission."

This is the strongest argument against taking the letter at face value. The group says it will "adopt and extend" existing standards. The existing packaging standard, which two of its members help run, has already chosen not to solve the problems that make portability break in practice. Portability isn't "can it load?" It's "does it do the same thing in the new agent?" Today, often not.

## Who vouches for what moves

A wire format tells you how to read a file. It doesn't tell you whether to trust it. When context moves between vendors, someone has to answer questions that no single product had to answer before.

![Five hops of one skill across vendors. Written: a deploy skill in a knowledge base; who wrote this? Today the author is a text field and the letter says nothing about signing. Exported as a plugin bundle; is it the file they published? Today a version ID inside one product, no cross-vendor hash or signature. Loaded by another vendor's agent; what may it do here? Each agent has its own permission model, and the skill's limits don't carry over. Runs, calling an MCP server; whose access is it using? Credentials don't travel, so you re-authorise per agent, the right default. Hands off a report to a second agent; what made this, from what? No provenance format is named, so agent two just trusts the file. Footer: if the skill turns out to be bad, there is no way to pull it from every agent it was copied into.](/assets/images/ic-who-vouches.svg)

Follow one skill through the letter's own scenario, "reused from a single source in any agent":

1. **Written.** A teammate writes a deploy skill in Notion. *Who wrote it?* The author is a text field. Nothing in the letter covers signing.
2. **Exported.** It leaves Notion as a plugin bundle. Notion's [Skills API](https://developers.notion.com/guides/agent-skills/overview) already does this, with version IDs so a client can tell when something changed. *Is it the file they published?* Inside Notion, yes. Once it's copied somewhere else, there's no cross-vendor hash or signature to check.
3. **Loaded.** Codex, or Copilot, or a non-member's agent installs it. *What may it do here?* Each agent has its own permission model: allowed tools, sandbox rules, approval prompts. A skill written assuming one agent's guardrails lands in another with different ones.
4. **Runs.** The skill calls an MCP server. *Whose access is it using?* Credentials don't travel with the bundle, and that's correct. MCP's authorisation design has each client get its own token for each server. But it means context arrives without its access, and someone has to decide what to grant again.
5. **Hands off.** The skill writes a report that a second agent reads. *What made this, from what inputs?* No provenance format is named. The second agent just trusts the file.

And if the skill turns out to be bad, through a mistake or deliberately, there's no way to pull it back from every agent it was copied into. I wrote about this gap for agent identity in [Who revokes the rogue agent?](/notes/2026-06-17-agent-identity-revocation-problem), and it applies just as much to skills. Skills aren't passive data. They're instructions an agent follows, often with scripts it runs. When I [audited a skill bundle](/notes/2026-12-05-claude-bughunter-skill-bundle-audit) last week, the risky parts were exactly the ones that would travel: the scripts and the instructions telling the agent when to run them.

The protocol world has started on parts of this. A2A's Agent Cards can be signed so a caller can check who it's talking to. Uber's internal agent mesh, which I covered in the [Provider Mesh post](/notes/2026-06-01-provider-mesh-agent-delegation), uses workload identity and per-hop tokens so every step has a provenance chain. Nothing like that exists yet for context at rest. Portability without provenance just moves the supply-chain problem from npm packages to skill folders, at the speed of a single "sync" click.

## Can a vendor consortium deliver this, or does it re-centralise?

Both cases are real.

**The case that it delivers.** The building blocks already exist and ship in dozens of products, so this group doesn't need to invent much. The members control a lot of distribution: ChatGPT, Codex, Copilot, VS Code and Windows. If those four products read the same skill folder, the same instruction file and the same plugin manifest, portability for most people improves overnight. Notion's involvement matters too: it's already shipping a Skills API that exports in both the Agent Skills and Agent Plugins formats. And the letter's carve-out for memory is honest in its way. It promises the part vendors can actually deliver rather than something vague and bigger.

**The case that it re-centralises.** Look at what happens to lock-in. If your skills and knowledge base live in one shared source that "any agent" can read, the agent becomes interchangeable, and the *source* becomes the place you can't leave. Commentators noticed that [lock-in shifts from the agent to the knowledge base](https://www.i-scoop.eu/interoperable-context/). One of the four members is a knowledge-base company. Another runs SharePoint and OneDrive, where much of the enterprise world's documents already live. Reuters's detail that toolmakers can connect "through an API without joining" points the same way: a hub you plug into, run by the people who built it, rather than a standard you implement yourself.

Then there's the venue. A neutral home for three of the four standards already exists at AAIF, which OpenAI co-founded, and the letter doesn't commit to using it. A working group with four logos and no stated governance is a club. Clubs can still produce good standards, but a club gets to decide what counts as compliant, and for now these four are that club.

My read is that it's neither as good as the headlines nor as cynical as the critics. It's four companies agreeing to make leaving each other a bit easier, in the ways that cost them least, at a moment when enterprise buyers are asking about lock-in. That's worth something. Whether it's worth more depends on what ships.

## The test that would prove it real

A letter costs nothing. Here's what I'd want to see before believing this is more than one. I'll come back to it in six months.

![Scorecard of seven checks, all not yet as of 9 December 2026. One, a versioned spec for exactly what an export contains. Two, a ChatGPT export loads in a non-member agent such as Claude Code with zero hand edits. Three, the same round trip in reverse, a non-member's export loading in ChatGPT or Copilot. Four, a public conformance test suite anyone can run against any agent. Five, governance at a neutral home such as AAIF. Six, Anthropic or Google joins, or the work lands where they already are. Seven, bundles that are signed, carry provenance and can be revoked. Partial credit: the building blocks exist, ship in 70-plus products, and three of the four already sit at AAIF. Re-score in June 2027; if checks two and three still fail, it was a press release.](/assets/images/ic-scorecard.svg)

1. **A versioned spec for what an export contains.** Not "we'll build on MCP", but a document that says which files, in which layout, with which fields.
2. **A ChatGPT export that loads in a non-member's agent with zero hand edits.** Export a project's instructions, skills and plugins from ChatGPT or Codex, install them in Claude Code, and get the same behaviour. This is the check that matters most, because it's the one a club has the least incentive to pass.
3. **The same round trip in reverse.** A non-member's export that loads in ChatGPT or Copilot. Portability that only works into a member's product is a migration funnel.
4. **A public conformance suite.** Something anyone can run against any agent, so "compatible" means a passing test run and not a logo on a website. Sahu's paper shows what such a suite would catch: discarded fields, duplicate manifests and name collisions.
5. **Neutral governance.** Ideally the work lands at AAIF, beside the three standards it depends on.
6. **Anthropic or Google in the room**, either by joining or by the work moving somewhere they already are.
7. **Bundles that are signed, carry provenance and can be revoked.** Without this, portability spreads mistakes as efficiently as it spreads skills.

Partial credit is fair: the formats are real, widely used, and mostly at a neutral foundation already. But as of today every one of the seven is "not yet." If checks 2 and 3 still fail in June 2027, it was a press release.

## What I'm doing meanwhile

None of this needs to wait for the consortium. The cheapest insurance against lock-in is to keep your context in files you own:

- **One instruction source.** I'm making `AGENTS.md` the main file in each repo and keeping `CLAUDE.md` as a short pointer to it with only Claude-specific notes, instead of two drifting copies.
- **One skills folder.** Skills live in `~/.agents/skills` in the Agent Skills format, and agent-specific folders link to it. Six of mine are already there; the other seven are next.
- **MCP config generated, not hand-written.** A small script that writes the JSON, TOML and JSONC from one list, so adding a server is one edit rather than three.
- **Memory I care about goes in files.** Anything I'd be upset to lose when switching agents gets written into a markdown note in a repo, not left in one product's memory store.

That's the same idea the letter describes, done by hand on one laptop. If the consortium delivers, these files will be exactly what it moves. If it doesn't, I haven't lost anything.

## References

- Bloomberg: [Nvidia, OpenAI, Microsoft unite to make AI agents more useful](https://www.bloomberg.com/news/articles/2026-12-07/nvidia-openai-microsoft-unite-to-make-ai-agents-more-useful) (7 Dec 2026, paywalled)
- Interoperable Context: [Open letter](https://interoperable-context.org/letter) (7 Dec 2026)
- Reuters via Investing.com: [Nvidia, OpenAI, Microsoft to form consortium to make AI agents interoperable](https://www.investing.com/news/stock-market-news/nvidia-openai-microsoft-to-form-consortium-to-make-ai-agents-interoperable-bloomberg-news-reports-5071503)
- ITPro: [Nvidia, OpenAI and Microsoft team up on agent interoperability consortium](https://www.itpro.com/artificial-intelligence/agentic-ai/nvidia-openai-and-microsoft-team-up-on-agent-interoperability-consortium)
- Techstrong.ai: [Nvidia, OpenAI and Microsoft launch AI agent interoperability initiative](https://techstrong.ai/articles/nvidia-openai-and-microsoft-launch-ai-agent-interoperability-initiative/)
- i-Scoop: [Interoperable context, and the memory your AI agent built stays behind](https://www.i-scoop.eu/interoperable-context/)
- Small Business Trends: [OpenAI expands proactive ChatGPT Dots to Plus users worldwide](https://smallbiztrends.com/openai-expands-proactive-chatgpt-dots-to-plus-users-worldwide/)
- Anthropic: [Donating Agent Skills to the Agentic AI Foundation](https://www.anthropic.com/news/donating-agent-skills-to-the-agentic-ai-foundation) (22 Oct 2026)
- AAIF blog: [From skills and tools to portable agent plugins](https://aaif.io/blog/from-skills-and-tools-to-portable-agent-plugins) (6 Aug 2026)
- Linux Foundation: [Formation of the Agentic AI Foundation](https://www.linuxfoundation.org/press/linux-foundation-announces-the-formation-of-the-agentic-ai-foundation) (Dec 2025)
- Tezan Sahu: [Packaged, But Not Portable](https://arxiv.org/abs/2609.23809) (arXiv, Sept 2026)
- Notion: [Agent Skills API overview](https://developers.notion.com/guides/agent-skills/overview)
- [Agent Plugins specification](https://agent-plugins.org/) and [Agent Skills specification](https://agentskills.io/)
- [A2A specification](https://a2a-protocol.org/v1.0.0/specification/)
