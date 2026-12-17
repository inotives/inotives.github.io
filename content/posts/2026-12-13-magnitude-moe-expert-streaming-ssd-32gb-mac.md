---
title: "Magnitude streams MoE experts from SSD: does the 32 GB ceiling move?"
date: 2026-12-13
series: llm-model-labs
series_order: 0
tags: [local-llm, magnitude, moe, expert-streaming, ssd, apple-silicon, mac-mini, inference, benchmarks, speculative-decoding]
summary: "Magnitude is an Apache 2.0 inference engine that keeps a mixture-of-experts model's most-used experts in memory and reads the rest from the SSD as tokens need them. It trended on GitHub on 11 and 12 December. Every LLM model labs entry so far picked models that fit a 32 GB Mac mini M6; this one asks what happens when the model doesn't. The bandwidth arithmetic says streaming lives or dies on the hit rate: an M6's SSD is 30 to 50 times slower than its memory, so a streamed model like Qwen 3.8 Flash Next needs about 94% of expert reads served from memory to keep pace with a smaller model that fits. Magnitude's own table for a 32 GB Mac mini shows a 180B MoE at 24 tok/s and a 552B one at 4. I lay out the test I'll run on the M6 to check those numbers."
---

Every entry in **LLM model labs** so far has started with the same filter: does it fit in 32 GB? [Qwen4-35B-A3B](/notes/2026-12-04-qwen4-35b-a3b-features-benchmarks-local-setup) barely did. [Gemma 4 31B](/notes/2026-12-05-gemma-4-26b-a4b-31b-features-benchmarks-mac-mini-m6) fit but crawled. DeepSeek V4.1 Flash didn't make the list at all, because its smallest GGUF is over 230 GB.

