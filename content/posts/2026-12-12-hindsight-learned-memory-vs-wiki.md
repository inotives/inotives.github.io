---
title: "Hindsight is trending: agent memory that learns, versus the wiki you already keep"
date: 2026-12-12
tags: [agent-memory, agentic-memory, hindsight, knowledge-management, postgresql, pgvector, rag, ai-agents]
series: building-ai-systems
summary: "Hindsight, the 'agent memory that learns', was GitHub's biggest gainer on 11 December with 2,235 new stars. I read its docs and parts of its source before installing anything. Under the hood it's Postgres with pgvector and full-text search, much like my own wiki. What differs is who writes the durable layer: an LLM extracts facts from every session, consolidates them into evidence-backed beliefs and renders read-only wiki pages from them. On plain question answering, the vendor's own tests show it tying a raw searchable log. It pulls ahead when an agent has to learn across tasks. The same background learning is where a second brain you need to trust can drift without anyone seeing it. My verdict: don't adopt it as the store; borrow consolidation as a review queue."
---

On 11 December, [hindsightai/hindsight](https://github.com/hindsightai/hindsight) gained **2,235 stars in a day**, the largest gain on that day's [AI open-source trends digest](https://github.com/HuggerHustle/ai-radar/issues/449). On 12 December it sat at #1 on [grokguide's GitHub trending list](https://grokguide.jp/en/news/github/). It's at about 71,600 stars now, up from 10,000 in April and 50,000 in mid-October by the project's own blog.

It isn't alone. The same digest lists claude-mem at 122,551 stars, mem0 at 70,348 and volcengine's OpenViking at 43,541. Agent memory is the most crowded category in open-source AI right now, and every repo in it claims to be the one that finally makes agents remember.

I keep my own memory as a wiki: Markdown pages in Postgres, with full-text search and pgvector behind an MCP server ([design](/notes/2026-10-14-postgres-mcp-team-agent-memory), [retrieval](/notes/2026-11-28-rag-cag-kag-agent-memory-postgres)). Hindsight's pitch is aimed straight at that setup. Its docs say a hand-maintained wiki "becomes a beautifully formatted lie". So, as with [Claude-BugHunter](/notes/2026-12-05-claude-bughunter-skill-bundle-audit) last week, I read the repo before installing anything. I didn't run it. This post is based on the docs, the coding-agent integration and a few source files at commit `fe2a6dd` (11 December, server v1.3.2).

Short version:

1. **The storage is ordinary.** Postgres with pgvector, BM25 keyword search, an entity graph and time filters, fused with reciprocal rank fusion and a cross-encoder. My wiki has most of that.
2. **The difference is who writes.** Hindsight has an LLM extract facts from every session, consolidate them into "observations" with quotes and a proof count, and render wiki-shaped pages from those. The Markdown pages are output, mirrored to disk read-only.
3. **The vendor's own numbers show a tie on answering.** Against a raw log with full-text search, Hindsight passed 71.3% of DolphinBench to the log's 70.3%. It wins clearly only on CL Bench, where the agent has to learn across graded attempts.
4. **Background learning is also where trust breaks.** Entity merges, dropped documents, rewritten beliefs and lost corrections all happen with no person in the loop. Hindsight documents each one, and each guard tells you after the change.
5. **The coding-agent installer has defaults worth reading.** Hindsight Cloud by default, every session written back, every repo opted in and a daily self-update from npm.
6. **Verdict: borrow one idea.** Evidence-backed consolidation is worth having, as proposals in a review queue rather than as the store itself.

## Why memory repos are exploding now

Three things changed this year. Every coding harness now has session hooks, so a memory product can install itself into Claude Code, Codex or Cursor with one `npx` command and capture everything without the user doing anything. Agents run longer and across more sessions, so the gap between "what happened last week" and "what's in context now" hurts more. And memory became the obvious place to differentiate once the models themselves converged.

The benchmarks haven't kept up. LongMemEval and LoCoMo were built when a 32K context was normal. Hindsight's own March blog says that on most instances "a naive 'dump everything into context' approach scores competitively". Its August survey of open-source memory systems puts it more bluntly: most serious systems now score in the 90s on LongMemEval, "so that benchmark barely separates them anymore". The headline numbers in the README (94.6% on LongMemEval-S, from 91.4% in the [December 2025 paper](https://arxiv.org/abs/2512.12818)) are real, and they tell you little about which memory to pick. That's why so many repos can each claim state of the art.

## What Hindsight actually is

Three operations sit at the center:

- **retain** sends content to a bank. An LLM extracts facts, entities, dates and cause-and-effect links, and tags each fact as `world` (about someone else) or `experience` (the agent's own history). Who's speaking decides the type: "I bought a Tesla" from a user is a world fact about the user.
- **recall** runs four searches in parallel: vector similarity, BM25, graph traversal over entity links, and time-range filtering. Results are fused and reranked.
- **reflect** is an agent loop that answers from the bank. It reads mental models first, then observations, then raw facts. Banks can carry "disposition" traits (skepticism, literalism, empathy) that shape how it reasons.

Above the raw facts are three derived layers, each written by a model in the background:

- **Observations** are consolidated beliefs. After every retain, a job compares new facts with existing observations and creates, reinforces or refines them. Each observation keeps the facts it came from, with exact quotes and a proof count. When a user says they've switched from React to Vue, the observation becomes "previously a React enthusiast, now uses Vue" instead of being overwritten.
- **Mental models** are standing answers to questions you define ("what are this user's preferences?"). They're rebuilt when facts in their scope change, and reading one is a database read with no LLM call.
- **Pages** are mental models arranged in folders like a wiki. `hindsight fs mount` mirrors them to disk as Markdown files with YAML frontmatter.

Two newer pieces fill in the edges. **Knowledge banks** (24 November) store documents word for word with no LLM involved, which is plain RAG over PDFs, audio and video. **Decision models** are small models of their own, including a 0.8B classifier that decides whether a new fact restates an existing observation, is chatter, or needs the big LLM. On their eval that cut consolidation LLM calls by about 40%.

The detail that stopped me came from the CLI source. In `hindsight-cli/src/commands/fs/sync.rs`, mirrored pages are written with mode `0444` unless you pass `--writable`, and even then the sync is one-way. You can read the wiki. You can't write it.

![Two pipelines. Hindsight: sessions, commits and documents captured automatically on every Stop, an LLM extracts facts, a background job consolidates observations, another refreshes pages, and pages are mirrored one way to disk as read-only Markdown with mode 0444. My wiki: a person or agent writes a page explicitly, it is reviewed from draft to published with an expected_version check, Postgres stores the page and its versions as the source of truth, chunks with full-text search and pgvector are derived from it, and agents run hybrid search over MCP when they ask.](/assets/images/hs-direction.svg)

That's the whole comparison in one picture. In my [RAG, CAG and KAG note](/notes/2026-11-28-rag-cag-kag-agent-memory-postgres) the rule was "the canonical page stays the source of truth; everything else is derived". Hindsight flips it: extracted facts are the source, and the page is a rendering. Their docs say so directly: "A page is a projected view over processed memory, the way a database view is not a table."

## What it stores that a wiki can't

It's worth being fair here, because a few of these are things my wiki simply doesn't have.

**Capture without a decision.** My wiki holds what somebody chose to write down. Hindsight's coding-agent README makes the case well: most of a fix is derivable from the code, but the last mile depends on "a rounding rule, a retry allowlist, a tie-break policy" that was settled in a commit message or a conversation months ago. Nobody writes those into a wiki. A memory that reads every session catches them anyway. In my [Claude Code memory tests](/notes/2026-12-03-how-claude-code-remembers), auto memory saved when asked or at milestones, never on a passing mention. Hindsight saves the passing mention too.

**Two clocks.** Every fact records when the event happened and when the bank learned it. "Alice got married in June 2024", told in January 2025, can answer "what did Alice do in 2024?" and still rank as recent. A wiki page has an edit date and nothing else.

**Evidence counts.** An observation knows it's backed by five facts with quotes. A wiki paragraph looks equally sure whether one meeting said it or twenty did.

**Belief history inside the belief.** "Alice works at Meta (previously thought to work at Google)" is a richer sentence than the wiki edit that replaces one company with the other. The history lives in my page versions, but the agent reading the page doesn't see it.

**The agent's own experience.** `experience` facts ("I patched the auth bug, the test still failed") are a record of what the agent tried. A wiki is written for humans. It doesn't usually keep an agent's failed attempts.

## What the vendor's own numbers show

On 7 December, Hindsight published a response to Hatchery's argument that you don't need a memory system at all: keep every message in an immutable log, give the agent full-text search and SQL, and let a better model do the work at read time. That's close to what my wiki does for documents, so their test is the most useful thing in the repo for this question.

![Bar chart of Hindsight against a raw searchable log. LongMemEval-S: 94.6% for both, from Hatchery's chart. DolphinBench, 600 tests on Claude Haiku 5.5: Hindsight 71.3%, raw log 70.3%. CL Bench mean reward times 100: Hindsight 51.5, raw log 33.3. Median DolphinBench reply 15.2 s against 22.9 s. Building the memory cost $11, then $0.0055 a question against $0.0067, paying back after about 9,000 questions.](/assets/images/hs-vendor-bench.svg)

They ran both inside the Hermes agent on Claude Haiku 5.5. On DolphinBench, which tests recalling a user's facts from months of chat, Hindsight passed 428 of 600 and the raw log 422, and each passed tests the other missed. Their words: "For finding facts, Hatchery is right; it's a tie." Hindsight was faster (median 15.2 s against 22.9 s), because the log agent searched, read and searched again, averaging 7.2 log calls per question. Building the memory cost $11 up front. At $0.0055 against $0.0067 a question, that pays back after about 9,000 questions. They ran 600.

CL Bench is the case where learned memory earns its keep. An agent answers 40 graded questions about a database, and after question 20 the schema migrates: tables are renamed and old columns stay behind with stale values. Hindsight scored 0.515 on Haiku. The raw log scored 0.333. In one trace both agents found the new columns, but the log's search later surfaced an older session and the small model went back to the old schema. Hindsight had stored the new columns as facts and recalled those instead.

These are the vendor's tests, run with their plugin settings, and I haven't reproduced them. They also flag that a published leaderboard number for them (69.5% on DolphinBench) was wrong because of how a competitor configured it, which tells you how fragile these comparisons are. Still, the shape matches what I'd expect. For looking things up, a good search over what you already have is enough. An agent that must change its behaviour after being wrong needs something that turns experience into a lesson it keeps. Their own conclusion agrees: learned memory behaves like "a cache over the raw log", which stays the source of truth.

## Learned versus curated: how each one fails

A curated wiki fails by neglect. Nobody writes the page, or the page goes stale and contradicts the code. My Claude Code memory audit found the same pattern in a smaller store: 14 of 40 memory files untouched for over 30 days, and nothing checking whether they're still true. Hindsight's "beautifully formatted lie" line is unkind, and it's partly right.

The difference is that wiki failure is visible. A stale page has a date on it. A missing page is missing. A wrong edit is a diff with an author. You can audit neglect.

Learned memory fails by drift, and drift happens in the background. Reading the docs with that in mind, I found six places where a model changes what the agent believes without a person seeing it first:

![Table of six failure points. Entity merge: a short new name can be absorbed into an old entity; Hindsight documents it and offers stricter matching; in a wiki links are written by hand and show in the diff. Dropped document: zero facts extracted so recall cannot find it; counted in a webhook and metrics, reprocess with a wider mission; in a wiki the page exists or it doesn't. Belief rewrite: consolidation rewrites an observation; quotes, proof count and history are kept but an observation cannot be edited directly; in a wiki a change is a reviewed version. Lost correction: reprocessing a document resets your fact edits; documented; in a wiki an edit is a version nothing re-derives. Poisoned input: text in a session becomes a fact then a belief; Memory Defense scans 45 secret and PII patterns and is off by default; in a wiki agents write drafts and a person publishes. Injected at start: the coding-agent default runs reflect on the first prompt; configurable; in a wiki the agent searches when it decides to.](/assets/images/hs-trust-points.svg)

A few of these deserve more than a table row.

**Entity merges.** Resolution uses fuzzy name matching plus co-occurrence. The retain docs warn that on a bank with a lot of history, "a short new name that resembles an existing entity … can be absorbed into it instead of becoming its own entity". The memories API warns that even a hand correction can be re-matched: `Dr. Waller` onto a `Dr Wall` typo, `Alice Smith` onto `Alice`, "and because the edit succeeds normally the substitution is not obvious from the response". In a second brain full of people and projects with similar names, that's the error I'd least like to find six months later.

**Nondeterministic extraction.** If a retain mission filters out everything in a document, the document is stored but has zero memories, so recall and reflect can't find it. The docs say extraction "is not fully deterministic — a borderline document can yield facts on one run and none on the next". The retain call still reports success.

**Corrections that don't stick.** You can edit or invalidate a raw fact, and Hindsight re-consolidates around it. You can't edit an observation (`PATCH` returns 400), only its sources. And "reprocessing a document resets curation of the facts it produced". Change the mission, reprocess, and your hand fixes are gone.

**Poisoned input.** Everything the agent reads in a session can become a fact, and enough facts become a belief with a proof count. The open-source Memory Defense is a set of 45 regexes for secrets and PII, off by default. The retain API docs show a `prompt_injection` detector in an example error, but the open-source docs describe only the `sensitive_data` rule. A proof count measures how often something was said. It says nothing about who said it, or whether they meant to plant it.

Hindsight's answers to all of this are real engineering: provenance down to the quote, version history on mental models, webhooks, metrics, an audit log and reversible invalidation. But each guard reports what already happened. In my wiki, a page an agent drafts doesn't become what other agents read until someone publishes it. That's slower, and it's the property I want for knowledge I'm going to act on.

## Read before you install: the coding-agent package

The README's fastest path is `npx @vectorize-io/hindsight-coding-agents install all`. Here's what the package README (v0.9.1) says it does:

- **Where memory lives defaults to Hindsight Cloud** (`serverMode: cloud`). Without an API token it stays off rather than sending requests, and the installer asks on a terminal. A scripted install that passes a token sends your sessions to Hindsight's servers. The local option needs `uv` and an LLM key for extraction.
- **Every Stop writes the session back.** "Every Stop writes the session back, so this is what each turn costs." On a work repo, that means conversation text, including anything pasted into it, goes through an extraction LLM.
- **Every project is opted in.** "By default every project gets memory — that is what makes the plugin zero-setup." `optInPaths` limits it to the folders you list.
- **It updates itself.** Once a day, a session start checks npm and installs a newer runtime in the background (`autoUpdate`, on by default). That's a package with hooks in `~/.claude/settings.json` pulling new code from a registry without you running anything.
- **It injects at the first prompt.** The default `autoInject: "reflect"` runs a reflect synthesis and puts the result in front of the agent before it starts.
- **Memory Defense is off** unless you set a bank policy.

None of this is hidden. The README is thorough and the bare `install` command deliberately changes nothing until you name a target. For a personal side project, I'd run it in daemon mode with `optInPaths` set and `autoUpdate: false`. For a company repo, I'd check with whoever owns data handling first.

## How it compares with my Postgres wiki

Strip the vocabulary and the two systems are closer than the marketing suggests.

| | My wiki in Postgres | Hindsight |
|---|---|---|
| Store | Postgres, full-text search, pgvector | Postgres, BM25, pgvector, entity graph |
| Unit of knowledge | A page | A fact, then an observation |
| Who writes the durable layer | A person or agent, explicitly | An LLM, in the background |
| Review | Draft to published, `expected_version` on update | After the fact: edit, invalidate, history |
| Markdown | The source | A read-only projection |
| Retrieval | Hybrid search when the agent asks | Four-way search, plus automatic injection |
| Time | Edit timestamps | When it happened and when it was learned |
| Best at | Decisions, procedures, research you'll act on | Preferences, last-mile decisions, lessons from failed attempts |

The retrieval gap is smaller than it looks. Graph and temporal search are the two things I don't have, and both can be added to Postgres as tables (my [KAG note](/notes/2026-11-28-rag-cag-kag-agent-memory-postgres) sketched the entities and edges). The real gap is capture. Hindsight remembers what nobody decided to write down, and my wiki doesn't.

It also overlaps with things I already run. Its observation tree follows the [Open Knowledge Format](/notes/2026-08-06-okf-v02-agent-memory-trust-layer), so the beliefs can be exported as OKF bundles. Its knowledge banks are RAG with one useful rule: when a document and a memory disagree, reflect answers from the document and says the memory is out of date. Even Hindsight ranks curated text above learned memory when they conflict.

## Verdict: borrow one idea

**I won't adopt it as my second brain.** The things I keep in the vault are the things I need to trust: architecture, decisions, evaluations. A store where a background model can merge two people, drop a document or rewrite a belief, and tell me afterwards, is the wrong place for those. The [TencentDB and Strata comparison](/notes/2026-08-26-tencentdb-agent-memory-vs-strata-memory) came to the same split in August: capture freely, promote through review.

**I won't pass on it entirely either.** CL Bench is a fair result. An agent that has to stop repeating last week's mistake needs something that turns sessions into lessons, and my wiki only learns when somebody writes.

**The idea to borrow is consolidation with evidence, aimed at a review queue.** Concretely, for my Postgres setup:

1. A nightly job reads the day's session transcripts and extracts candidate facts, each with a quote, a session id and both timestamps.
2. It matches them against existing pages with the hybrid search I already have, and groups repeats into candidate observations with a proof count.
3. Anything that would change a published page becomes a draft revision with the evidence attached, not an edit. Anything new becomes a draft page.
4. I review the drafts the way I'd review a PR. Published pages stay the source of truth, and the agent keeps reading them through the same MCP tools.

That keeps Hindsight's best property, catching what nobody wrote down, and keeps the publish step a person owns. It also costs far less to try than a new server: a transcript reader, an extraction prompt, two columns for the second clock and a `drafts` view.

If I were building a consumer assistant that serves the same user for months, where nobody would ever curate the memory, I'd look at Hindsight seriously. The payback maths in their own post (about 9,000 questions to recover the build cost) points the same way: learned memory pays when one bank is read many times. For a second brain I need to trust, the model can propose and I decide what gets published.

## Caveats

- **I didn't install or run it.** Everything about behaviour comes from the docs, the coding-agents README and a few source files at commit `fe2a6dd`. The repo moves fast; defaults may change.
- **The benchmark numbers are the vendor's.** DolphinBench, CL Bench and TriageBench were run by Hindsight on its own plugin settings. The LongMemEval-S tie comes from Hatchery's chart, with a different answer model and grader.
- **Star counts aren't evidence.** The 2,235-star day comes from one trends digest; other trackers count differently. Hindsight shipped a "Wrapped 2026" share campaign with Cloud-credit gifts on 2 December, and I can't say how much of the spike came from that.
- **The wiki side is a design, not a benchmark.** The comparison is with the setup in my October and November notes. I haven't measured it against Hindsight.

## References

- Hindsight: [repository](https://github.com/hindsightai/hindsight), [docs](https://hindsight.ai/oss), [RAG vs memory](https://hindsight.ai/oss/developer/rag-vs-hindsight), [observations](https://hindsight.ai/oss/developer/observations), [pages](https://hindsight.ai/oss/developer/pages), [mental models](https://hindsight.ai/oss/developer/mental-models), [knowledge banks](https://hindsight.ai/oss/developer/knowledge-banks), [Memory Defense](https://hindsight.ai/oss/developer/memory-defense), [coding agents integration](https://hindsight.ai/oss/sdks/integrations/coding-agents)
- Paper: Latimer et al., [Hindsight is 20/20: Building Agent Memory that Retains, Recalls, and Reflects](https://arxiv.org/abs/2512.12818), arXiv:2512.12818, December 2025
- Hindsight blog: [The bitter lesson of the bitter lesson for agent memory](https://hindsight.ai/oss/blog/2026/12/07/bitter-lesson-of-the-bitter-lesson) (7 December 2026)
- Hatchery: [The bitter lesson for agent memory](https://hatchery.build/blog/the-bitter-lesson-for-agent-memory)
- Benchmarks: [LongMemEval](https://arxiv.org/abs/2410.10813), [Agent Memory Benchmark](https://agentmemorybenchmark.ai/)
- Trending: [AI Open Source Trends 2026-12-11](https://github.com/HuggerHustle/ai-radar/issues/449), [grokguide GitHub news](https://grokguide.jp/en/news/github/)
- Earlier on this site: [How Claude Code remembers](/notes/2026-12-03-how-claude-code-remembers), [Claude-BugHunter, read before you install](/notes/2026-12-05-claude-bughunter-skill-bundle-audit), [TencentDB Agent Memory and Strata Memory](/notes/2026-08-26-tencentdb-agent-memory-vs-strata-memory), [OKF v0.2 gives agent memory a trust layer](/notes/2026-08-06-okf-v02-agent-memory-trust-layer), [Durable team agent memory with PostgreSQL and MCP](/notes/2026-10-14-postgres-mcp-team-agent-memory), [RAG, CAG and KAG on one Postgres](/notes/2026-11-28-rag-cag-kag-agent-memory-postgres)
