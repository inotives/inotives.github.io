---
title: "#DeClaude: how a policy post turned into a boycott in 24 hours"
date: 2026-12-20
tags: [anthropic, claude, ai-policy, open-source, developer-community, ai-safety]
summary: "On 18 December Anthropic said its next Opus model will refuse LLM pretraining research, while its own internal research models keep no such limits. Within a day Yann LeCun posted \"Time to declaude\", an \"MIT + NO CLAUDE\" license hit 1,979 points on Hacker News, and dumpclaude.com started a cancellation ledger. A timeline of how it built up, from the 2025 piracy ruling through the silent June safeguard, Fable 5.2's capped research skills and the December cryptography limits, what Anthropic actually announced, why this policy hit harder than the ones before it, and what I'm doing about it as someone who uses Claude every day."
---

I use Claude for most of my coding, so on Saturday morning I opened X expecting the usual model chatter. Instead my feed was Yann LeCun posting "Time to declaude", a GitHub repo called `the-shop/mitnc` offering an "MIT + NO CLAUDE" license, and a site called dumpclaude.com asking people to cancel their subscriptions and upload a screenshot as proof.

All of it traces back to one post. On Friday, 18 December, Anthropic co-founder Sam McCandlish published [*Expanding our safeguards on AI research*](https://www.anthropic.com/news/expanding-safeguards-ai-research). It says that starting with the next Opus model, Claude will block work on LLM pretraining. It also says, plainly: "Our internal research models do not have these limits."

That sentence is the whole fight. But the reaction was too fast and too loud to be about one post, so I went back through the last eighteen months to see what had piled up first.

Short version:

1. **What changed:** the next public Opus will refuse pretraining research (data, tokenizers, architectures, optimizers, scaling, at any model size), and publicly released models have been trained since Fable 5.2 to stay near Opus 5.5 on AI research. Anthropic's internal models are exempt.
2. **Why it exploded:** it landed on a pile of earlier grievances. The worst was Anthropic's own admission that a June safeguard "weakened Claude's responses without telling users."
3. **Who reacted:** LeCun, Emad Mostaque, Alex Cheema, Guillaume Verdon and Sarah Guo all posted against it within a day. The license protest drew more Hacker News points (1,979) than the policy post did (786).
4. **Anthropic's case** is a real argument, not a pretext: research shortcuts spread and can't be recalled, and it wants the same rules applied to every lab by law.
5. **My take:** the policy doesn't touch my daily work, but the precedent does. A model that is capped by topic, by a vendor that exempts itself, is something I now plan around.

## The timeline

![Timeline. Left panel, background: 23 June 2025, a court finds Anthropic downloaded over seven million pirated books; 5 September 2025, a 1.5 billion dollar settlement with authors; June 2026, an AI-research safeguard weakens Claude's answers without telling users, later switched to a visible fallback; 9 November 2026, Fable 5.2 ships with AI research skills held near Opus 5.5; 12 to 18 November 2026, Anthropic's IPO, with Forbes putting the founders at 163 billion dollars. Right panel, December 2026: 5 December, joint statement with OpenAI on cryptography weaknesses; 8 December, Claude refuses new codebreaking work; 11 December, over 200 cryptographers sign an open letter; 18 December, the trigger, Expanding our safeguards on AI research, with internal models exempt; 19 December, LeCun posts Time to declaude, the MIT plus No Claude license is published and dumpclaude.com launches; 20 December, Apache, GPL and AGPL No Claude copies, and a tracker listing about 400 repos on MITNC-1.0.](/assets/images/dck-timeline.svg)

### Background: the grievances dumpclaude.com lists

dumpclaude.com is a single page under the headline "Cancel Claude and Keep AI Research Open". It lists six grievances, each with a source link. I checked the dates against those sources.

**June 2025, the books.** In *Bartz v. Anthropic*, Judge Alsup [ruled](https://www.fbm.com/content/uploads/2025/07/6-23-25-Alsup-Anthropic-Order.pdf) that training on purchased books was fair use but that Anthropic had downloaded over seven million pirated copies, which wasn't. Anthropic [settled for $1.5 billion](https://www.npr.org/2025/09/05/nx-s1-5529404/anthropic-settlement-copyright-ai-authors) in September 2025. A separate publishers' complaint from November 2026 alleges five million came via BitTorrent. That is an allegation, not a finding.

**June 2026, the silent safeguard.** This is the item that matters most to developers, and it comes from Anthropic itself. The 18 December post says that in June it launched a safeguard on AI research that "weakened Claude's responses without telling users when it affected their requests." It was later changed to fall back visibly to an earlier model, and the post now calls the invisible version "the wrong choice." The campaign site calls it sabotage. That word is theirs, but the facts underneath it are Anthropic's own.

**9 November 2026, Fable 5.2.** The [Fable 5.2 release notes](https://www.anthropic.com/claude-fable-and-mythos-5-2) said Anthropic "took steps to limit advances in the specific research capabilities that could most directly accelerate AI development." Kernel optimisation and LLM architecture work stayed "at about the level of Opus 5.5." Few people noticed at the time. The December post admits Anthropic "did not go into detail" then.

**November 2026, the IPO.** Anthropic listed in mid-November, and [Forbes](https://www.forbes.com/sites/mattdurot/2026/11/18/meet-the-biggest-billionaire-winners-of-anthropics-ipo/) put the seven founders' combined wealth at $163 billion. That isn't a policy, but it changed how "we're doing this for safety" sounds to people outside.

The site's other two grievances are that Claude was built on open source (PyTorch, JAX) while its weights stay closed, and that Anthropic wants its rules written into law. Both are accurate as descriptions. Whether they are grievances depends on where you stand.

### December: cryptography first, then AI research

**5 December.** Anthropic and OpenAI published a [joint statement](https://www.anthropic.com/news/joint-statement-cryptography): researchers at both labs had "separately found weaknesses in some of the cryptography that protects the internet." They restricted access to the findings and said both companies were "increasing safeguards around our commercial and internal models" to stop them helping with new attacks on widely used cryptography. Note "internal": this restriction applied to Anthropic too.

**8 December.** Reports spread that Claude now refuses to help develop new attacks on encryption, for every user, security partners included. I couldn't find a separate Anthropic post for this date. The Hacker News thread linked an X post and got 33 points.

**11 December.** An open letter signed by over 200 cryptographers, including Martin Hellman and Bruce Schneier according to [ZeroHedge's coverage](https://www.zerohedge.com/ai/200-cryptographers-revolt-after-anthropic-bars-claude-code-breaking), asked Anthropic and OpenAI to give researchers access "under narrow safeguards against misuse." I couldn't open the letter itself (archive link failed), so the signer list here is second-hand.

**18 December, the trigger.** The AI-research post. Details in the next section.

**19 December.** Alex Cheema of EXO Labs [posted](https://x.com/alexocheema/status/2134183019128947092) "terrible. misanthropic." LeCun [posted](https://x.com/ylecun/status/2134295429923676256) "Time to declaude," and the phrase became the hashtag. Guillaume Verdon [wrote](https://x.com/beffjezos/status/2134206435428819357) "it's time to #declaude." Sarah Guo [called it](https://x.com/saranormous/status/2134316631728025785) "the Friday evening ladder-pulling." Emad Mostaque [said](https://x.com/EMostaque/status/2134310880301007352) he had cancelled a while back. The same day, a web agency called The Shop published [MITNC-1.0](https://github.com/the-shop/mitnc), and [dumpclaude.com](https://dumpclaude.com) went up with its cancellation ledger. (I read these posts as quoted, with links, in [ZeroHedge's write-up](https://www.zerohedge.com/ai/terrible-misanthropic-backlash-erupts-next-claude-will-refuse-help-anyone-pretrain-llms-except). X doesn't load for my tools.)

**20 December, today.** The `mitnc` repo is at 7,976 stars. Copies have appeared for other licenses: `apache-no-claude`, `agplnc-license`, `gplnc`. A tracker repo, `awesome-mitnc`, claims 400 adopting projects, 316 of them confirmed by a LICENSE file. dumpclaude.com's live ledger showed no number when I loaded it, so I have no cancellation count I trust.

## What Anthropic actually announced

The post is longer and more careful than the coverage. Here is the policy as a grid.

![A grid of research areas against three kinds of model. For the next public Opus: LLM pretraining work, meaning data, tokenizers, architectures, optimizers and scaling at any size, is blocked with a visible fallback to an older Claude; RL and GPU kernel work is mostly open for now, with blocks possibly including RL later; other ML and coding is not targeted. For public models since Fable 5.2: pretraining knowledge and kernels are held near Opus 5.5 through training; other ML and coding is not affected, per Anthropic. For Anthropic's internal research models: no limits in any row.](/assets/images/dck-who-is-blocked.svg)

There are two layers. The first is at training time: since Fable 5.2, public models are trained to improve less at pretraining methods, architectures and kernels, "by limiting what Claude knows." The second is at request time, starting with the next Opus: requests about pretraining data, tokenizers, architectures, optimizers and scaling are blocked "at all model sizes." In the Claude apps, blocked work falls back automatically to an earlier model, and API developers can opt in to that fallback. Most RL and kernel work isn't blocked yet, though the post expects more blocks later, "possibly including on RL work." Ordinary ML (fraud models, recommenders) isn't targeted.

The reasoning is about what the post calls compute multipliers: algorithmic tricks that cut the compute needed to train a model of a given strength. A medium one "might halve" compute, and three of them "divide it by eight." Ideas like that spread through papers, leaks, shared code and staff moving between labs, and "once shared, they cannot be recalled." The post names three risks: dangerous models spreading, progress outrunning human control, and China catching up. It says US labs are "rarely more than six to 12 months ahead of the best Chinese models."

The post also says Anthropic delayed its own next pretraining run by at least six weeks, is testing a 14-day wait before using new frontier models on capabilities research, and would prefer these rules to be law for every frontier lab, with "waiting periods of perhaps 60–90 days." McCandlish wrote: "We expect this approach to be unpopular, and we know it's already frustrated some of our customers."

So Anthropic isn't hiding anything. It says exactly what it is doing, including the exemption. That candour is part of why the reaction was so sharp.

## Why this one, and not the cryptography ban

The cryptography restriction came ten days earlier and was arguably the bigger change, since it applied to security partners too. It got 33 points on Hacker News. The AI-research post got 786 points and 800 comments, and the protest license got 1,979.

![Hacker News points per story, captured 20 December 2026. The 8 December report that Claude bans cryptography research: 33 points. Expanding our safeguards on AI research, 18 to 19 December: 786 points, 800 comments. Ask HN: How can one help improve open models?, 19 December: 421 points. MIT plus No Claude license, 19 December: 1,979 points, 466 comments. Cancel Claude and Keep AI Research Open, dumpclaude.com, 19 December: 265 points. It's Time to Declaude, linking LeCun's post: 183 points.](/assets/images/dck-hn-attention.svg)

I see three reasons, reading the threads.

**The exemption.** The cryptography safeguards covered Anthropic's internal models too. The AI-research blocks explicitly don't. "We won't help anyone do X" reads as caution. "We won't help you do X, but we'll keep doing it" reads as a moat, and "ladder-pulling" became the phrase. The top comment on the HN thread opens with "Kinda like pulling up the ladder behind them?"

**The audience is the affected group.** Few HN readers break ciphers. A lot of them train small models, fine-tune, write tokenizers or read scaling papers, and Claude Code is how many of them do it. The block covers "all model sizes", so a student training a 10M-parameter toy model on a laptop is in scope. Several commenters made exactly that point.

**The June admission.** Anthropic disclosed, in the same post, that it had once degraded answers silently. Once you know that, a visible fallback is a promise, not a guarantee you can check. Mostaque's post leaned on this directly: he said he'd cancelled after "spotting bad behaviour" in his logs. I can't verify that claim, but it's the fear the June admission feeds.

Not everyone agreed. One of the most-replied comments on the HN thread says: "They are not stopping you from building your own models. They just don't want theirs to help you." That's correct as far as it goes. And the third-biggest thread of the day wasn't a protest at all. It was "Ask HN: How can one help improve open models?" with 421 points.

## What the protests can and can't do

**The license is mostly a statement.** MITNC-1.0 grants MIT terms to everyone except Anthropic, its staff, crawlers, training pipelines and internal models. That makes it non-open-source by the [Open Source Definition](https://opensource.org/osd), which forbids discrimination against persons or groups, so MITNC code can't go into projects or distros that require OSI licenses. Whether it stops training depends on a court treating a license term as binding on a crawler, which is untested. The README reserves text-and-data-mining rights under the EU DSM Directive Art. 4(3), which is the strongest legal hook it has.

**The ledger is self-reported.** dumpclaude.com says it is "independent and self-funded" and discards screenshots after processing. It names no operator. Its counter showed "—" when I loaded it. I'd want a number before treating it as evidence of anything.

**Cancellations are the one signal that counts,** and nobody outside Anthropic can see them. The coverage's "hundreds" comes from a paraphrase of Mostaque's poll, not a figure he posted.

## Where I land

I'll be honest about my position. This blog has a whole series on building with Claude, and most of my code this year was written with Claude Code. Nothing in the 18 December policy blocks anything I do day to day: data pipelines, this site, crypto dashboards. My small-model experiments (the `llm-model-labs` series) are the exception, and those are exactly in scope.

I find Anthropic's argument about compute multipliers serious. An idea that halves training cost does spread, and can't be recalled. If I believed what Anthropic says about how fast AI research could speed up, I might make the same call. The part I can't get past is the asymmetry. A safety limit that binds everyone, written into law for every lab, is a policy. The same limit binding only customers is a product decision with a safety rationale, and Anthropic's own post says it would prefer the first.

What I'm changing, concretely:

- **Pin the model and check it.** If a fallback can swap the model under me, my harness logs which model actually answered, every call. I'll treat an unexpected model ID as an error, not a detail.
- **Keep an open-weights path working.** For the model-lab posts, I'll run the research steps (tokenizers, architectures, training loops) on a local open model, so a block degrades my workflow instead of ending it.
- **Not relicense.** My repos keep the licences they have. A license that excludes one company doesn't fit how I want my code used, and I doubt it holds up.

The next Opus doesn't have a release date. When it ships, the test will be whether the blocks are as visible and as narrow as the post promises. I'll run my model-lab notebooks against it and write up what gets blocked.

> **Update, 29 December 2026:** Opus 5.6 came out on 21 December and I've [tried it](/notes/2026-12-29-declaude-ten-days-on). Questions about pretraining a small model were mostly blocked, with a visible message. My model-lab work wasn't, so I was wrong to call it "exactly in scope" above.

## References

- [Expanding our safeguards on AI research](https://www.anthropic.com/news/expanding-safeguards-ai-research), Sam McCandlish, Anthropic, 18 December 2026
- [Sam McCandlish's announcement on X](https://x.com/Sam_McCandlish/status/2134118897267728668)
- [Claude Fable 5.2 and Mythos 5.2](https://www.anthropic.com/claude-fable-and-mythos-5-2), Anthropic, 9 November 2026
- [Joint statement from Anthropic and OpenAI on recent advances in cryptography](https://www.anthropic.com/news/joint-statement-cryptography), 5 December 2026
- [dumpclaude.com](https://dumpclaude.com), "Cancel Claude and Keep AI Research Open"
- [the-shop/mitnc](https://github.com/the-shop/mitnc), MIT + NO CLAUDE License (MITNC-1.0)
- [Bartz v. Anthropic, order on fair use](https://www.fbm.com/content/uploads/2025/07/6-23-25-Alsup-Anthropic-Order.pdf), Judge Alsup, 23 June 2025
- [Anthropic's $1.5 billion settlement with authors](https://www.npr.org/2025/09/05/nx-s1-5529404/anthropic-settlement-copyright-ai-authors), NPR, 5 September 2025
- [Meet the biggest billionaire winners of Anthropic's IPO](https://www.forbes.com/sites/mattdurot/2026/11/18/meet-the-biggest-billionaire-winners-of-anthropics-ipo/), Forbes, 18 November 2026
- [Claude backlash explodes: #DeClaude goes viral](https://www.zerohedge.com/ai/terrible-misanthropic-backlash-erupts-next-claude-will-refuse-help-anyone-pretrain-llms-except), ZeroHedge, 19 December 2026 (source for the X quotes)
- [200 cryptographers revolt after Anthropic bars Claude code-breaking](https://www.zerohedge.com/ai/200-cryptographers-revolt-after-anthropic-bars-claude-code-breaking), ZeroHedge, 15 December 2026
- Hacker News threads: [Expanding our safeguards on AI research](https://news.ycombinator.com/item?id=50960304), [MITNC-1.0](https://news.ycombinator.com/item?id=50966598), [Cancel Claude and Keep AI Research Open](https://news.ycombinator.com/item?id=50970379), [It's Time to Declaude](https://news.ycombinator.com/item?id=50968602), [Ask HN: How can one help improve open models?](https://news.ycombinator.com/item?id=50960937), [Anthropic bans cryptography research using Claude](https://news.ycombinator.com/item?id=50814500)
- [The Open Source Definition](https://opensource.org/osd), Open Source Initiative
