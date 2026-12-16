---
title: "I tried Claude Docs for my technical design doc, and I'm staying with the artifact"
date: 2026-12-16
tags: [claude, claude-docs, claude-artifacts, claude-code, technical-design-docs, ai-agents, open-source]
summary: "Claude Docs is Anthropic's document editor, where you, your team and Claude edit the same page. It has been on every plan, Free included, since 8 October 2026. I converted a technical design doc from a Claude web page artifact into a Claude Doc to see if it was better. It wasn't: the clickable database diagram became a picture, the demos became tables, and what was left looked like any other document. What Claude Docs is, how Anthropic suggests using it, what others say, who it does suit, and seven alternatives, including open source ones."
series: ai-engineer-with-claude
series_order: 2
---

# I tried Claude Docs for my technical design doc, and I'm staying with the artifact

This is the twelfth note in the **AI engineer with Claude** series. I've been writing a technical design doc for a work project as a Claude artifact: a web page that Claude builds, with diagrams I can click. Then I read Anthropic's post on [using a "chaos loop" to harden the Claude Docs launch](https://claude.dev/blog/chaos-loop-claude-docs-launch/) and wondered what Claude Docs was, and whether my design doc should be one.

So I converted it. The result was quite bad. It reads like a document, because that's what it is, and if I wanted a document I'd write it in Google Docs and connect an agent there.

Short version:

1. **Claude Docs is a shared document editor inside Claude.** You, your teammates and Claude edit the same page and leave comments, from chat or from Claude Code. It's on every plan, Free included.
2. **My design doc got worse in it.** Everything I could click, filter or try became a picture or a table.
3. **It feels close to Google Docs**, where my team's documents can already live and where agents can now work too.
4. **A web page artifact does things a document can't.** For explaining a system, a good diagram I can poke at saves me pages of reading.
5. **Docs does suit text that several people edit**, such as a proposal or a runbook. If you want that but self-hosted, there are open source options.

## What it is

The [help page](https://support.claude.com/en/articles/16923645-get-started-with-claude-docs) calls them "living documents". In practice:

- You ask for a doc in any conversation, or type `/docs`. Claude asks a few questions, then drafts it while you watch.
- It's rich text with headings, tables, code blocks, charts and diagrams, split into tabs if it gets long.
- Several people can type at once. Every change is attributed to a person or to Claude.
- You select text and comment. Mention `@Claude` and it makes the change, then replies in the thread with what it did.
- Claude can also propose edits that you accept or reject, like suggesting mode in Google Docs.
- It exports to Word, PDF, Markdown, HTML, plain text and Google Docs.

The name is a mess. "Claude docs" also means Anthropic's developer documentation, and people use it for the connector that edits Google Docs. Some reviews ranking for the term describe Claude's older file creation feature and say there's no live editing. Check the date and the product before trusting one.

### Who can use it

![Timeline. 4 September: the chaos loop starts on staging. 16 September: launch as a beta on paid plans. 22 September: 4.6 million docs created. 8 October: out of beta on every plan, Free included. 15 October: on by default for Enterprise. 14 December: public links to most new docs open without a Claude account.](/assets/images/cdo-timeline.svg)

Anyone with a Claude account. Many articles still say it's a paid beta, which was true for three weeks. The [8 October changelog](https://claude.com/changelog/docs-slides-design-out-of-beta) put it on all plans. On Team and Enterprise, an owner can switch it off. It has no separate allowance, so drafting a long doc uses up your normal plan limits.

### The post that sent me here

The chaos loop post is about the server underneath. Three weeks before launch, Docs ran on one machine for a few thousand Anthropic staff. An engineer left a Claude Code session running for two weeks with one job: load the staging copy, break it, read the telemetry, fix it, repeat.

![Two bar pairs. Memory for one large doc fell from about 3 GB to about 180 MB. Servers estimated for launch fell from over 500 memory-optimized pods to about 50. The loop cost roughly 125,000 dollars of inference at list price; the author estimates 3,000 to 10,000 dollars for a small service, not tried.](/assets/images/cdo-chaos-loop.svg)

It's another example of the loops I covered in the [software factory note](/notes/2026-12-16-software-factories-and-trinary-agents), with a person approving anything hard to undo, such as a schema change. Anthropic reports 60 server errors across 2 billion requests and no rollbacks.

## How Anthropic suggests using it

The official examples are mostly office work: a status report, an onboarding guide, a brief before a call. For engineers, the advice is short and I found it in three places.

**The help page** suggests asking Claude Code to turn the session you're in "into a spec, runbook, or readout". I think that's the best use for a developer. After an hour of digging through code with Claude, the findings are stuck in a terminal session, and this gets them out.

**The [Claude Code docs](https://code.claude.com/docs/en/artifacts)** draw a line. A document meant for other people, such as a spec or a proposal, goes to Claude Docs. A document that belongs in the codebase, such as a README, stays a file.

**The [AI-native SDLC playbook](https://claude.com/blog/the-ai-native-sdlc-playbook)**, Anthropic's guide to building software with agents, puts the spec in git. Each stage ends by committing a file (`intent.md`, `spec.md`, `plan.md`) that the next stage reads, and the commits are the audit trail. It never mentions Claude Docs. It's dated 21 August, before Docs launched, so I wouldn't read that as a verdict.

A technical design doc falls on both sides of that line. People have to understand it and argue about it, and then agents have to build from it.

## What happened to my design doc

The web page version has 12 diagrams. The database one is interactive: I click a table and its foreign keys light up in both directions, and I can search and zoom. There's a module browser with tabs, two small demos that show how an algorithm orders its results, and detail that stays folded until I want it.

A Doc can't run any of those interactive parts, so the conversion flattened them.

![Before and after table. Database diagram: as a web page, click a table to trace its keys, search, zoom; as a Claude Doc, one picture, plus a long table of columns. Module browser: tabs and a filter for what changed; every module in full, one after another. Algorithm demos: pick an input and watch the order change; a few fixed examples in tables. Other diagrams: vector drawings that fit the page; pictures. Extra detail: folded until you open it; all open, all the time. Result: about 14,000 words, 43 tables and 12 pictures in one scroll, with nothing to click.](/assets/images/cdo-conversion.svg)

The content is all there. It's just much harder to take in. With the clickable diagram I can answer "what depends on this table?" in a second. In the Doc, I look at a picture of the whole database and then hunt through a table of columns.

To be fair to Docs, I converted through a Word file, so the diagrams came in as images. Docs also has its own tabs and fold-out bullets, which the conversion didn't use, so the long scroll could be tidied up. Claude can also draw diagrams and charts inside a Doc, which I didn't try for this one. Those are still for reading, though. According to the connector's own guide, people can hover over a chart's values, edit a diagram's labels and comment on its parts, and nothing else they do in it is kept.

### Why not just Google Docs?

Take the interactive parts away, and what's left is a shared document with comments, suggested edits and an AI that can edit. Google Docs is already that. Since October, Claude has had [connectors that edit Google Docs, Sheets and Slides](https://claude.com/changelog/docs-slides-design-out-of-beta) on paid plans, plus an add-on that works inside them.

Claude Docs has one real advantage, the comment loop: tag `@Claude` on a sentence, and it makes the edit and replies in the thread. But web page artifacts have that too. You can comment on one and [send the comment to Claude](https://code.claude.com/docs/en/artifacts), so all my design doc would gain is typing in it myself and suggested edits.

### Getting it back out

I also tested the export, using a smaller design doc I'd made as a Claude Doc in November. The Markdown file kept the headings, lists, table and inline code. The one diagram, which Claude had drawn, was **gone**, replaced by a line with its title and caption. The guide says Word and PDF exports do include pictures of diagrams, which I haven't tested.

### Before putting a confidential design in it

- **It's private by default.** Who you can share with depends on your plan and admin settings.
- **Anyone you share with can usually export it**, viewers included, after a confirmation.
- **Deleting is permanent.** There's no trash.
- **Audit logs are thin.** The Compliance API records events for the doc itself, but not edits or comments inside it yet.
- **Zero data retention doesn't cover it.** If your organisation has that for Claude Code, Docs isn't available there.

## Where I'd keep a design doc

![Comparison table of three places to keep a design doc. People type in it: web page artifact, ask Claude to change it, missing; Claude Doc, yes, live, good fit; Markdown in the repo, in an editor or PR, works with friction. Comment, and Claude acts: artifact yes; Doc yes, with at-Claude; repo, PR comments, with friction. Suggest, accept, reject: artifact, not documented; Doc yes; repo, PR suggestions. Diagrams: artifact, anything HTML can draw, good fit; Doc, drawn by Claude, simpler, with friction; repo, Mermaid or image files, with friction. Click, filter, zoom, try it: artifact yes; Doc, hover on a chart, no more, missing; repo no. Reviewed with the code: artifact no; Doc no, export only; repo, same commit and PR. Build agent reads it: artifact by link, with friction; Doc through a connector, with friction; repo, a file in the repo.](/assets/images/cdo-three-homes.svg)

I'd use two of these three for a design doc:

- **The web page artifact is for people.** It explains the system, and reviewers comment on it. Its weak spot is small edits, because fixing a typo means asking Claude to change the HTML.
- **Markdown in the repo is for the build.** It holds the decisions and checks an agent has to follow, reviewed in the same pull request as the code. My [trinary-agents](/notes/2026-12-14-unhobbling-trinary-agents) workflow needs the plan fixed at a commit, and neither artifact can give it that.

The risk is that the two drift apart. I'd treat the repo file as the truth and have Claude update the web page from it.

**Claude Docs fits when the words are the product**: a proposal, a runbook, meeting notes, a policy that five people edit on the same afternoon. It also makes sense for a team that lives in Claude and has no Google Workspace or Notion. Neither describes my design doc.

## What other people say

I found few hands-on accounts, and none from a team running design docs in it. Most articles restate the help page. These Hacker News comments come from people describing their own use:

- [jaapz](https://news.ycombinator.com/item?id=50498917) uses it "as kind of a scratchpad" and has Claude move finished docs to Google Drive, because it "doesn't have a nice way of structuring docs in directories" and sharing is limited.
- [snug](https://news.ycombinator.com/item?id=49731629) planned to use it for agents' working documents, to review and comment on remotely while the real state stays in a local database.
- [patwolf](https://news.ycombinator.com/item?id=50559853) sees colleagues "sharing Claude docs/artifacts where they used to email out word docs".

[Chris Alarcon](https://christopheralarcon.com/blog/claude-docs), who hadn't got access when writing, makes the case against it: "the file is mine, it lives in my folder, and nothing owns it." They'd stay with Markdown.

The scratchpad comment is the closest to how I see it. The praise I found is about sharing text, which is the job Docs is built for.

## Alternatives, including open source

![Comparison table. Claude Docs: closed source, on claude.ai, live typing, agent answers comments built in, suggested edits. Google Docs: closed, hosted by Google, live typing, comments through the API with MCP in preview, suggested edits in the API too. Notion: closed, hosted by Notion, live typing, comments through its MCP, suggested edits on paid tiers over MCP. Proof SDK: MIT, hosted by you or by them, live typing, HTTP bridge for agents, suggested edits. slashdocs: MIT, self-hosted, live typing, MCP and CLI, approvals instead of suggestions. Open Agent Artifacts: MIT, self-hosted, live typing, MCP and webhooks, suggested edits. OpenKnowledge: GPL-3.0, local files with a cloud option, live typing in the cloud, agent comments in the coming v1, suggested edits not found. Tandem: Business Source License 1.1, local files, one person, MCP, suggested edits.](/assets/images/cdo-alternatives.svg)

**If your team already lives in Google Docs or Notion**, stay there. In September Google added [comments and suggested edits to the Docs API](https://workspaceupdates.googleblog.com/2026/09/programmatic-comment-and-suggestion.html), and [Notion's MCP server](https://developers.notion.com/guides/mcp/tools-comments) lets an agent read comments and propose edits. Agents are coming to both.

**If it has to run on your own server**, there are three to look at:

- [slashdocs](https://github.com/razorpay/slashdocs) from Razorpay is the closest to a design review tool. Agents push documents, people comment on exact words and approve them, and a changed document asks for approval again. It had a release on 8 December.
- [Proof SDK](https://github.com/EveryInc/proof-sdk) from Every tracks which words came from a person and which from AI. The last commit on its main branch is from March, so check activity first.
- [Open Agent Artifacts](https://github.com/kadaliao/open-agent-artifacts) covers the most ground, with docs, slides and databases. It's a month old with 3 stars, so treat it as an experiment.

**If you want the files on your disk:**

- [OpenKnowledge](https://github.com/inkeep/openknowledge) is a Markdown editor that agents reach over MCP, with git sync. I already use it for [company notes](/notes/2026-10-11-opc-orca-openknowledge-agent-memory). The document is a file from day one, so there's nothing to export.
- [Tandem](https://github.com/bloknayrb/tandem) puts Claude's suggestions in the margin of a local Markdown file. Its licence is the Business Source License, which isn't open source in the usual sense.
- [claude-doc-review](https://github.com/revelationnow/claude-doc-review) is a small Claude Code plugin. It opens a Markdown plan beside the terminal, takes comments block by block and sends them back as one review.

slashdocs and Open Agent Artifacts both host HTML pages as well as text, so they're the two I'd look at for a design doc like mine. For plain text, I'd start with the files on my disk.

## Caveats

- **One design doc, one conversion.** Mine leans on diagrams and interaction. A design doc that's mostly prose would lose much less.
- **I didn't rebuild it natively.** Asking Claude to redraw each diagram inside the Doc might look better than my import. It wouldn't bring back the clicking.
- **The export test covers Markdown only**, on a small doc with one diagram.
- **The product changes fast.** The help page was updated the day before I read it. Check limits and plan details yourself.
- **I didn't run the open source tools**, apart from OpenKnowledge. The table comes from their own READMEs and docs.

## References

- Anthropic, [Get started with Claude Docs](https://support.claude.com/en/articles/16923645-get-started-with-claude-docs) and [Artifacts admin guide](https://support.claude.com/en/articles/16994751-artifacts-admin-guide-for-team-and-enterprise-plans), Claude Help Center, read 16 Dec 2026
- Anthropic, [Claude Docs, Slides, and Design are now out of beta](https://claude.com/changelog/docs-slides-design-out-of-beta), 8 Oct 2026
- Anthropic, [Using a "chaos loop" to harden the Claude Docs launch](https://claude.dev/blog/chaos-loop-claude-docs-launch/), claude.dev
- Claude Code docs, [Share session output as artifacts](https://code.claude.com/docs/en/artifacts)
- Anthropic, [The AI-native SDLC playbook](https://claude.com/blog/the-ai-native-sdlc-playbook), 21 Aug 2026
- Google, [Programmatic comment and suggestion support](https://workspaceupdates.googleblog.com/2026/09/programmatic-comment-and-suggestion.html), Sep 2026
- Notion, [Comments, discussions, and suggested edits with Notion MCP](https://developers.notion.com/guides/mcp/tools-comments)
- Chris Alarcon, [Claude Docs explained](https://christopheralarcon.com/blog/claude-docs)
- Earlier notes: [Software factories and trinary-agents](/notes/2026-12-16-software-factories-and-trinary-agents), [Orca, OpenKnowledge and agent memory](/notes/2026-10-11-opc-orca-openknowledge-agent-memory)
