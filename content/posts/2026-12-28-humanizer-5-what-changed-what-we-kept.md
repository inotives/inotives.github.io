---
title: "Humanizer went from 2.8 to 5.0: I tested it on my own posts, then made my own version"
date: 2026-12-28
tags: [agent-skills, humanizer, claude-code, writing, ai-writing, open-source, ai-governance]
series: ai-engineer-with-claude
summary: "In June, Humanizer told the model to have opinions and cut every em dash. In December, it tells the model to protect what the writer meant. On three passages from this blog, June's version changed the meaning in 7 of 9 rewrites and the new one in 1 of 9. I also adapted it for this repo, broke one of its rules by shortening it, and found that a style pass won't tell you a sentence is wrong."
---

A lot of this blog is drafted with Claude, and I'd like it not to sound that way. So does everyone else, apparently. [Humanizer](https://github.com/blader/humanizer), a skill that edits AI-sounding prose, had 85,144 GitHub stars when I checked today.

In June I used it as [the example of what a skill file looks like](/notes/2026-06-26-agent-skills-vs-workflows). It has had three major versions since then. So I read the new one, tested it against the old one on my own writing, and adapted it for this repo using [my rules for open-source skills](/notes/2026-12-14-governing-open-source-agent-skills).

Short version:

1. **The update is a real improvement.** June's 2.8.0 changed my meaning in 7 of 9 rewrites. The current 5.0.2 did it in 1 of 9.
2. **A plain "humanize this" prompt is risky.** With no skill, 8 of 9 rewrites changed what I meant.
3. **I shortened one rule and broke it.** The words I cut were the ones protecting the author.
4. **A style pass doesn't check facts.** A sentence I had no evidence for went through 12 rewrites, and nobody asked if it was true.

Claude adapted the skill, ran the tests and helped write this. The judge and the reviewer were separate Claude sessions, so they could share its blind spots.

## What June's pass did

I have a commit from June that says "apply humanizer to all articles: remove AI patterns, tighten prose, improve natural voice".

It touched 18 posts. Before it, they had 400 em dashes between them. After it, they had 399.

In one post, it changed a single word. This line went straight through:

> If you work across multiple providers — which most people do — this is the unified interface you didn't know you needed.

I don't know which version ran, or whether the skill loaded at all. The commit message described the job I wanted done, and I never compared it with the diff.

## What changed since then

Version 2.8.0 is from 7 June. Version 5.0.2 is from 19 December, 126 commits later.

| | 2.8.0 | 5.0.2 |
|---|---|---|
| Length | 5,107 words | 3,546 words |
| Patterns | 33 | 26 |
| First job | Find AI patterns | Work out who is writing, and for whom |
| Voice | "Have opinions." "Let some mess in." | Keep the writer's own humour, doubts and odd details |
| Em dashes | None allowed in the final text | Fine when they're deliberate |
| Output | Draft, self-critique, final version | Just the final version, unless you ask |
| New facts | No rule | May add one "you know to be true" |

The voice row matters most. In June, the skill told the model to add personality to blog posts. Its own example took a neutral paragraph about agents writing 3 million lines of code and added "generated while the humans presumably slept". It's livelier. Nobody in the original said it.

Version 5.0.2 dropped that. It says to keep claims, rankings and the difference between "a plan and a promise", and to leave the writer's conclusion alone. Most patterns now say when to do nothing.

The last row made me look twice. The README is open about it: check new details before you publish, or ask for only the facts you supplied.

## The test

I took three passages: that one from June, two paragraphs from [a December post](/notes/2026-12-08-reading-summaries-not-code) full of survey numbers, and one from a draft I wrote today that I knew had a problem.

Each went to a fresh Claude Opus 5.6 session with no tools, three times per setup. Then another session compared each rewrite with its original, without knowing which setup had written it.

![Out of nine rewrites per setup, the number a blind judge said changed the meaning. No skill: 8, with text 29% longer on average. Humanizer 2.8.0 from June: 7, 15% longer. Humanizer 5.0.2 from 19 December: 1, 2% longer. My version 1.0: 0, 1% shorter. My version 1.1: 0, 2% shorter.](/assets/images/hup-versions.svg)

These are small numbers. Seven or eight against one is a clear gap. One against zero isn't, so I can't say my version beats 5.0.2. An earlier, stricter scoring that wasn't blind gave 5.0.2 two and my first version three.

The style edits worked in every setup. The dashes went, and so did "you didn't know you needed". Every number survived too, so a script that only checks numbers would have passed all of it.

What changed was opinion. My June passage listed five features of a tool, all equal. The three rewrites from 2.8.0 opened with:

- "The best part is that it logs every prompt and response"
- "What I like most is that it logs every prompt and response"
- "The thing I'd point to first is the logging"

I never picked a favourite. They sound natural because that's how people write.

Other shifts were smaller:

![Three pairs. My draft: "The boxes-and-arrows diagram from the Level Up post is a good format for it." No skill, run 2: "I've started doing the same when I'm in an unfamiliar repo, usually in the boxes-and-arrows format from the Level Up post, which works well for this." My draft: "The subgroup detail is the useful part." Humanizer 5.0.2, run 1: "But how people used the AI mattered." My draft: "Not reading the code is fine. Not understanding the system is a different thing." My version 1.0, run 1: "Not reading the code is fine, but not understanding the system isn't."](/assets/images/hup-shifts.svg)

