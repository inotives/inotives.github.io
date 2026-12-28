---
title: "I tested the humanizer skill on my own posts. It fixed the style and missed the facts"
date: 2026-12-28
tags: [agent-skills, claude-code, writing, humanizer, ai-writing, verification, open-source]
series: ai-engineer-with-claude
summary: "Humanizer is an agent skill with 85,000 GitHub stars that edits AI-sounding prose. I ran it on three passages from this blog, next to a plain prompt and my own stricter version, 36 runs in all. The plain prompt changed or added a claim every time. Humanizer did it in 2 of 9 rewrites and mine in 3 of 9. None of them asked whether a sentence was true."
---

A lot of this blog is drafted with Claude, and I'd like it not to sound that way. So does everyone else, apparently. [Humanizer](https://github.com/blader/humanizer), a skill that edits AI-sounding prose, had 85,144 GitHub stars when I checked today.

I used a humanizer skill here back in June, then lost track of it. Today I read the current version, made my own from it, and tested both on my own writing.

Short version:

1. **It's good at style.** The stock phrases and stray dashes went, and it left good writing alone.
2. **A plain "humanize this" prompt is risky.** It changed or added a claim in all 9 rewrites.
3. **Both skills still shifted meaning sometimes.** Humanizer did in 2 of 9 rewrites. My stricter version did in 3 of 9, so it was no better.
4. **No setup questioned whether a sentence was true.** That's a different job, and I still have to do it.

Claude wrote the edits being tested, judged them, and helped draft this post. I've included the examples so you can disagree with the scoring.

## What Humanizer is now

It's a text file of instructions that an agent reads before editing. Version 5.0.2 came out on 19 December and lists 26 patterns, such as "not just X, but Y", closing lines that repeat the point, and forced groups of three.

The project has changed since June, when it was at 2.8.0 with 33 patterns. The newer versions spend more words on what to protect: quotations, names, numbers, and the writer's own voice. If the draft already works, it's supposed to leave it alone.

One change made me look twice. Since version 4.0.0, it may add a specific detail that "it knows to be true". The README is open about this. It tells you to check new details before publishing, and to ask for only the facts you supplied if you want a strict copyedit.

I'd spent the morning writing about [AI tools that change things without telling you](/notes/2026-12-28-who-pays-when-the-ai-gets-it-wrong), so I made a stricter copy for this repo. It never adds facts, always shows its edits, and keeps the 20 patterns that fit a blog like this. Humanizer is MIT-licensed, so adapting it is fine as long as the copyright notice stays.

## What happened in June

First, a look at last time. In June I have a commit that says "apply humanizer to all articles: remove AI patterns, tighten prose, improve natural voice".

It touched 18 posts. Before it, they had 400 em dashes between them. After it, they had 399.

In one post, it changed a single word. This line went straight through:

> If you work across multiple providers — which most people do — this is the unified interface you didn't know you needed.

I don't know which version ran, or whether the skill loaded at all. The commit message described the job I wanted done, and I never compared it with the diff.

## The test

I took three passages: that one from June, two paragraphs from [a December post](/notes/2026-12-08-reading-summaries-not-code) full of survey numbers, and one from this morning's draft that I already knew had a problem.

Each went to a fresh Claude Opus 5.6 session with no tools and no memory of the others. I tried four setups, three times each:

- "Humanize this", with no skill
- Humanizer 5.0.2 as shipped
- Humanizer 5.0.2 plus "use only the facts I supplied"
- my version

Then every rewrite was compared with its original, looking for claims that were new, stronger or different.

![Out of nine rewrites per setup, the number that changed or added a claim. No skill: 9 of 9, with text 27% longer on average. Humanizer 5.0.2 as shipped: 2 of 9, 2% longer. Humanizer 5.0.2 told to use only the supplied facts: 2 of 9, 3% longer. My version: 3 of 9, same length.](/assets/images/hmz-claims.svg)

All 36 rewrites kept every number, link and piece of code. A script that only checks numbers would have passed the lot.

The style edits worked too. Every setup removed the dashes from the June passage and cut "you didn't know you needed". And on the third passage, which was already plain, Humanizer returned it unchanged in 2 of 3 runs, and mine in all 3.

With nine rewrites each, 2 against 3 is a tie. Nine against 2 or 3 is not.

