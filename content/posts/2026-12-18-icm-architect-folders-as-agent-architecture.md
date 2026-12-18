---
title: "ICM and icm-architect: when the folder is the agent framework"
date: 2026-12-18
tags: [icm, context-engineering, ai-agents, agent-skills, agents-md, agent-memory, workflow]
series: ai-engineer-with-claude
series_order: 1
summary: "icm-architect is an agent skill with about 13,400 GitHub stars that turns a process into an ICM workspace: numbered folders for stages, a CONTEXT.md contract per folder, plain files as state, and a check after every step. I read the ICM paper, the skill and the authors' follow-up benchmark. Each stage loads about 5,000 tokens where one big prompt loads about 42,000. A folder memory answered LongMemEval questions for 95% less than long context, but scored 0.744 against 0.872 on 39 questions, a gap too small a sample to settle. Where it fits next to LangGraph, Agent Skills, AGENTS.md, Spec Kit and Karpathy's LLM wiki, and what my own repo's AGENTS.md looks like by its rules."
---

[icm-architect](https://github.com/RinDig/icm-architect) kept showing up in my feeds this month. It's an agent skill, one `SKILL.md` plus references, templates and four Python scripts, and as of today it has about 13,400 stars on GitHub. It was created on 18 July 2026 and last pushed on 24 October. The protocol it builds on, [Interpretable Context Methodology](https://github.com/RinDig/Interpretable-Context-Methodology), has about 1,800. The skill got roughly seven times the attention of the method it packages, which tells you most people met ICM through the skill.

The pitch, from the README: "ICM replaces orchestration code with structure: numbered folders carry sequencing, hierarchy carries context scoping, plain markdown files carry state." One agent reading the right files at the right moment does the job of a multi-agent framework, and a person can open any folder and see what state the run is in.

I read the paper, the skill and a benchmark the same authors published later, and I ran the skill's rules against this repo. Short version:

1. **ICM is a naming convention for context engineering.** Stages are folders, each folder has a contract saying which files to load, and every output is a file someone checks before the next stage reads it.
2. **The token numbers are real and large.** The paper's example stages load about 5,000 tokens each, where a single prompt holding everything loads about 42,000.
3. **The quality evidence is thinner than the marketing.** The paper ran no head-to-head quality test. The later benchmark found folder memory 95% cheaper than long context, with accuracy of 0.744 against 0.872 on 39 questions.
4. **Most of the ideas are already in tools I use**: AGENTS.md, Agent Skills, spec-driven development, my own trinary-agents workflow. ICM's contribution is writing them down as one method with a check after every step.

## What the term means

ICM comes from a March 2026 paper by Jake Van Clief and David McDermott (Eduba and the University of Edinburgh): [Interpretable Context Methodology: Folder Structure as Agent Architecture](https://arxiv.org/abs/2603.16021). The arXiv listing's abstract still calls it "Model Workspace Protocol (MWP)"; the v2 PDF renamed it. If you see MWP somewhere, it's the same thing.

The paper's argument starts from frameworks. CrewAI, LangChain and AutoGen handle multi-step orchestration well, but changing the order of steps, swapping a prompt or skipping a stage means editing code and redeploying. For work that runs in sequence with a person reviewing each step, the authors say that's more machinery than the problem needs. Put each stage's prompt and context in a folder, and one agent can read its way through the stages.

![Two panels showing the same research, script and production workflow. Left: a framework with an orchestrator.py holding ResearchAgent, ScriptAgent and ProductionAgent classes, state in memory that needs logging to see. Right: an ICM workspace folder with AGENTS.md, stages 01_research, 02_script and 03_production each holding CONTEXT.md and output/, plus _shared, _tools and _templates, with a check between stages. Table below, from the paper's Table 1: to change stage order, edit code and redeploy versus rename folders; to change a prompt, edit agent config in code versus edit a markdown file; to see intermediate state, add logging versus open the folder.](/assets/images/icm-framework-vs-folder.svg)

The mapping is direct. Stage order is the folder numbering. Context scoping is the folder hierarchy. State is the files on disk. A handoff is one stage's `output/` folder being the next stage's input. The paper ties this to old ideas on purpose: McIlroy's Unix pipes, Make's files as coordination, multi-pass compilers with readable intermediate forms, and Knuth's literate programming, since the `CONTEXT.md` that instructs the agent is also the documentation a new colleague reads.

## The five layers

The part I found most useful is the layer model. Each file in a workspace answers one question, and a step loads the layers top-down, stopping at what its contract names.

![Five layers stacked. L0 AGENTS.md, where am I, 300 to 800 tokens. L1 root CONTEXT.md, where do I go, 200 to 500 tokens. L2 stage CONTEXT.md, what do I do, 200 to 500 tokens, the control point. L0 to L2 are the catalog, which routes and holds no content. L3 references and _shared, what rules apply, 500 to 2,000 tokens, the factory, same every run. L4 output and run artifacts, what am I working with, size varies, the product, new every run. One step's whole load stays under about 8,000 tokens.](/assets/images/icm-layers.svg)

Two distinctions do most of the work.

**Layer 2 is the control point.** Each stage's `CONTEXT.md` has an Inputs list with exact paths, split into working files (this run) and reference files (every run), and a "Do NOT load" line. Without it the agent either loads everything or guesses. With it, what the model saw at step 2 is written down and editable. A contract from the skill's own reference looks like this:

```markdown
# 02_script - turn research into a script

## Inputs
- Working (this run): `../01_research/output/research.md`
- Reference (every run): `../../_shared/voice.md`
- Reference (every run): `references/structure.md`

Do NOT load: other stages' references, earlier runs, the whole `_shared/` folder.

## Process
1. If an input is missing or empty, stop and say which.
2. Draft to the structure in structure.md, in the tone of voice.md.

## Outputs
- `script_draft.md` -> `output/`

## Check
A person reads the draft aloud and confirms the argument order survived.
```

**Layers 3 and 4 are factory and product.** Reference material (voice guide, schema, design system) stays the same across runs and should be obeyed. Working material (last stage's research, a draft) is new each run and should be transformed. The paper's claim is that mixing the two in one undifferentiated prompt makes the model sort them itself, and separating them by folder hands it context that's already sorted. That's a plausible claim. The paper says plainly that nobody has measured it.

## What it's trying to solve

Three problems, in the order the paper gives them.

**Context bloat.** If one prompt carries every stage's instructions, every reference file and every earlier output, most of the window belongs to steps other than the one running. The paper's figure for its script-to-animation workspace:

![Bar chart of tokens per stage. 01 research about 4,900, 02 script about 5,500, 03 production about 5,600, all under an 8,000-token budget per step. A monolithic prompt loading every stage's instructions, all references and all prior outputs: about 42,000 tokens. The paper calls these representative counts and ran no accuracy comparison.](/assets/images/icm-context-per-stage.svg)

That's about 7.5 times less per step. The argument leans on [Lost in the Middle](https://arxiv.org/abs/2307.03172) (Liu et al.), which found models get worse at using information buried in long contexts. Anthropic's [context engineering post](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) calls the same effect context rot. ICM's answer is to never load the tokens rather than compress them afterwards. I wrote about what context rot looks like in a long coding session in [an earlier post](/notes/2026-05-23-context-degradation-in-coding-sessions). Splitting work by folder is one structural fix for it.

**Opacity.** In a framework, the state between steps is message arrays in memory, and seeing it means adding tracing. In ICM every intermediate result is a file. The paper calls it a "glass-box" workflow and points out that the EU AI Act's human-oversight rules ask for staged review and audit trails, which a folder of numbered outputs produces as a side effect. The authors stop short of calling that compliance, which is the right call.

**Who can change it.** Editing a markdown contract needs a text editor. The paper reports three community members with no coding background building and running workspaces that produced ten-minute animated videos. That's three people, self-reported, but it's the claim I find most believable: a non-developer can change "keep scripts under 90 seconds" in a file they can read.

## Every step ends at a check

The skill pushes one rule harder than the paper: invariant 6, "every step ends at a check". A check is a person, a script or a small model. A check that isn't a person writes `check.md` next to the output with `pass` or `fail: <why>` on the first line, and a fail stops the run there.

![Top: pipeline of 01 research, 02 script, 03 production, each followed by a check; a non-human check writes check.md with pass or fail and a fail stops the run. Bottom: share of practitioners who edited each stage's output, self-reported by 33 people: about 92% at research, about 30% at script, about 78% at production, a U shape. 30 of 33 described this pattern.](/assets/images/icm-pipeline-checks.svg)

The bottom half is the paper's most interesting observation. Of 33 practitioners using multi-stage workspaces, 30 described the same pattern: heavy editing at stage 1 (choosing the angle), light editing in the middle (constrained by the first output and the reference files), heavy editing at the end (catching drift from earlier decisions). The numbers come from conversations in an invite-only community of 52, not from logs, and the paper says so.

It matches what I see in my own workflow. In [trinary-agents](/notes/2026-12-16-software-factories-and-trinary-agents) most of my edits land on the plan, before any code, and on the final acceptance, after it. The skill's advice follows from that: surface the expensive judgement call (an outline, a structure plan) as an editable file before the downstream work, because that's where a correction costs least.

## What icm-architect adds

The paper describes one shape, a pipeline. The skill generalises it into three primitives and five recipes:

- **Sequence**: numbered folders, each step's output the next step's input.
- **Shelf**: a folder of same-shaped files, each copied from one template.
- **Catalog**: a small file that points down and holds no content (`AGENTS.md`, a `CONTEXT.md`, a generated index).

It has two modes. **Build** interviews you about your process ("Where do you stop and check something before continuing?") and turns your pauses into stage boundaries. **Restructure** audits an existing folder, classifies every file as catalog, contract, factory, product or dead, finds what links to each file before proposing a move, and only migrates after you approve the map. It copies, verifies hashes, then removes. It even warns that renaming a file to `CONTEXT.md` on macOS or Windows silently overwrites an existing `context.md`, which reads like a lesson from an actual incident.

Each result is validated with a **walk test**: an agent with no memory opens the root and must find where it is and where to go within the entry file plus two more reads, state status from files alone, and keep any one step under about 8,000 tokens. The bundled `links.py` checks that every link and Inputs path resolves.

## Real use cases, mapped to the five forms

The forms are where ICM meets what people are building right now.

| Form | Built from | What it looks like in practice |
|---|---|---|
| **Pipeline** | a sequence | The paper's script-to-animation workspace (research → script → Remotion code) and a five-stage course-deck builder. Weekly client reports. My [pre-market summary pipeline](/notes/2026-05-15-pre-market-summary-pipeline) is this shape, built from chained skills instead of folders. |
| **Record library** | a shelf with a status line per record | One folder per client, candidate or deal, each copied from a template, with a generated `_index.md` of statuses. Agent memory per user fits here too. |
| **Knowledge bundle** | linked notes, often filled by a pipeline | Second brains and team wikis. Karpathy's [LLM wiki](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) (April 2026) is this pattern: an LLM maintains interlinked markdown between you and your sources, steered by an AGENTS.md. The skill's variant builds lectures from transcripts and fails any quote that `quotes.py` can't find verbatim in its source. |
| **Context map** | shelves of teams, processes and data | The AI-readiness audit consultancies sell. Each process node scores value 1–5 and pain 1–5 with `consumes:`/`produces:` links, and high value plus high pain marks a pilot. A pattern counts only after three teams show it independently. |
| **System map** | object and process cards plus an impact index | Onboarding a coding agent to a repo it will edit: what each noun is, what moves if you touch it, which code is live, leftover or "ghost". It suggests an AST tool to draft the inventory, the same job [codegraph](/notes/2026-05-20-codegraph-for-agentic-codebase-work) does for me. |

The memory case has numbers, which is why I'm giving it its own section.

## The one benchmark: memory as a folder

In August the same authors (with Kay Kumar) published [The Cost of Remembering](https://github.com/RinDig/cost-of-remembering), which tests ICM as long-term memory on [LongMemEval](https://github.com/xiaowu0162/LongMemEval). An agent reads one conversation at a time and files notes into folders following ICM conventions. Later it answers questions by walking the folders. The comparison is putting the whole history (48 sessions) in the context window. A third arm gives the same model the same tools and an empty folder with no conventions.

![Three bar panels on 39 LongMemEval questions with Claude Sonnet 5. Accuracy: long context 0.872, ICM folder 0.744, folder without conventions 0.615. Tokens read per question: 184,186, 5,314 and 4,540. Dollars per question: 0.372, 0.0177 and 0.0154. Long context versus ICM: 8 against 3 discordant questions, p 0.227, not significant. Long context versus no conventions: p 0.021.](/assets/images/icm-cost-of-remembering.svg)

The README's headline is that the folder and long context are "statistically indistinguishable" on accuracy while the folder reads 97% fewer tokens and costs 95% less. The cost half holds up: 5,314 tokens and $0.0177 per question against 184,186 tokens and $0.372. The accuracy half needs reading carefully. On 39 questions, long context got 0.872 and the folder 0.744, five more wrong answers. A McNemar test gives p = 0.227, so the sample can't tell them apart. It can't show they're equal either. The authors say the accuracy ranking "reversed twice as the sample grew from 5 questions to 39" and that the two halves of the paper "do not deserve equal confidence". I'd trust the cost numbers and treat the accuracy numbers as open.

The cleanest result in that table is the third arm. Same model, same tools, no conventions: 0.615, and that one is significantly worse than long context (p = 0.021). The conventions are doing measurable work. A folder alone isn't enough; it has to be a folder with a schema.

Building the memory isn't free. It costs $2.46 per 48-session history, so the folder only wins if you ask enough questions:

![Line chart of cumulative cost over 0 to 20 questions. Long context rises at 0.372 dollars per question to 7.44 dollars at 20. The ICM folder starts at 2.46 dollars of build cost and rises at 0.0177 per question to 2.81 dollars at 20. The lines cross at about 6.9 questions and 2.58 dollars.](/assets/images/icm-breakeven.svg)

Break-even is about 7 questions. For a personal assistant answering many questions over a history that keeps growing, that's quickly passed. For a one-off question about a long document, long context is cheaper and more accurate. Prompt caching would shrink the long-context bill, and the chart ignores it, so the real crossover sits later than 7.

## What it's comparable to

ICM sits in a crowded neighbourhood. Here's where I'd place it:

![A two-axis map, my placement. Horizontal: workflow logic in code on the left, in plain files on the right. Vertical: human check optional at the bottom, required at the top. Bottom left: LangGraph, CrewAI, AutoGen, and Make, dbt, Airflow; LangGraph's interrupt adds a gate. Bottom right: AGENTS.md and CLAUDE.md, Agent Skills, Karpathy's LLM wiki and Claude's memory tool. Top right: Spec Kit and Kiro specs, my trinary-agents, and ICM at the top corner. MCP is off the map as a different layer.](/assets/images/icm-landscape.svg)

| Comparable to | What's the same | What's different |
|---|---|---|
| **LangGraph, CrewAI, AutoGen** | Multi-step agent work with handoffs | Orchestration in code. They do retries, branching and parallel agents, which ICM leaves to a person or doesn't do. |
| **Make, dbt, Airflow** | Files or tables as the handoff between steps; dbt's `ref()` declares inputs much like a contract's Inputs list | No language model inside, and no human gate by default. The paper names Make as a direct ancestor. |
| **AGENTS.md / CLAUDE.md** | A markdown entry file the agent reads first | ICM's L0 is one of these, but limited to routing and about 60 lines. Most real AGENTS.md files carry content (mine included, below). |
| **Agent Skills** | Markdown loaded only when needed | A skill is one capability loaded on demand. ICM is the workspace a sequence of steps runs through. icm-architect itself ships as a skill. |
| **Spec Kit, Kiro specs** | Spec, plan and task files reviewed before code | Scoped to software features. ICM is for any repeated knowledge work. |
| **LLM wiki, Claude's memory tool** | Long-term memory as markdown files | Anthropic's [memory tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool) gives Claude a `/memories` directory with no structure. ICM supplies the structure, which is the 0.615 → 0.744 gap above. |
| **RAG with a vector store** | Fetch only what a question needs | Retrieval by embedding similarity, not by following links an agent or person wrote. The benchmark used no embeddings at all. |
| **MCP** | Gives a model what it needs | Different layer: MCP standardises tool calls. An ICM stage can use MCP tools and scope which ones each stage loads, a point the paper makes itself. I compared MCP with UTCP [here](/notes/2026-12-15-utcp-deep-dive-vs-mcp). |

Seen this way, ICM doesn't invent much. Unix pipes, Make and literate programming are fifty years old, and AGENTS.md, skills and spec files were already converging on "markdown on disk, loaded on demand". What ICM adds is a name, a layer model with token budgets, and a rule that every step stops at a check.

## The walk test on my own repo

I ran the walk test's first questions against this blog's repo. One part passes already: `CLAUDE.md` here is the single line `@AGENTS.md`, which is exactly the pointer the skill prescribes for Claude Code.

The entry file fails. `AGENTS.md` is 182 lines and about 12,900 characters, roughly 3,200 tokens at four characters a token. Invariant 2 asks for under 60 lines that route and hold no content. Mine holds the content:

| Section of my AGENTS.md | ~Tokens | Needed when writing a post? |
|---|---|---|
| Writing guidelines | 1,270 | yes |
| Playground mocks | 1,030 | no |
| Coding guidelines (git, scope) | 570 | partly |
| Project context | 355 | yes |

Writing this post, about a third of that file was about mock data refreshes I didn't need. That's not a crisis at 3,200 tokens. But it's the monolithic-prompt problem in miniature, and it grows with every rule I add. The ICM version is a routing table pointing to `docs/writing.md`, `docs/git.md` and the mock design guide. That last one already exists as `scripts/mocks/template/README.md`, so the mocks section is half-converted already. I'm not changing it in this post's branch, but it's on my list.

## Where it falls short

The paper is unusually upfront about its limits, and I'd add a few of my own.

- **No controlled quality comparison.** The paper says it ran no test of scoped context against a monolithic prompt on the same tasks. The 42k-versus-5k chart is about tokens, not output quality.
- **One model family.** Everything ran on Claude Opus 4.6 and Sonnet 4.6. The protocol is model-agnostic on paper. Nobody has shown other models behave the same.
- **Self-reported evidence.** The U-curve and the adoption stories come from an invite-only community, and the named external deployments are under NDA.
- **Bigger windows weaken the token argument.** The paper asks this itself: if a model attends reliably to 200,000 tokens, scoped loading matters less. The benchmark's 0.872 for long context points the same way. The arguments that survive are the human ones: readable state, editable prompts, checks.
- **"One agent replaces a multi-agent framework" is only true for the work it was built for.** The paper's own limits section lists real-time agent collaboration, many concurrent users and automated branching mid-pipeline as cases that need framework code. The skill repeats this. I'd keep that list in mind before converting anything.
- **The packaging.** The method comes with a Skool community and repos that say "built on ICM™". The protocol is MIT-licensed, and none of this changes what's in the files, but it's worth knowing the README is also a funnel.

The skill's own guardrail is the best advice in it: "A workspace for a thing done twice is scaffolding, not architecture." The ladder goes chat, then a saved prompt or skill, then folders and one agent, and you only climb when the rung below repeats. For my blog posts I'm one rung below ICM, with a long AGENTS.md and a few skills. For the stock pipeline, which runs every trading day with the same stages and a check I already do by eye, I think a numbered workspace would pay for itself.

## References

- [RinDig/icm-architect](https://github.com/RinDig/icm-architect): the skill (`SKILL.md`, `references/core.md`, `references/forms.md`, `references/system-map.md`, `references/bundle-from-sources.md`, templates and scripts)
- [RinDig/Interpretable-Context-Methodology](https://github.com/RinDig/Interpretable-Context-Methodology): the protocol repo
- Van Clief & McDermott, [Interpretable Context Methodology: Folder Structure as Agent Architecture](https://arxiv.org/abs/2603.16021), arXiv:2603.16021 (v2, March 2026)
- [RinDig/cost-of-remembering](https://github.com/RinDig/cost-of-remembering): The Cost of Remembering, filesystem memory against long context on LongMemEval (tables in `paper/tables/`)
- Wu et al., [LongMemEval](https://arxiv.org/abs/2410.10813), ICLR 2025, and [its repo](https://github.com/xiaowu0162/LongMemEval)
- Liu et al., [Lost in the Middle: How Language Models Use Long Contexts](https://arxiv.org/abs/2307.03172)
- Anthropic, [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)
- Anthropic, [Memory tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool) docs
- Andrej Karpathy, [LLM wiki gist](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f)
- [Agent Skills](https://agentskills.io) format
- Related posts here: [context degradation in coding sessions](/notes/2026-05-23-context-degradation-in-coding-sessions), [software factories and trinary-agents](/notes/2026-12-16-software-factories-and-trinary-agents), [pre-market summary pipeline](/notes/2026-05-15-pre-market-summary-pipeline), [codegraph](/notes/2026-05-20-codegraph-for-agentic-codebase-work), [UTCP vs MCP](/notes/2026-12-15-utcp-deep-dive-vs-mcp)