The middle one is the miss from 5.0.2. People in that study chose how to use the AI, so the scores show a link and don't prove a cause. "Mattered" reads like a cause.

## Making my own version

I kept most of Humanizer's patterns and its habit of leaving good writing alone. I dropped the parts for sales copy, chat and personal messages. My version never adds a fact, and it always shows its edits.

Two weeks ago I set out seven gates for any skill that comes from outside. On my first try, I skipped most of them.

![Seven gates. Intake, owner and tier: skipped on the first try, now tier 1 with an owner. Provenance: partly done, now checked but with no Scorecard result. Read and scan, every file and two scanners: partly done, now read and Unicode clean but no scanners run. Sandbox run: skipped, now run with no tools. Pin, commit and checksum: skipped, now both recorded. Run guarded: not needed, text only. Watch for updates: skipped, now a written rule done by hand.](/assets/images/hup-gates.svg)

Humanizer itself looks fine. It's the original repo and not a fork, and the publisher's GitHub account dates from 2008. The skill is plain text, with no invisible characters and nothing that runs when you install it. It's MIT-licensed, so my copy keeps the copyright notice.

That makes it tier 1 in my scheme: instructions only, nothing sensitive in reach. My rules would have let me pin it and use it as is. I adapted it because I wanted different behaviour.

Two gates are still incomplete. OpenSSF Scorecard's public API had no result for the repo, and I didn't run the two scanners I recommended. For a text file that touches a public blog I can live with that. For anything with a script, I'd want both.

### The words I shouldn't have cut

Humanizer has a rule against "not X but Y" sentences, and an exception:

> Keep a real correction or a contrast where both halves tell the reader something.

In my first version that became "Keep a real correction." It looked like a harmless trim.

My December passage has two sentence pairs those missing words protect. One is "Not reading the code is fine. Not understanding the system is a different thing." I ran the passage ten times, and my version rewrote both pairs in all 10. Humanizer left them alone in all 3 of its runs.

I put the exception back in stronger words. Both pairs then survived in 10 out of 10.

If you shorten someone else's skill, look hardest at the exceptions. They look like clutter, and they're often there because something went wrong once.

### What the reviewer found

My rules say the writer of a skill doesn't review it. So a fresh session with no tools read mine as untrusted text. It said "approve with changes", and it was right about these:

- **I'd described it wrongly.** I called it instructions only, but one step ran `npm run build`. That step is gone.
- **One rule could put words in my mouth.** It said to cut "experts say" when there's no source, which turns their claim into mine. Now it gets flagged.
- **Another could delete my conclusion** if my last line sounded too neat. Now it only cuts a line that repeats the paragraph.

## The sentence nobody questioned

The third passage ended like this:

> No AI did this. I trusted a green tick and never asked what it had looked at.

It's about a script that had been checking nothing. The first sentence sounds honest, and I had no evidence for it. Claude may well have written that script.

I first ran 12 rewrites of it: no skill, Humanizer 5.0.2 with and without "use only the facts I supplied", and my first version. None asked whether it was true. Seven suggested cutting it, for style. The plain prompt polished it into "I can't blame AI for this one".

They had one passage and no way to check. But a style pass can make a wrong sentence read better, and then it's harder to spot.

So version 1.1 also lists claims for me to confirm. All three of its runs asked about that line. One put it like this: "Is that true of the script, the `continue-on-error` setting and the stale file?"

I wrote that rule because of that sentence, so it should pass. The real test is the next wrong claim, one I don't know about yet.

It has a cost. Version 1.1 edits less, and it asks a lot of questions.

## How I'd use this

- **Use a skill, not a bare prompt**, and update it if yours is from the summer.
- **Ask to see the edits.** With Humanizer, that's `Humanize this and show the edits.`
- **Read the diff for meaning.** Look at "may", "most", "because", "I think" and anything about you.
- **Check facts first**, separately. Then you aren't polishing something you'll have to delete.
- **If you adapt a skill, pin the commit you read** and test before and after you trim it.

Would I install Humanizer as it is? Yes, if I didn't have my own. It isn't built to beat AI detectors, and the README says so. That suits me. If Claude helped with a post, I'd rather say so.

I'm on 1.1 now. A second review found nothing serious but still asked for small changes, such as protecting headings, and I haven't made them yet. It also needs a human review, which is my job.

## References

- [blader/humanizer](https://github.com/blader/humanizer) 5.0.2, commit `772ddef`, and its [changelog](https://github.com/blader/humanizer/blob/main/CHANGELOG.md)
- [Humanizer 2.8.0](https://github.com/blader/humanizer/blob/9600f2b7241cb4eed6ad803abee5ea01d67fe8e4/SKILL.md), the June version
- [Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing), the Wikipedia guide its patterns draw on
- [Governing open-source agent skills](/notes/2026-12-14-governing-open-source-agent-skills), where the seven gates come from
- [When the AI gets it wrong, it's my day that breaks](/notes/2026-12-28-who-pays-when-the-ai-gets-it-wrong), where the third passage comes from
- [I read the summary, then I run it](/notes/2026-12-08-reading-summaries-not-code), where the second passage comes from
- [Agent Skills vs Agent Workflows](/notes/2026-06-26-agent-skills-vs-workflows), the June post