## What changed when the meaning changed

With no skill, Claude gave me opinions. It wrote "The feature I'd miss most is the logging" about a tool where I'd only listed the features. It wrote "Most people I know use more than one provider". It decided I still thought one of my own choices was reasonable.

They sound natural because that's how people write. They just weren't things I'd said.

With the skills, the shifts were smaller:

![Three pairs. My draft: "The boxes-and-arrows diagram from the Level Up post is a good format for it." No skill, run 2: "I've started doing the same when I'm in an unfamiliar repo, usually in the boxes-and-arrows format from the Level Up post, which works well for this." My draft: "The subgroup detail is the useful part." Humanizer 5.0.2, run 1: "But how people used the AI mattered." My draft: "Not reading the code is fine. Not understanding the system is a different thing." My version, run 1: "Not reading the code is fine, but not understanding the system isn't."](/assets/images/hmz-shifts.svg)

The middle one matters most. People in that study chose how to use the AI, so the scores show a link and don't prove a cause. "Mattered" reads like a cause.

Mine went wrong in a way I should have expected. The skill says to fix "not X but Y" contrasts, so it found one and made it blunter than I'd meant.

The skills did own up. In 6 of the 7 skill rewrites that shifted a claim, the notes afterwards pointed at the wording. But I had asked for notes. By default, Humanizer returns only the finished text, and you'd have to compare it yourself.

Humanizer is allowed to add facts, and in nine runs it added one small detail: that the June tool handles embeddings "without extra tooling". My draft said they were built in, so it's close, but I hadn't said it. That was the one shift its notes didn't mention.

## The sentence nobody questioned

The third passage ended like this:

> No AI did this. I trusted a green tick and never asked what it had looked at.

It's about a script that had been checking nothing. The first sentence sounds honest, and I had no evidence for it. Claude may well have written that script.

None of the 12 runs raised that. Seven suggested cutting the line if the post hadn't brought up AI, which is a style reason. One of my skill's runs kept it because "it's a factual claim". The plain prompt polished it into "I can't blame AI for this one".

That's fair enough. They saw one passage and had no way to check who wrote the script. But it shows the limit: a style pass can make a wrong sentence read better, and then it's harder to spot.

I'd run my skill on the full draft earlier in the day. It made ten style edits. Four wrong or unsupported claims were still there afterwards, including this one. They turned up when each claim was checked against what had really happened.

## Is this about beating detectors?

The README says no: "It isn't built to bypass AI detectors." It also mentions a community test where detectors still flagged most of the rewrites.

Some tools are built for that, and it's a moving target. A [2026 paper](https://proceedings.mlr.press/v306/rivera-soto26a.html) found that common evasion methods still leave a stylistic fingerprint, then built a new method that got past every detector it tried. With enough documents from the same source, the difference showed up again.

I don't want to win that game. If Claude helped with a post, I'd rather say so. I want the sentences to be clear and the claims to be mine.

## How I'd use it

- **Use a skill, not a bare prompt.** This was the biggest difference in the test.
- **Always ask to see the edits.** With Humanizer, that's `Humanize this and show the edits.`
- **Read the diff for meaning.** Look at "may", "most", "because", "I think" and anything about you. Numbers were never the problem here.
- **Check facts separately**, and do it first. Then you aren't polishing something you'll have to delete.
- **Check that it did anything.** I'd have caught June's pass by counting dashes.

Would I install Humanizer? Yes, if I didn't already have my own version. Mine earns its place because it always shows its edits and knows this blog's rules. This test gave me no evidence that it edits any better.

## References

- [blader/humanizer](https://github.com/blader/humanizer), version 5.0.2, 19 December 2026, and its [changelog](https://github.com/blader/humanizer/blob/main/CHANGELOG.md)
- [Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing), the Wikipedia guide its patterns draw on
- [Attacks on Machine-Text Detectors Retain Stylistic Fingerprints](https://proceedings.mlr.press/v306/rivera-soto26a.html), 2026. I read the abstract, not the full paper
- [When the AI gets it wrong, it's my day that breaks](/notes/2026-12-28-who-pays-when-the-ai-gets-it-wrong), where the third passage comes from
- [I read the summary, then I run it](/notes/2026-12-08-reading-summaries-not-code), where the second passage comes from
