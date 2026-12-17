---
title: "Desk, bookshelf, library: how DeepSeek's Engram and Magnitude run a 249 GB model on a small GPU"
date: 2026-12-17
series: llm-model-labs
series_order: 0
tags: [local-llm, deepseek, engram, conditional-memory, moe, magnitude, expert-streaming, ssd, inference]
summary: "DeepSeek V4.1 Flash is 249 GB at 2-bit, and people are running it on 16 GB graphics cards. Two things make that possible. Engram, DeepSeek's conditional memory, moves 44% of the file into a lookup table that a token barely touches: 7 KB per token, which my Mac's SSD delivers in about half a millisecond. Engines like Magnitude stream the other half, the MoE experts, and that part is still expensive: 2 GB per token, or 307 ms if it all comes from the SSD. I explain both with a desk, a bookshelf and a library, time the reads on my own machine, and work out what each kind of home computer can expect."
---

DeepSeek V4.1 Flash has 748 billion parameters. Squeezed to about 2 bits each, it's a 249 GB file. One [Magnitude user](https://github.com/magnitudedev/magnitude/issues/524) runs it on a 16 GB graphics card in a PC with 32 GB of RAM, at about 7 tokens per second.

By the rule I've used for local models, that shouldn't work: if the weights don't fit in memory, pick a smaller model. Four days ago I wrote about [Magnitude](/notes/2026-12-13-magnitude-moe-expert-streaming-ssd-32gb-mac), the engine that bends that rule by reading parts of the model from the SSD as they're needed. I treated all 249 GB as the same kind of weight. That was a mistake, because 44% of the file is something else: DeepSeek's Engram table, from a paper called [Conditional Memory via Scalable Lookup](https://arxiv.org/abs/2601.07372).

So is "no GPU memory, no local LLM" over? Short version:

1. **You can now load the model without the GPU memory.** What you give up is speed, and the price depends on your RAM and SSD.
2. **Engram is the cheap half.** It's 110.6 GB that a token reads 7 KB of. It can sit on the SSD at almost no cost.
3. **The experts are still the expensive half.** Each token needs 2 GB of them. On my Mac that takes 33 ms from RAM and 307 ms from the SSD.
4. **A small cache does a lot.** Holding about 12% of the experts in memory served over 80% of the reads in that user's logs.

## The desk, the bookshelf and the library

Picture yourself working at a desk. Anything you're using has to be on it. Behind you is a bookshelf, an arm's reach away. Across town is a library that has everything, but each trip takes time.

- **Desk = GPU memory.** Tiny and very fast. All the maths happens here.
- **Bookshelf = system RAM.** Bigger, about a tenth of the speed.
- **Library = SSD.** Holds the whole model, about a hundredth of the speed.

![Diagram of three memory tiers for DeepSeek V4.1 Flash, 249 GB at 2-bit, on a PC with a 16 GB graphics card and 32 GB of RAM. Desk: GPU memory, 16 GB, 672 GB/s, holds about 8 GB of always-used weights and about 4 GB of the hottest experts, about 13 of 384 per layer. Bookshelf: system RAM, 32 GB, 51 GB/s, holds about 12 GB of warm experts, about 34 of 384 per layer, and recently used Engram rows. Library: SSD, about 6.6 GB/s, holds all the experts, about 130 GB in 15,360 pieces of 8.5 MB, and the Engram table, 110.6 GB in 768 million rows of 144 bytes. On a Mac the desk and the bookshelf are one unified memory pool.](/assets/images/egr-desk-shelf-library.svg)

The old rule assumed you need every book in the library for every word you write. For a dense model that's true. [AirLLM](/notes/2026-05-12-airllm-deep-research) tried it anyway, carrying a 70B model across town one layer at a time, and got about 0.7 tokens per second.

A sparse model needs only a few books per word. That leaves two questions: how heavy are they, and how early do you know which ones you'll want? Engram and mixture-of-experts (MoE) answer those very differently.

## MoE: heavy binders, requested late

In an MoE model each layer has a set of specialists. V4.1 Flash has 384 per layer across 40 layers, and a router picks 6 per layer for each token. Think of each specialist as a binder of working notes. At 2-bit a binder weighs about 8.5 MB, and one token needs 240 of them: 2.03 GB.

The weight is one problem. The other is timing. The router for layer 20 decides by looking at what layer 19 produced, so you can't send for layer 20's binders until you've finished layer 19. The model makes 40 separate requests per token, one after another.

One correction to how this often gets described, including by me when I started reading: the model isn't sizing up your request and allocating resources to it. Routing happens per token and per layer, and the amount of work is fixed. An easy question and a hard one both use 6 experts per layer per token. A hard question costs more only because the answer is longer.

## Engram: index cards, requested early