[Magnitude](https://github.com/magnitudedev/magnitude) attacks the filter itself. It's an inference engine, Rust underneath, that spreads a mixture-of-experts (MoE) model across GPU memory, system RAM and the SSD, and fetches experts from the slower tiers just before a token needs them. The repository was created in June and is Apache 2.0. It shot up GitHub trending on 11 and 12 December, adding roughly 2,100 and then 1,300 stars by GitRank's daily counts, and sat at 18.7K stars when I checked this morning. Releases are coming fast: 0.3.25 to 0.3.29 shipped in the four days to 13 December.

The question for this series is narrow. On a 32 GB Mac mini M6, how many tokens per second do you get when most of the experts live on the SSD, and at what point is a smaller model that fits in memory the better deal?

I haven't run it on the M6 yet. This post covers the mechanism, the arithmetic, Magnitude's own published numbers, and the test I'll run. The figures below are labelled by where they came from.

**Correction, 17 December:** three of the models here ship with an n-gram lookup table that can stay on the SSD at almost no cost, and I first counted it as weights that compete for memory. Without the table, Qwen 4 35B-A3B is 22 GB, not 44. Qwen 3.8 Flash Next is 38 GB, not 66. DeepSeek V4.1 Flash is 138 GB, not 249. I've corrected the size ratios and the conclusions drawn from them. I've also redone the arithmetic in section 2 and redrawn both figures from the tensor sizes in the Qwen 3.8 file. That lowered the M6's ceiling for it from 77 tok/s to 42, because the weights every token reads are bigger than I'd assumed. The [Engram post](/notes/2026-12-17-deepseek-engram-magnitude-memory-tiers) explains these tables.

## A note on sources

How Magnitude works comes from its [README](https://github.com/magnitudedev/magnitude), its [docs](https://docs.magnitude.dev) (the hardware, models and FAQ pages), and the doc comments in its source, mainly `inference/engine/executor/src/experts/` (`reuse.rs`, `interest.rs`, `watcher/prefetch.rs`). Benchmark numbers come from [magnitude.dev/benchmarks](https://magnitude.dev/benchmarks) (engine v0.3.20, 7 December), and model shapes and capability scores from [magnitude.dev/models](https://magnitude.dev/models). **All of those benchmark numbers are the vendor's own**, on its machines and with its settings. I haven't found an independent run yet.

M6 Mac mini SSD speeds come from Blackmagic Disk Speed Test results reported by [MacGeneration](https://www.macg.co/mac/2026/09/le-ssd-de-256-go-du-mac-mini-m6-est-plus-lent-que-le-512-go-mais-aussi-rapide-que-celui-du-m4-311207), [9to5Mac](https://9to5mac.com/2026/09/21/m6-mac-mini-review/) and [iMagazine](https://imagazine.pl/2026/11/04/mac-mini-m6-z-24-gb-ram-i-512-gb-late-2026-benchmarki-w-final-cut-pro-lightroom-macwhisper-llm-i-innych/). The per-token byte counts are my arithmetic, and I say where I had to assume something.

## 1. Why MoE makes streaming possible

A dense model touches every weight for every token. If a 70B dense model doesn't fit, each token has to drag the missing part through the SSD, and at a few GB/s that means seconds per token. Nobody streams dense models for interactive use.

An MoE model is different. Each MoE layer holds hundreds of small expert networks, and a router picks a handful per token. Qwen 3.8 Flash Next, the model Magnitude features most, has 180B parameters, 512 experts per layer and picks 10 of them. Only 6B parameters do work on a given token. About 51B more are the n-gram table. Nearly all the rest are experts that sit idle for that token, but any of them could be picked on the next one. That's why the [dense vs MoE primer](/notes/2026-09-17-dense-vs-moe-local-llms-macos) says the whole expert pool has to be resident: you don't know in advance which experts you'll need.

Expert streaming drops that requirement and bets on two things instead. Expert use is uneven: some experts get picked far more than others, and recent picks predict the next ones. And you can often guess the next experts early enough to start reading them before the token arrives.

![Diagram of expert streaming for Qwen 3.8 Flash Next, 180B total, 6B active, 512 experts with 10 per token, at Q2, 66 GB on disk, of which 28.8 GB is an n-gram table, on a 32 GB Mac. A token passes through a router that picks 10 of 512 experts. Unified memory, read at about 170 GB/s on an M6 with about 22 GB usable by the GPU, holds the shared layers and attention (about 3.6 GB, always resident), the hot experts (about 15 GB, about 44% of the expert pool, ranked by expected use), and the KV cache, macOS and apps. The internal SSD, about 3.2 GB/s on the 256 GB model and about 6 GB/s on 512 GB and up, holds about 19 GB of cold experts, read on a miss with direct uncached reads, and the 28.8 GB n-gram table, from which each token reads a few rows. A hit is served from memory; a miss makes the token wait for the SSD read. Draft tokens and a lookahead router name the next experts so they can be read ahead. On a PC there are three tiers: VRAM, system RAM, SSD. File sizes are from the GGUF; the split between memory and SSD is my estimate.](/assets/images/xst-tiers.svg)

Magnitude's version, from its docs and source:

- **Tiers.** On a PC the GPU's VRAM holds the shared layers and the most-used experts, system RAM holds the next tier, and the NVMe SSD holds the rest. On a Mac the GPU and CPU share one memory pool, so in practice there are two tiers: unified memory and the SSD.
- **What stays.** A ranking module (`reuse.rs`) estimates each expert's expected uses over the next stretch of tokens, from the router's recent choices and measured routing history, and keeps the experts with the most. Every eviction and every read ahead goes through that one ranking.
- **What gets read ahead.** An "interest ledger" (`interest.rs`) collects predictions of which experts upcoming steps will want: the exact requests of tokens being decoded, the routes of tokens the speculative drafter has proposed, and hints from a lookahead router. It orders reads by how soon and how likely they're needed, and cancels the ones that stop being likely.
- **How it reads.** Each expert is its own direct, uncached read from the model file, not OS swap or the page cache. The FAQ points out that reads cause no flash wear.

The speculative drafter does double duty here. It speeds up decoding in the usual way, by letting the main model verify several proposed tokens in one pass. And the drafted tokens' routes tell the engine which experts the next few steps will probably need, so it can fetch them early.

llama.cpp can already *open* a GGUF bigger than RAM: it memory-maps the file and lets macOS page weights in and out. That works, but the page cache knows nothing about experts. It evicts by recency of 16 KB pages, not by how likely an expert is to be picked next, and it never reads ahead on a guess. Magnitude's bet is that a cache that understands routing does much better. That's testable, and it's half of the test below.

## 2. The bandwidth arithmetic

On a Mac, decode speed is mostly bytes read per token divided by bandwidth. The [benchmarking primer](/notes/2026-09-18-benchmarking-local-llms-apple-silicon) and every lab so far used memory bandwidth alone: 170 GB/s on the M6. Streaming adds a second, much slower path:

| Path on a Mac mini M6 | Read speed | Source |
|---|---|---|
| Unified memory | ~170 GB/s | Apple spec, used throughout this series |
| Internal SSD, 512 GB and up | ~6.0–6.4 GB/s | Blackmagic, MacGeneration / 9to5Mac / iMagazine |
| Internal SSD, 256 GB | ~3.2 GB/s | Blackmagic, MacGeneration |

The SSD is roughly 27 to 53 times slower than memory. Those are sequential figures. An expert at Q2 is a few hundred KB to a few MB per layer, so real reads will land somewhat below them.

Now Qwen 3.8 Flash Next at Magnitude's Q2_0 quant, 66.4 GB on disk. Of that, 28.8 GB is the n-gram table, which stays on the SSD and is read a few rows at a time. The tensor sizes in the [GGUF header](https://huggingface.co/ISTA-DASLab/Qwen3.8-Flash-Next-GSQ-RCO-GGUF) split the other 37.6 GB into 34.0 GB of experts and 3.6 GB of everything else:

- **Routed experts per token:** 10 of 512 in each of 48 layers, at 1.38 MB each, is about 0.66 GB. Each one that isn't already in memory comes off the SSD.
- **Always read from memory:** about 3.4 GB of attention, shared experts, output layer and hyper-connections. That's a lot for a 2-bit model, because the hyper-connection weights are stored at 16 bits and take 1.3 GB on their own.
- **Ceiling with everything in memory:** about 4.0 GB per token in total, which caps decode at about 42 tok/s on the M6.
- **What fits:** the GPU gets about 22 GB of a 32 GB Mac by default. Take out 3.6 GB of shared layers and a few GB of cache, and ~15 GB of the 34 GB expert pool stays in memory: about 44%.

If routing were uniform, 44% of the pool would catch 44% of the reads. The other 56% of 0.66 GB is 0.37 GB per token off the SSD, which gives about 12 tok/s on the 6 GB/s drive and 7 tok/s on the 256 GB model's drive. Everything depends on how far real routing is from uniform.

![Line chart, illustrative. Qwen 3.8 Flash Next at Q2 on a Mac mini M6 at 170 GB/s, reading about 4.0 GB per token from memory, of which about 0.66 GB is routed experts, with misses served from the SSD. With a 6 GB/s SSD the ceiling is about 12 tok/s at a 44 percent hit rate (uniform routing), about 22 at 80 percent, about 29 at 90 percent and 42 with everything in memory. With a 3.2 GB/s SSD it is about 7 at 44 percent, 15 at 80 percent and 23 at 90 percent. For reference, Inkling 2 Mini, which fits in memory, measured 33 tok/s on an M6 in one community run; the curves reach that at about 94 and 97 percent. No drafter and no overlap of reads with compute is assumed.](/assets/images/xst-hitrate-ceiling.svg)

The curve is the article in one picture. On the faster SSD, going from a 44% to an 80% hit rate lifts the ceiling from 12 to 22 tok/s. The last 20 points take it from 22 to 42. To match the 33 tok/s that [Inkling 2 Mini](/notes/2026-12-07-inkling-2-mini-looped-moe-mac-mini-m6) gets by simply fitting, the streamed model needs a hit rate of about 94% on the faster SSD and about 97% on the 256 GB model's.

Two things push real numbers above this curve. Reads overlap with compute when the prefetcher guesses right, so a correctly predicted miss costs little. And the drafter verifies several tokens per pass, so the experts loaded for one pass can serve more than one token. One thing pushes them below it: small random reads are slower than the sequential figures in the table.

## 3. What Magnitude's own table shows

Magnitude benchmarks on three Mac minis, and one of them is a 32 GB M2 Pro. It's three generations older than the M6 and has more bandwidth (200 GB/s against 170), but it's the same memory size, which is the constraint this post is about.

![Bar chart of Magnitude's published decode speeds with speculative decoding on, for a 4K-token coding prompt. Inkling 2 Mini, 19 GB NVFP4, capability 33 percent, fits in 32 GB: 32 tok/s on a 32 GB M2 Pro Mac mini and 75 on a 48 GB M5 Pro. Qwen 4 35B-A3B, 44 GB NVFP4, capability 48 percent, bigger than 32 GB: 49 and 99 tok/s. Qwen 3.8 Flash Next, 66 GB Q2_0, capability 53 percent, bigger than both: 24 and 56 tok/s. DeepSeek V4.1 Flash, 249 GB IQ2_XXS, capability 67 percent: 4 and 13 tok/s. Capability is Magnitude's score based on Epoch AI's Capabilities Index, frontier model 100 percent. Vendor-run numbers.](/assets/images/xst-magnitude-32gb.svg)

The full rows for the 32 GB machine:

| Model | Total / active | On disk | Without n-gram table, vs 32 GB | Prefill | Decode | Capability |
|---|---|---|---|---|---|---|
| Inkling 2 Mini | 26.4B / 5.4B (looped) | 19 GB, NVFP4 | fits | 289 tok/s | 32 tok/s | 33% |
| Qwen 4 35B-A3B | 35B / 3B | 44 GB, NVFP4 | 0.7× (22 GB) | 484 tok/s | 49 tok/s | 48% |
| Qwen 3.8 Flash Next | 180B / 6B | 66 GB, Q2_0 | 1.2× (38 GB) | 222 tok/s | 24 tok/s | 53% |
| DeepSeek V4.1 Flash | 552B / 16B | 249 GB, IQ2_XXS | 4.3× (138 GB) | 57 tok/s | 4 tok/s | 67% |

*Source: magnitude.dev/benchmarks and /models. 4K-token BigCodeBench prompt, one stream, prompt cache off, each model's default drafter on, median of passes. "Capability" is Magnitude's own score, built on Epoch AI's Capabilities Index with the frontier model at 100%; it estimates scores for unrated models.*

What I read from it:

**Streaming a model a little bigger than memory works.** Qwen 4 35B-A3B at 44 GB runs at 49 tok/s on a 32 GB machine, faster than Inkling 2 Mini. Half of that file is its n-gram table, so the rest nearly fits and little has to be streamed. Qwen 3.8 Flash Next, at 1.2 times the memory without its table, still does 24 tok/s, which is usable for chat and slow for agents.

**At more than 4 times the memory size it falls off the curve.** DeepSeek V4.1 Flash at 4 tok/s, with a 4K prompt taking over a minute to read at 57 tok/s, is a batch job. Even the 48 GB M5 Pro only reaches 13.

**The hit rates must be high.** Run my formula on the M2 Pro (200 GB/s, an SSD of roughly 5 GB/s) and 24 tok/s for Qwen 3.8 Flash Next needs about 84% of expert reads served from memory if the drafter adds nothing. Uniform routing would give about 44%. Either the routing is very skewed on a coding prompt, or the read-ahead hides most of the misses, or both. That's the number I most want to measure myself.

**Prefill suffers too.** Streaming isn't only a decode cost. Qwen 3.8 Flash Next reads a prompt at 222 tok/s on the 32 GB machine, so a 32K-token agent context takes about two and a half minutes before the first token. The source mentions a "conveyor" that reads a prompt's cold experts once per layer for a whole chunk of prompt, which is the right idea, but a long prompt still routes to most of the pool.

A few cautions about this table. Every row has speculative decoding on, so decode figures are not comparable with the plain decode numbers in earlier labs. The prompt is one coding benchmark, the domain where a drafter accepts the most tokens and routing is probably most repetitive. The page doesn't say how much of each model sat in memory or what the hit rates were. And the "capability" percentages are Magnitude's, partly estimated. I use them only to rank the four models.

Magnitude also claims 2.19× faster decode and 1.32× faster prefill than Ollama's MLX backend on a 48 GB M4 Pro. The README chart doesn't name the model, so I'm leaving that claim aside until I can reproduce it.

## 4. The test I'll run on the Mac mini M6

The goal is two numbers per model: decode tok/s with the experts streamed, and the hit rate that produced it. Everything else is there to make those two honest.

**Hardware.** Mac mini M6, 32 GB, 512 GB SSD. Before anything else, a Blackmagic run to confirm the ~6 GB/s, and an `fio` random-read test at expert-sized blocks (256 KB to 4 MB) to get the SSD speed that actually applies.

**Models**, chosen to cross the fit line in steps:

| Model | Why it's in the test | Without n-gram table, vs 32 GB |
|---|---|---|
| Inkling 2 Mini, NVFP4 | The control: fits, measured at 33 tok/s in the lab | 0.6× |
| Qwen4-35B-A3B, NVFP4 44 GB | Nearly fits once its table stays on the SSD | 0.7× |
| Qwen 3.8 Flash Next, Q2_0 | The real test: a bigger model streamed | 1.2× |
| DeepSeek V4.1 Flash, IQ2_XXS | The far end, if 249 GB fits on the disk alongside the rest | 4.3× |

For the price of streaming alone, I'll run Qwen4-35B-A3B twice, once at default settings and once with Magnitude's memory limit lowered so that part of the same file has to stream.

**Engines.** Magnitude at defaults, and llama.cpp opening the same GGUFs with memory-mapping on. llama.cpp is the "dumb streaming" baseline: macOS's page cache instead of an expert-aware one. If Magnitude can't clearly beat it on the oversized models, the ranking and read-ahead aren't earning their keep.

**Runs.**

- Drafter on and off. Off gives a number comparable with the earlier labs; on is what you'd actually use.
- Prompts of 1K, 8K and 32K tokens, three runs each, median reported, prompt cache off. Time to first token and decode tok/s, as in the [benchmarking primer](/notes/2026-09-18-benchmarking-local-llms-apple-silicon).
- Cold (first request after load) and warm (fifth request in the same session), because the hot set is learned.
- **A topic switch:** warm the model on a coding task, then send it Chinese prose, then a maths proof. If expert use follows content, the hit rate should drop at each switch and recover. How fast it recovers matters more for real use than the steady-state number.

**Measuring the hit rate.** `iostat -d -w 1 disk0` during decode gives MB/s read from the SSD. Divided by tok/s, that's GB read from the SSD per token, and dividing that by the ~0.66 GB of routed experts per token gives the miss rate. `vm_stat` and `memory_pressure` alongside, to catch macOS swapping, which would ruin the numbers and show up as writes.

**Quality.** A fixed set of 20 tasks from my own work (code edits, SQL, a summary, a reasoning puzzle), scored the same way for every model. That's enough to tell whether a 53% model at 24 tok/s actually beats a 48% model at 49 on the work I'd use it for.

## 5. When streaming beats shrinking

Until I've run the test, the rule I'd work from is this.

**Stream when the model is only a little bigger than your memory, not counting any n-gram table, the drive is 512 GB or larger, and you need the quality jump.** Qwen 3.8 Flash Next on a 32 GB Mac, at 1.2 times, is the clearest case: a much more capable model than anything that fits, at speeds that are still interactive, on Magnitude's numbers.

**Shrink when you're on a 256 GB Mac mini.** Its SSD is half as fast, and every point on the hit-rate curve is worse. The disk is also too small for DeepSeek V4.1 Flash at all, and holding a 66 GB model on it is a real cost.

**Shrink when the work is agentic.** Agents send long prompts, and prefill is where streaming hurts most: minutes, not seconds, at 32K tokens. A fitting model like Qwen4-35B-A3B or Inkling 2 Mini reads prompts several times faster.

**Don't stream something more than four times your memory.** At 4 tok/s DeepSeek V4.1 Flash runs, which is impressive, but it isn't a tool you'd sit and wait on.

If the M6 numbers come close to Magnitude's M2 Pro table, the 32 GB filter in this series becomes a filter on *expert pool size relative to memory*, not total size, and future labs will get a "streamed" row. If the hit rates turn out to be a coding-prompt effect that collapses on a topic switch, the filter stays where it is.

## References

- [Magnitude repository](https://github.com/magnitudedev/magnitude) and [documentation](https://docs.magnitude.dev)
- Magnitude source: [`experts/reuse.rs`](https://github.com/magnitudedev/magnitude/blob/main/inference/engine/executor/src/experts/reuse.rs), [`experts/interest.rs`](https://github.com/magnitudedev/magnitude/blob/main/inference/engine/executor/src/experts/interest.rs), [`experts/watcher/prefetch.rs`](https://github.com/magnitudedev/magnitude/blob/main/inference/engine/executor/src/experts/watcher/prefetch.rs)
- [Magnitude benchmarks](https://magnitude.dev/benchmarks) and [model list](https://magnitude.dev/models)
- [Qwen 3.8 Flash Next GSQ-RCO GGUF](https://huggingface.co/ISTA-DASLab/Qwen3.8-Flash-Next-GSQ-RCO-GGUF), the Q2_0 file the section 2 sizes come from
- [MacGeneration: the M6 Mac mini's 256 GB SSD is slower than the 512 GB](https://www.macg.co/mac/2026/09/le-ssd-de-256-go-du-mac-mini-m6-est-plus-lent-que-le-512-go-mais-aussi-rapide-que-celui-du-m4-311207)
- [9to5Mac: M6 Mac mini review](https://9to5mac.com/2026/09/21/m6-mac-mini-review/)
- [iMagazine: Mac mini M6 benchmarks](https://imagazine.pl/2026/11/04/mac-mini-m6-z-24-gb-ram-i-512-gb-late-2026-benchmarki-w-final-cut-pro-lightroom-macwhisper-llm-i-innych/)
- [llama.cpp repository](https://github.com/ggml-org/llama.cpp)
- LLM model labs primers: [Dense vs MoE Models: Choosing a Local LLM for macOS](/notes/2026-09-17-dense-vs-moe-local-llms-macos), [Benchmarking Local LLMs on Apple Silicon](/notes/2026-09-18-benchmarking-local-llms-apple-silicon)
- LLM model labs: [Qwen4-35B-A3B](/notes/2026-12-04-qwen4-35b-a3b-features-benchmarks-local-setup), [Nemotron 3.5 Lightning](/notes/2026-12-05-nemotron-35-lightning-features-benchmarks-mac-mini-m6), [Gemma 4 26B-A4B and 31B](/notes/2026-12-05-gemma-4-26b-a4b-31b-features-benchmarks-mac-mini-m6), [Laguna XS 2.1](/notes/2026-12-05-laguna-xs-21-features-benchmarks-mac-mini-m6), [Inkling 2 Mini](/notes/2026-12-07-inkling-2-mini-looped-moe-mac-mini-m6)
