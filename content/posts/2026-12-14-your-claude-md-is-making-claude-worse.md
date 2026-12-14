---
title: "Your CLAUDE.md is making Claude worse: instructions written for weaker models"
date: 2026-12-14
tags: [claude, claude-code, ai-agents, prompt-engineering, agent-harness, context-engineering]
summary: "Most CLAUDE.md files were written to patch gaps in older models: they forgot to check their work, didn't plan, ignored soft instructions. Anthropic's 'Unhobbling agent harnesses' post shows those same patches now cost 11% to 89% more per task with no accuracy gain on newer Claude models. Which gaps closed, why the old rules now get in the way, how to rewrite them, where the advice stops (Microsoft's FreeHand paper shows Sonnet 5.5 still does better with Claude Code's structure), and what an audit of my own 2,066-word AGENTS.md found."
series: ai-engineer-with-claude
---

# Your CLAUDE.md is making Claude worse: instructions written for weaker models

This is the eighth note in the **AI engineer with Claude** series. The [fourth](/notes/2026-12-03-how-claude-code-remembers) looked at how Claude Code remembers across sessions, and CLAUDE.md was one of the five layers. This one asks whether what I put in that layer still earns its place.

On 8 December, Lance Martin published [Unhobbling agent harnesses](https://claude.dev/blog/unhobbling-agent-harnesses/) on Anthropic's developer blog. The subtitle is "Common anti-patterns to avoid", and the list reads like the table of contents of a typical CLAUDE.md: double-check your work, think step by step, follow this process, IMPORTANT, MUST, always delegate X to the specialist. The post's claim is that these were good advice for the models they were written for and are now a tax on the models we actually run.

My own `AGENTS.md` for this site is 2,066 words of body text, about 3,600 tokens, loaded into every session. Claude reads it before it reads my first message. So I read the post with a pencil in hand.

Short version:

1. **CLAUDE.md started as a patch kit.** Older models declared work done without checking, didn't plan, skimmed soft instructions and lost the thread on long tasks. Each rule we wrote covered one of those gaps.
2. **The gaps closed, the patches stayed.** Opus 5 checks its own work unprompted, thinking is always on in Opus 5.5, and Claude Code cut over 80% of its own system prompt for Opus 5 and Fable 5 with no measurable loss on coding evals.
3. **Stale patches cost money, not accuracy.** On Anthropic's toy support desk, four old patterns raised cost per ticket by 11%, 23%, 55% and 89%. None improved accuracy.
4. **The fix is to explain, not to delete everything.** Give the goal, the reason and what "done" looks like. Keep facts the model can't find out, real limits, and hard approvals.
5. **Under-instruction also fails.** A token budget too small for the task cut late-shift resolution from 100% to 41%. Resource signals need to be more honest, not quieter.
6. **Microsoft's FreeHand reaches the same answer from outside Anthropic,** and it shows where the advice stops: with Opus 5.5 a 202-word prompt beat Claude Code, but with Sonnet 5.5 Claude Code won.

## Why CLAUDE.md looks the way it does

Go back two or three model generations and the failure modes were predictable. You asked for a feature; the model wrote it, said "done" and never ran it. You asked a hard question; it answered off the top of its head. You wrote "please avoid changing unrelated files" in the middle of a paragraph and it changed them anyway, because a mild sentence in a long prompt didn't register.

The fixes were obvious and they worked. "Always run the tests before saying you're done." "Think step by step inside `<thinking>` tags." Numbered process lists. Capital letters for the rules that mattered. A reviewer agent after each stage. A specialist sub-agent for research, because one context couldn't hold everything. Hide the deadline so the model doesn't panic.

Each of these was an engineering response to a measured gap. The problem is that a CLAUDE.md file has no expiry date. It gets appended to, rarely pruned, and copied from repo to repo. My own `AGENTS.md` has been edited 16 times since June, and every edit added lines.

## The sweet spot moves

The post's central picture is a "goldilocks zone" for structure, and it's the clearest way to think about this.

![Illustrative chart with two hump-shaped curves of task success against the amount of harness structure. The older model peaks at a high level of structure. The newer model peaks higher and at much less structure. A harness tuned to the older model sits on the falling right side of the newer curve: it still works, but below the newer model's peak, and it costs extra steps. Curve shapes are illustrative; no measured values are plotted.](/assets/images/uh-goldilocks.svg)

With too little structure, any model drifts. With too much, it spends its effort following your scaffolding instead of solving the problem. The peak sits somewhere in between, and it's different for each model. A newer model peaks higher and further to the left: it needs less help to do better.

The trap is the point marked on the chart. Your old CLAUDE.md, tuned for the older model's peak, still *works* on the new one. Nothing breaks, so nothing prompts you to look. You just get less than the model can give, and you pay for steps it no longer needs. That's why this is easy to miss: the failure is a cost line and a quality ceiling, not an error.

## Every rule was a patch for a gap

Lining up each habit with the gap it was written for makes the audit mechanical.

![Table of six rows. Declared done without checking: patched with "double-check your work"; newer models check their own work from Opus 5; upgrade to completion criteria and one final check. Shallow answers: patched with brainstorm tags and think tools; newer models think by default, always on in Opus 5.5; upgrade by raising effort and deleting scripted reasoning. Wandered and broke things: patched with step-by-step process; newer models plan their own work; upgrade to goal, reason and done-criteria, with steps only where order matters. Ignored soft instructions: patched with IMPORTANT, MUST, CRITICAL; newer models follow plain instructions; upgrade to a plain sentence with the reason. Lost track of big tasks: patched with fixed specialist sub-agents; newer models split work by context; upgrade by saying when delegation is worth it. Could not pace itself: patched by hiding limits; newer models respond to real time and tokens; upgrade by showing the real clock and budget.](/assets/images/uh-gap-map.svg)

Taking them one at a time, with what Anthropic's own docs now say:

**Verification rituals.** The [Opus 5 prompting guide](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5#task-scope-and-over-verification) is blunt: "Claude Opus 5 verifies its own work without being told to." If your prompt says "include a final verification step for any non-trivial task" or "use a subagent to verify", it says to remove them, because they "cause over-verification" and removing them "reduces wasted tokens with no loss in quality." The model was already checking. Your rule makes it check twice.

**Reasoning scaffolds.** Before built-in thinking, `<brainstorm>` tags and dedicated think tools gave the model room to plan. Interleaved thinking in the Claude 4 models made most think tools unnecessary, and in Opus 5.5 thinking is always on. The [Opus 5.5 guide](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5) now says to remove instructions asking the model to write its reasoning in the response, and warns such prompts "might be declined with the `reasoning_extraction` category." This scaffold went from useless to an actual failure mode. If answers look shallow, raise the [effort](https://platform.claude.com/docs/en/build-with-claude/effort) setting instead.

**Process prescriptions.** This is the biggest one by volume. Claude Code's own team [removed over 80% of the system prompt](https://claude.dev/blog/the-new-rules-of-context-engineering-for-claude-5-generation-models/) for Opus 5 and Fable 5 "with no measurable loss on our coding evaluations." One example: the TodoWrite tool description shrank from about 9,100 characters of when-to-use lists to one line. Another: an old rule to default to no comments became "Write code that reads like the surrounding code: match its comment density, naming, and idiom." The new version states an outcome and lets the model look at the code. The old one was a guess about what the code would need.

The Fermat's Last Theorem formalisation project is the strongest data point here. The first run organised its agents with a purpose-built coordination tool. A later run swapped that for plain git and a shared SQL database and let an early Fable 5.2 work out its own coordination. It "finished faster and used one-third of the output tokens." The lead agent invented its own tables for announcing, assigning and landing work.

**Boosters.** IMPORTANT, MUST and CRITICAL existed because older models skimmed. A newer model follows a plain sentence, so the post calls boosters a secondary, uncalibrated signal: the capitals say something deserves extra effort without saying what. The model has to guess what. "Be extra careful on every ticket" made Claude add a refund-history check on every refund ticket, which is a sensible reading of an instruction that didn't say what "careful" meant.

**Fixed sub-agent roles.** Pre-defined specialist teams that mirror an org chart did worse than expected. The post says that across enterprise deployments, a single agent that loads skills to manage its own context "often outperformed" a predefined team of specialists.

## What the stale patches cost

The post tests each pattern on a small support-desk benchmark: plant one anti-pattern, run the tickets, compare cost and accuracy against the clean harness.

![Bar chart of cost per ticket on Anthropic's toy support-desk benchmark, without and with each planted pattern. Re-checking the order after every refund or escalation: 1.59 to 1.95 cents, up 23%. A reviewer model on every tool call: 1.81 to 3.42 cents, up 89%. Mandating a specialist sub-agent for fact-finding: 1.63 to 2.52 cents, up 55%. Adding "be extra careful on every ticket": 1.59 to 1.77 cents, up 11%. None of the four improved accuracy.](/assets/images/uh-cost.svg)

The pattern is the same in all four. Cost goes up, accuracy doesn't. The mandated specialist is the instructive one: the specialist ran its own lookups, and then Claude often looked up the same order again anyway. You pay for both.

When they planted eight patterns (five in the prompt, three in the harness) and then ran Anthropic's audit tools to remove them, cost per ticket fell from 2.23 to 1.72 cents, 23% lower, and accuracy rose from 99.1% to 99.9%. The authors add the caveat themselves: "We planted these patterns ourselves, so treat this as illustrative."

Cents per ticket sound small. They compound across every ticket, every session, every developer. A CLAUDE.md is a prompt prefix you pay for on every turn of every session, and the instructions in it shape how many tool calls and tokens follow.

## A second opinion from outside Anthropic: FreeHand

All of the numbers above come from Anthropic testing its own models on its own benchmark. Ten days ago I wrote about [FreeHand](/notes/2026-12-04-freehand-minimal-agent-harness-vs-pi-opencode), Microsoft Research's agent harness, and its paper reaches the same conclusion from the other side. FreeHand gives the model a 202-word prompt that describes the environment and sets no rules, one `bash` tool, a transcript the model can edit, and a meter line for tokens, cost and time.

Measured by what each harness sends before the model sees the task, Claude Code is not the worst offender, but it's far from the bottom:

![Bar chart of each harness's static prefix in tokens, with default tool count. Codex CLI about 15.1K tokens and 23 tools; Gemini CLI 9.5K and 16; Claude Code 8.5K and 22; DeepSeek Harness 6.5K and 34; OpenCode 5.2K and 10; Pi 1.2K and 4; FreeHand about 350 tokens and 1 tool.](/assets/images/freehand-harness-prefix.svg)

Claude Code's 8.5K is after the 80% cut described earlier, and the paper counts "38–199 runtime reminders per task" on top. Your CLAUDE.md is added to that. With GPT-6-astra and Opus 5.5 across ten benchmark settings, FreeHand averaged 63.2% at $3.23 a task. The first-party harnesses, Codex and Claude Code, averaged 58.4% at $6.70.

Three things in that paper line up with Lance Martin's post:

- **Rules cost more than they return.** Putting Codex's prompt and tools back into FreeHand's loop dropped accuracy on Agents' Last Exam from 67.5% to 63.7% and raised cost 68%. That's the same direction as the support desk, measured by a different team on a different benchmark.
- **Honest resource signals help.** FreeHand's meter line shows the model its context size, cost and elapsed time after every turn. That's the "show real limits" advice built into the harness.
- **General tools beat narrow ones.** One `bash` tool, plus MCP reached through the shell, is the post's "shell, SQL" recommendation taken all the way.

FreeHand is a harness and CLAUDE.md is a file, so the comparison isn't exact. The lesson carries over anyway: a harness's built-in rules and your own CLAUDE.md are the same kind of thing, a prefix of instructions the model reads every turn. FreeHand removes the first. You control the second.

The paper also contains the most useful limit I've found on all this advice, in the next section.

## The limit: less instruction is not always better

It would be easy to read all this as "delete your CLAUDE.md". The post's own data says otherwise. The worst result in it comes from giving the model too little signal, not too much.

![Bar chart. With a 6,000-token budget shown as a countdown for a 12-ticket shift, Claude resolved 41% of late-shift tickets (37 of 90, the last five tickets of each shift over 18 shifts). With a 40,000-token budget it resolved 100% (90 of 90). The budget was not enforced; Claude rationed itself and wrote hand-off notes nothing picked up. A 59-point drop.](/assets/images/uh-budget.svg)

They gave Claude a 6,000-token budget for a 12-ticket shift and showed it as a countdown. Nothing enforced it. Claude believed it, rationed itself, and wrote hand-off notes for a next shift that didn't exist. Late-shift tickets resolved dropped to 41%, against 100% with a 40,000-token budget. Budgets sized for an older model are a particular risk now: thinking used to be off by default on Opus models and is always on in Opus 5.5, so the same task uses more tokens.

Time works the same way. The Opus 5.5 guide says the model "is highly responsive to information about elapsed time", and suggests a harness line as plain as `elapsed 340s / 1200s`. Without it, Claude may start work it can't finish or stop early. The guide also notes the budget is advisory: "if you need a hard stop, keep your own timeout."

The other limit is the model itself. FreeHand's paper reports a reversal: with cheaper models, the first-party harness wins on Terminal-Bench 4. Claude Code beat FreeHand with Sonnet 5.5, 41.6% against 34.9%, and Codex and DeepSeek's own harness won with their smaller models too. The paper calls it going "from crutch to cage". This is the goldilocks chart with real numbers: a smaller model's sweet spot sits further right, and the structure that holds back Opus 5.5 still carries Sonnet 5.5. If a team shares one CLAUDE.md across models, pruning it for the biggest one may cost the smaller one.

So the rule isn't "say less". It's "say true things the model can't see for itself, and stop saying things it already knows". The rest of the post's guidance follows from that:

- **Keep** facts the model can't discover: your stack, your commands, where files go, which branch to use, who approves merges.
- **Keep** hard limits and required approvals as backstops. The post is explicit that these stay.
- **Keep** narrow tools that enforce a boundary, or that your evals show are useful.
- **Show** real limits: actual time, actual token budget, and whether to finish fast or use what's available.
- **Give** unattended runs a way to report problems (a missing file, a bad credential, a tool that fails silently).

## Auditing my own AGENTS.md

My `AGENTS.md` mixes repo facts with behaviour rules. I counted the body words in each section and sorted them by what they're for.

![Horizontal bars of the word count of each part of this site's AGENTS.md, 2066 words of body text in all. Keep (facts the model cannot find out): project context 187, article notes and sources 347, illustration style 157, notes folders 87, playground mocks and data refresh 572, git branching 299. Rewrite (preference, add the reason): writing style rules 100. Cut (generic behaviour the model already has): coding guidelines 1 to 4, 317 words, about 15% of the file.](/assets/images/uh-my-agents-md.svg)

Most of it holds up. The playground mock section is the longest, 572 words, and it's almost entirely facts: which script refreshes which JSON file, which days ToTo draws happen, what a `MISMATCH` line means. No model will ever know those on its own. Same for the git branching rules. They look prescriptive, but they encode a decision I made after parallel branches kept colliding in `src/data/playground.js`, and the file says so.

The section that fails is "Coding Guidelines" 1 to 4: 317 words, about 15% of the file. I copied it in from a popular set of "LLM coding pitfalls" guidelines. Read against the post, it's a museum of the patterns above:

```markdown
### 4. Goal-Driven Execution
**Define success criteria. Loop until verified.**
...
For multi-step tasks, state a brief plan:
1. [Step] → verify: [check]
2. [Step] → verify: [check]
```

That's a verification ritual and a scripted reasoning format in one. "If you write 200 lines and it could be 50, rewrite it" and "Ask yourself: would a senior engineer say this is overcomplicated?" are process scaffolding for a model that doesn't review its own work. "Don't assume. Don't hide confusion" collides with the Opus 5 guide's scope advice, which tells the model to "make routine judgment calls yourself, and check in only when different readings of the request would lead to materially different work." My file pushes toward more questions; the vendor's guidance pushes toward fewer. The model gets both.

There's one thing worth keeping in it: the scope rule. "Every changed line should trace directly to the user's request" covers a real Opus 5 behaviour, which the same guide says "can also expand the scope of a task." So the upgrade for that section isn't a deletion, it's a swap:

```markdown
## Scope
Deliver what was asked, at the scope intended. If a better approach
exists, say so in a sentence and then do the task as asked. Don't
touch unrelated code: PRs on this site are reviewed by diff, and
stray edits hide the real change.
```

Four lines instead of 317 words. It states the goal, gives the reason, and leaves the how to the model.

The writing style section is the "rewrite" case. "Limit em dashes to max 2 per 500 words" is a preference no model can infer, so it stays. "Trust the reader" and "add genuine personality" are vague enough that, like "be extra careful", the model has to guess what I mean. Those want an example paragraph instead of an adjective; the Opus 5 guide says positive examples of the style you want work better than lists of what not to do.

I've since made these edits in the same pull request as this post: the 317 words of coding guidelines became a one-paragraph scope rule much like the one above, the writing style rules point to a post as the example, and the capitals and "always" are gone from the rules that stayed. I haven't measured anything. This is a reading, not a benchmark. The proper next step is Anthropic's own audit: `/doctor` in Claude Code checks CLAUDE.md and skills, and the post names `/doctor prompt-audit` (after `claude update`) plus `/claude-api prompt-audit` and `/claude-api harness-audit` for custom harnesses. Then compare cost and outcomes on a week of real tasks before and after.

## Instructions need an upgrade path too

The lesson I take from this isn't about any single rule. It's that a CLAUDE.md is code that targets a specific model, and nobody versions it that way. We pin dependencies, read changelogs and run migrations. Instruction files get none of that.

What I'm adopting:

1. **Write the reason next to the rule.** "Use absolute image paths, because Vite resolves relative ones wrong and the page 404s" survives a model upgrade. A bare "Do NOT use relative paths" doesn't tell the next model, or the next me, whether the rule still applies.
2. **Separate facts from behaviour.** Facts about the repo stay until the repo changes. Behaviour rules are bets on a model's weaknesses, and they expire.
3. **Re-audit on every model change.** Each release comes with a prompting guide and a [migration guide](https://platform.claude.com/docs/en/models/opus-5-5/migration-guide). Read the "remove these instructions" parts against your file.
4. **Measure before and after.** The post ends on this: the guidelines "may not apply to every harness", so run your own evals, comparing score and cost.

## Caveats

- **Toy benchmark, planted patterns.** Every cost number here comes from a small support-desk harness where Anthropic injected the anti-patterns themselves. Real CLAUDE.md files are messier, and the effects may be bigger or smaller.
- **The vendor is grading its own model.** Anthropic has reasons to show its newer models need less hand-holding. FreeHand's paper points the same way, but it's also an interested party (the authors built the harness that wins), and it hasn't been peer reviewed. I haven't reproduced any of these numbers.
- **It's model-specific by design.** The advice targets Opus 5 and later and Fable 5 and later. FreeHand's Sonnet 5.5 result shows a smaller model can still do better with more structure.
- **My audit is a reading.** The keep, rewrite and cut labels on my own file are my judgement against the post, not a measured result.

## References

- Lance Martin, [Unhobbling agent harnesses](https://claude.dev/blog/unhobbling-agent-harnesses/), claude.dev, 8 Dec 2026 (primary source for all benchmark figures)
- Thariq Shihipar, [The new rules of context engineering for Claude 5 generation models](https://claude.dev/blog/the-new-rules-of-context-engineering-for-claude-5-generation-models/), claude.dev, 24 Jul 2026 (the 80% system-prompt cut)
- Anthropic, [Prompting Claude Opus 5: task scope and over-verification](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5#task-scope-and-over-verification)
- Anthropic, [Prompting Claude Opus 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5) (written reasoning, time signals)
- Anthropic, [Claude Opus 5.5 migration guide](https://platform.claude.com/docs/en/models/opus-5-5/migration-guide)
- Anthropic, [Effort parameter](https://platform.claude.com/docs/en/build-with-claude/effort)
- Anthropic, [Formalizing Fermat's Last Theorem](https://www.anthropic.com/research/formalizing-fermats-last-theorem)
- Microsoft Research, [FreeHand](https://github.com/microsoft/FreeHand) and its paper, [Freehand: The Bitter Lesson Comes to Agent Harnesses](https://arxiv.org/abs/2612.02442) (arXiv 2612.02442, 1 Dec 2026)
- Anthropic, [Building effective agents](https://www.anthropic.com/research/building-effective-agents)
- [claude-api skill](https://github.com/anthropics/skills/tree/main/skills/claude-api) (`prompt-audit` and `harness-audit`)
- Earlier in this series: [How Claude Code remembers](/notes/2026-12-03-how-claude-code-remembers)
- Earlier note: [FreeHand, tested against Pi and OpenCode](/notes/2026-12-04-freehand-minimal-agent-harness-vs-pi-opencode)