Some of what a model does isn't reasoning. The Engram paper borrows a nice example from earlier work: reading "Diana, Princess of Wales", a model spends about six layers working out who that is. At layers 1 and 2 it's still thinking of Wales the country. Nothing about that needs working out. It's a fact you look up.

Engram gives the model somewhere to look it up: a cabinet of index cards, filed by short phrases.

1. Take the last 2, 3 and 4 tokens you've just read.
2. Hash each phrase eight ways. Each hash is a card number.
3. Fetch those cards. In V4.1 Flash that's 24 cards at layer 1 and another 24 at layer 14, out of 768 million.
4. A gate compares the cards with the context and decides how much of them to let in. If two phrases collide on one card, or the phrase means something else here, the gate can turn it down.

The card number depends only on the text. You don't need the model to have thought about anything, so all 48 requests can go out before the first layer runs.

![Timeline for one token through DeepSeek V4.1 Flash's 40 layers. Top: Engram rows are found by hashing the last two to four tokens, so all 48 rows, 24 for layer 1 and 24 for layer 14, can be requested when the step starts. The table for layer 14 has 14 layers of head start; the one for layer 1 has only layer 0. Bottom: for experts, each layer's router must run before six experts of about 8.5 MB each are known, so every layer repeats the wait unless the engine guesses ahead.](/assets/images/egr-lookup-vs-routing.svg)

That's what the paper means by "a new axis of sparsity". MoE is sparse in computation: many specialists, few working. Engram is sparse in memory: many cards, few read.

### Does it make the model better?

In DeepSeek's tests, yes. They trained two 27B models with the same parameter count and the same compute, one pure MoE and one that swapped 17 of its 72 experts per layer for a 5.7B-parameter Engram table:

| Benchmark | MoE-27B | Engram-27B |
|---|---|---|
| MMLU (knowledge) | 57.4 | 60.4 |
| BBH (reasoning) | 50.9 | 55.9 |
| HumanEval (code) | 37.8 | 40.8 |
| MATH | 28.3 | 30.7 |
| Multi-query needle test (32K context) | 84.2 | 97.0 |

*Source: Engram paper, Tables 1 and 2. Small research models, DeepSeek's own runs.*

Reasoning went up along with knowledge. The authors' explanation is that layers freed from looking things up can do something else: layer 5 of the Engram model resembled roughly layer 12 of the plain one.

They also asked how to split the budget. The best result put about 75–80% of the inactive parameters into experts and the rest into cards. V4.1 Flash is close to that: by my arithmetic, 196B of its 732B inactive parameters, 27%, are Engram. This is the resource allocation in the design, and DeepSeek settles it before training. Nothing changes it at run time.

When they switched the table off in a trained model, TriviaQA kept only 29% of its score while reading comprehension kept 81–93%. The facts really do live in the cards, so you can't delete the table to save disk space.

The gap in the evidence: the V4.1 Flash report describes the Engram it uses, but I found no comparison of that model with and without it. The measured gains are from the 27B experiment.

## 44% of the file, almost none of the traffic

![Two stacked bars for the 249 GB 2-bit build of DeepSeek V4.1 Flash. On disk: the Engram table is 110.6 GB or 44 percent, routed experts about 130 GB or 52 percent, always-used weights about 8 GB or 3 percent. Fetched per token: 240 experts of 8.5 MB, 2.03 GB in total, against 48 Engram rows of 144 bytes, 6.9 KB, about 0.0003 percent of the traffic.](/assets/images/egr-stored-vs-read.svg)

A token needs 48 cards of 144 bytes, 6.9 KB, against 2.03 GB of binders. That's a ratio of about 290,000 to one.

I wanted to see what it means on a real drive, so I wrote a [small C program](https://github.com/inotives/inotives.github.io/tree/master/notes/researches/2026-12-17--engram-lab) that does one token's worth of each kind of read on my M5 Mac. No model is running. It times only the trips.

![Log-scale bar chart of median time to read one token's worth of data on an Apple M5 Mac. Engram rows, 48 reads of 16 KB: 0.06 ms from RAM and 0.47 ms from SSD. Experts, 240 reads of 8.5 MB issued six at a time: 33 ms from RAM and 307 ms from SSD.](/assets/images/egr-tier-test.svg)

Fetching the cards from the library takes 0.47 ms. If that were the only cost, you could write 2,000 tokens a second. Fetching every binder from the library takes 307 ms, which caps you at about 3 tokens a second before any computing.

Others have measured the Engram half with the model running:

- The original paper put a 100B-parameter table in system RAM and lost at most 2.8% throughput. That was on small dense models, on an H800.
- [A November paper](https://arxiv.org/abs/2611.13413) served V4.1 Flash on four H200s with both tables on four SSDs and a 1 GB GPU cache. Time per token rose at most 1.4%, and the server's RAM use fell from 212 to 34 GiB.

That second paper has a detail I like. Layer 14's cards have 14 layers of head start, so they can come from the SSD with no cache at all. Layer 1's cards are needed almost at once, after about 1% of the step, so they're the ones worth caching. On a server producing a step every 30 ms, that's a 0.3 ms window and it hurts. At home, at 10 steps a second, 1% is 1 ms, and my drive needed half of that.

DeepSeek isn't alone here. Qwen 3.8 Flash Next and [Qwen4-35B-A3B](/notes/2026-12-04-qwen4-35b-a3b-features-benchmarks-local-setup) carry the same kind of table, 11.5 GB of it at 4-bit in the smaller one.

## Magnitude's job: the other half

Engram does nothing for the binders. The 130 GB of experts is still there, and that's the part Magnitude works on. In the analogy it's a good assistant with three habits:

- **Keeps the popular binders close.** It ranks experts by expected use, keeps the top ones on the desk and the next ones on the shelf.
- **Guesses ahead.** It uses drafted tokens and a lookahead router to send for binders before the model asks.
- **Handles the cards separately.** Its [source](https://github.com/magnitudedev/magnitude/blob/main/inference/engine/executor/src/stored_table.rs) has a "stored table" type for n-gram tables: rows are read from the file on demand into a small set of slots, and a prompt's rows are fetched as soon as the request opens.

In my last post I said the number I most wanted was the hit rate: how often is the binder already in the room? Magnitude's issue tracker now has enough to estimate it. The user with the 16 GB card logged SSD bytes per token. Divide by 2.03 GB and you get the share that missed.

![Chart for DeepSeek V4.1 Flash. If experts were used evenly, holding 2 percent would serve 2 percent of reads. DeepInfer-Mac, holding 2 percent of experts on an M3 MacBook Air with 24 GB, served 38 to 50 percent of reads from memory depending on schedule. A Magnitude user with a 16 GB GPU and 32 GB of RAM, holding about 10 to 12 percent, served 79 to 89 percent, by my arithmetic from logged SSD bytes per token in replies of 200 tokens or more.](/assets/images/egr-hit-rate.svg)

With roughly 10–12% of the experts in memory, 79–89% of reads were hits. I'm reading "slots" in the log as experts per layer, which fits the memory sizes, but the project doesn't document it.

A second data point comes from [DeepInfer-Mac](https://arxiv.org/abs/2610.36564), a research engine that runs the same model on a 24 GB MacBook Air. It had room for only 2% of the experts and still hit 38–50%. It also found that the obvious rule, throw out whatever you used longest ago, works badly. Layers run in a fixed cycle, so the binder you used longest ago belongs to the layer you're about to run.

The hit rate moves with the topic. In one session the last chat reply read 224 MB per token from the SSD and ran at 7.9 tokens per second. Then the user asked for an animated SVG: 389 MB and 3.2. I'd guessed a topic switch would hurt, and this fits, though the user hasn't pinned down the cause.

Even at 85% there's 300 MB to carry from the library for every token. On my drive that's about 46 ms, a ceiling near 22 tokens per second. The user got 6 to 7, so the SSD isn't the only cost. Moving binders from shelf to desk over PCIe takes time too, and so does the maths.

## What you get on each machine

![Bar chart of DeepSeek V4.1 Flash decode speeds. MacBook Air M4 24 GB: 0.2 to 0.7 tok/s, paper. MacBook Air M3 24 GB: 1.2 to 1.4, paper. Mac mini M2 Pro 32 GB: 4, vendor. RTX 4070 Ti SUPER 16 GB with 32 GB RAM: 2.9 to 9.4, user reports. Mac mini M5 Pro 48 GB: 13, vendor. RTX 3090 with 64 GB RAM: 15, vendor. RTX 5090 with 64 GB RAM: 31, vendor. DGX Spark 128 GB: 46, vendor.](/assets/images/egr-v41-speeds.svg)

I also need to correct my last post. I called V4.1 Flash "eight times" the memory of a 32 GB Mac and said not to stream anything that far over. Leave out the Engram table and it's 138 GB, 4.3 times. The advice holds, since Magnitude's own figure for a 32 GB Mac is 4 tokens per second, but the sum should count only the weights that compete for memory.

So before you decide whether a model fits, split the file in three:

| Part | Where it needs to be | V4.1 Flash, 2-bit |
|---|---|---|
| Always-used weights | Desk, no exceptions | ~8 GB |
| Experts | As much as possible on desk and shelf | ~130 GB |
| Engram / n-gram table | Library is fine | 110.6 GB |

And what I'd do with each machine:

- **16 GB GPU, 32 GB RAM:** it runs, at reading speed on a good day. Fine for a hard question you can wait for.
- **24–32 GB Mac:** use Qwen4-35B-A3B. Its table can stay on the SSD, and the rest fits or nearly fits.
- **24–32 GB GPU, 64 GB RAM or more:** this is where V4.1 Flash becomes usable. If you're spending money, I'd put it into RAM first, since every binder on the shelf is one fewer trip.
- **128 GB unified memory:** the comfortable option. Most of the experts fit, and the table stays on disk.

## What's still in the way

**Long prompts.** Writing one token needs 240 binders. Reading a long prompt needs nearly all of them, because thousands of tokens each pick their own. The 32 GB Mac mini reads at 57 tokens per second in Magnitude's table, so a 32K-token agent prompt would take over nine minutes. DeepInfer-Mac needed 169 to 309 seconds for 3,764 tokens. For coding agents this matters more than decode speed.

**Two-bit weights lose something.** [Unsloth](https://unsloth.ai/docs/models/deepseek-v4.1-flash) measured the 249 GB build of the October release at 83.7 averaged over six benchmarks, against 87.7 for the near-lossless version. Unsloth makes competing builds, so read that with care.

**The software is raw.** Magnitude shipped 0.3.24 to 0.3.35 in eight days. Yesterday a user with a 128 GB M5 Max [reported](https://github.com/magnitudedev/magnitude/issues/649) speed falling from 21–36 tokens per second to 2–6 with about 70% of the experts in memory. A good hit rate doesn't guarantee a fast engine.

**You can't add Engram to a model you already have.** The cards are learned in training. [TF-Engram](https://arxiv.org/abs/2607.07388) builds a table afterwards without training, but its result is on a 0.6B model, 57.6 to 59.4 on average. Until that scales, you depend on labs shipping models this way.

I still haven't run V4.1 Flash end to end myself. The read timings are mine; the model speeds belong to the vendor, the paper and the user credited above. The Mac mini M6 test from the last post is still to come, and I'm adding a row for it: expert bytes and Engram bytes counted separately.

## Where that leaves the curse

The limit used to be a wall. If you were short on GPU memory, the model didn't load. Now it loads, and you pay in seconds per answer, with RAM and SSD bandwidth setting the rate.

Engram is the part I'd watch. Caching and guessing make the binders cheaper to carry, but there's a floor, because each token still needs 2 GB of them. Parameters moved into cards cost disk space and almost nothing else. In the paper, growing the table from 5.7B to 18.5B parameters with the same compute improved most benchmarks, and the authors think it was undertrained. If the next models shift more of their weight that way, the library gets bigger and the desk can stay the size it is.

## References

- [Conditional Memory via Scalable Lookup: A New Axis of Sparsity for Large Language Models](https://arxiv.org/abs/2601.07372) (Cheng et al., DeepSeek-AI and Peking University) and the [Engram repository](https://github.com/deepseek-ai/Engram)
- [DeepSeek-V4.1-Flash technical report](https://arxiv.org/abs/2609.19969) and [model config](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash/blob/main/config.json)
- [Placing LLM Lookup Tables by Per-Layer Prefetch Deadlines](https://arxiv.org/abs/2611.13413) (Huang and Liu)
- [DeepInfer-Mac: Running a 750B-Class MoE on a 24 GB Laptop](https://arxiv.org/abs/2610.36564) (Li)
- [TF-Engram: A Train-Free Engram with SSD-Backed Memory](https://arxiv.org/abs/2607.07388) (Ma et al.)
- [Magnitude repository](https://github.com/magnitudedev/magnitude), [benchmarks](https://magnitude.dev/benchmarks) and [`stored_table.rs`](https://github.com/magnitudedev/magnitude/blob/main/inference/engine/executor/src/stored_table.rs)
- Magnitude user reports: [#524](https://github.com/magnitudedev/magnitude/issues/524), [#643](https://github.com/magnitudedev/magnitude/issues/643), [#649](https://github.com/magnitudedev/magnitude/issues/649)
- [Unsloth: DeepSeek-V4.1-Flash, how to run locally](https://unsloth.ai/docs/models/deepseek-v4.1-flash)
- [Lab code for this post](https://github.com/inotives/inotives.github.io/tree/master/notes/researches/2026-12-17--engram-lab)
- Earlier notes: [Magnitude streams MoE experts from SSD](/notes/2026-12-13-magnitude-moe-expert-streaming-ssd-32gb-mac), [Qwen4-35B-A3B](/notes/2026-12-04-qwen4-35b-a3b-features-benchmarks-local-setup), [AirLLM](/notes/2026-05-12-airllm-deep-research), [Dense vs MoE](/notes/2026-09-17-dense-vs-moe-local-llms-macos)
