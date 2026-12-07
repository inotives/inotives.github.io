---
title: "LLM model labs: Inkling 2 Mini, Thinking Machines' looped MoE, on a Mac mini M6"
date: 2026-12-07
series: llm-model-labs
series_order: 5
tags: [local-llm, inkling, thinking-machines, open-weights, moe, looped-transformer, nvfp4, llama-cpp, mlx, ollama, apple-silicon, mac-mini, benchmarks, inference]
summary: "Inkling 2 Mini is Thinking Machines Lab's first small open model: 26.4B parameters, 3.4B active, released on 20 November under Apache 2.0. It's the first looped transformer in this series. Its middle 12 layers run three times per token, which raises its effective size to 5.4B and, on the maker's table, puts it level with the dense Qwen3.8-27B and far ahead of Gemma 4 31B. It was trained and shipped in 4-bit, so the 20 GB checkpoint loses nothing in conversion. The loop has costs on a Mac: every pass re-reads the core weights and keeps its own cache, so it reads about 3 GB per token and needs 32 KiB of cache per token. One community run on a 32 GB Mac mini M6 measured 33 tok/s. It fits at 4-bit, reasons for a long time by default, and reads prompts slowly."
---

This is the fifth entry in **LLM model labs**: one open-weight model at a time, explained and sized for a **Mac mini M6 with 32 GB**. The earlier labs covered [Qwen4-35B-A3B](/notes/2026-12-04-qwen4-35b-a3b-features-benchmarks-local-setup), [Nemotron 3.5 Lightning](/notes/2026-12-05-nemotron-35-lightning-features-benchmarks-mac-mini-m6), [Gemma 4](/notes/2026-12-05-gemma-4-26b-a4b-31b-features-benchmarks-mac-mini-m6) and [Laguna XS 2.1](/notes/2026-12-05-laguna-xs-21-features-benchmarks-mac-mini-m6). This one covers **Inkling 2 Mini** from Thinking Machines Lab. I'm also evaluating it as a candidate for consumer-grade local deployment, which is why section 8 asks a slightly different question from earlier labs: not only "is it good?" but "could you hand it to someone with a 32 GB Mac?"

Two things make Inkling different from everything else in the series. It's a **looped transformer**: it runs part of its network three times for every token, trading compute for quality instead of adding parameters. And it was **trained in 4-bit from the start**, so the download is the model as trained, not a compressed copy. Both matter on a Mac, in different directions.

## A note on sources

The architecture comes from the [model card](https://thinkingmachines.ai/model-card/inkling-2-mini/), the [Hugging Face repository](https://huggingface.co/thinkingmachines/Inkling-2-Mini) and its `config.json`, `generation_config.json` and `chat_template.jinja`, and from the [Hugging Face launch blog](https://huggingface.co/blog/inkling2mini). The design and training story comes from Thinking Machines' [announcement](https://thinkingmachines.ai/news/inkling-2-mini/). File sizes come from [ggml-org's GGUFs](https://huggingface.co/ggml-org/Inkling-2-Mini-GGUF), [Unsloth](https://unsloth.ai/docs/models/inkling-2-mini) and [Ollama](https://ollama.com/library/inkling-2-mini/tags).

Mac measurements come from four places, and they aren't equally solid:

- **Pratik Gandhi's [benchmark dataset](https://huggingface.co/datasets/pratikgx/inkling-2-mini-m5-pro-mac-mini-bench)**: llama.cpp on an M5 Pro Mac mini (64 GB), five prompt lengths, three timed runs each. The most careful measurement I found.
- **[ModelFit](https://modelfit.io/blog/inkling-2-mini-mac-benchmark/)**: MLX on an M5 Pro Mac mini (48 GB).
- **[Nick Leghorn](https://blog.nickleghorn.com/2026/11/28/benchmark-test-inkling-2-mini-on-ollama-mlx-on-the-2021-m1-macbook-pro/)**: Ollama on an M1 Max (64 GB), including an agent-style test.
- **[LLMCheck](https://llmcheck.net/can-i-run/inkling-2-mini/)**, an aggregator that runs no tests itself. It lists community runs submitted to omlx.ai, including the **only Mac mini M6 figure: 33 tok/s**, a single run at 1K context. I use it, but it's one unverified data point.

Hands-on impressions come from the [Hacker News launch thread](https://news.ycombinator.com/item?id=50581260). As in every lab, **the benchmark table is the maker's own**, run in its chosen harnesses.

## 1. Where Inkling 2 Mini comes from

![Timeline. 15 July 2026: Inkling, 975B total and 41B active, text, image and audio, 1M context, open weights. Late July: Inkling-Small preview, 276B and 12B active. 5 November 2026: Inkling 2 Small, 594B and 17B active, image input and variable effort, weights published 12 November. 20 November 2026: Inkling 2 Mini, 26.4B and 3.4B active, 5.4B with loops, the first looped model, native NVFP4, Apache 2.0. Below: Mini started as a 24-layer model with 384 experts, was pruned to the 128 most-used per layer, healed on 1T distilled tokens, then SFT and 2.2T tokens of RL.](/assets/images/inkling-lineage.svg)

Thinking Machines Lab released its first model, **Inkling**, in July: a 975B-parameter mixture of experts with 41B active. A smaller preview followed, then **Inkling 2 Small** (594B, 17B active) on 5 November. **Inkling 2 Mini** came on 20 November, the first of the family small enough for a desktop.

| Model | Released | Size | Modalities | Notes |
| --- | --- | --- | --- | --- |
| Inkling | 15 Jul 2026 | 975B / 41B active | text, image, audio | 1M context, open weights |
| Inkling 2 Small | 5 Nov 2026 | 594B / 17B active | text, image | weights from 12 Nov |
| **Inkling 2 Mini** | **20 Nov 2026** | **26.4B / 3.4B active (5.4B effective)** | **text, image** | **looped, NVFP4, Apache 2.0** |

Mini wasn't trained from scratch as a small model. Thinking Machines says it started as a 24-layer model from its "mainline predictive scaling ladder" with **384 experts per layer**. Partway through training, the lab "pruned two-thirds of the experts, leaving the 128 experts that were most used in each layer". It then "healed" the pruned model on **1T tokens distilled from a larger internal Inkling model**, followed by fine-tuning with the same data mix as Inkling 2 Small and **an RL run of 2.2T tokens over 2,000 steps**. The looping was added in the same process. According to the announcement, looping the middle 12 layers beat looping the last 12 "on 27 out of 28 different evaluations," and the looped model was "over 50% more compute-efficient" than the unpruned, unlooped one.

## 2. What's inside, and what each part does

![The 24 layers in three groups. Prelude, layers 0 to 5, runs once. Core, layers 6 to 17, runs three times with the same weights; each pass starts from the prelude output and receives a gated message from the previous pass. Coda, layers 18 to 23, runs once: 48 layer visits per token. Layers 5, 11, 17 and 23 use global attention; the rest use a 1,024-token sliding window. Every layer is a mixture of experts: 8 of 128 experts, no shared expert. 24 query heads and 8 key-value heads of 128 dimensions. Hidden size 2,304, vocabulary 201,024. Layers 0 to 19 are stored in NVFP4 and the last four in MXFP8.](/assets/images/inkling-loop.svg)

From `config.json` and the model card:

| | Inkling 2 Mini |
| --- | --- |
| Layers | 24 stored; middle 12 (6–17) run 3 times → 48 visits per token |
| Attention | each 6-layer block: 5 sliding-window (1,024 tokens) + 1 global; global layers are 5, 11, 17, 23 |
| Heads | 24 query, 8 key-value, 128 dimensions; learned relative positions, an attention sink and an output gate |
| Feed-forward | every layer MoE: 128 experts (1,152 wide), 8 per token, **no shared expert** |
| Hidden size / vocab | 2,304 / 201,024 |
| Parameters | 26.4B stored; 3.4B active per pass; **5.4B effective** with three passes |
| Context | up to 1M tokens (`model_max_length` 1,048,576) |
| Input | text and images (40–4,096 px per side); no audio |
| Precision | trained and shipped in NVFP4; last 4 layers MXFP8; ~20 GB checkpoint |
| Extras | a 636 MB, 3-layer **DSpark** draft model for speculative decoding |
| Licence | Apache 2.0 |

### 2.1 Looping: more compute per token, same weights

A normal transformer runs each layer once per token. Inkling 2 Mini runs its first six layers once, then the **middle twelve three times**, then the last six once. The three passes share weights, so the extra depth costs no extra memory for parameters. In the model card's words: "The middle 12 layers run three times with shared weights, giving 48 layer applications per token from 24 layers of weights."

The passes aren't simple repeats. Each pass starts again from the output of the first six layers. Passes two and three also receive a "message" from the previous pass through a learned gate, which the lab initialised closed so that the looped model started out behaving like an unlooped one. The design builds on Kimi's attention-residuals work.

Why do it? Thinking Machines' answer is that extra passes buy reasoning ability without buying parameters. It also released a research variant with a variable number of passes, in which a "no chain-of-thought" measure of task difficulty the model could handle rose from 16 seconds of human time at one pass to 37 seconds at three, and was "roughly flat beyond three." Mini ships with a fixed three.

On a Mac, the cost is concrete. Memory holds 26.4B parameters, but **each token reads the core weights three times**, because each pass routes to different experts and the weights are far too large to stay in the chip's caches. That's the subject of section 6.

### 2.2 A pruned mixture of experts

Every one of the 24 layers is a mixture of experts: 128 experts of width 1,152, eight chosen per token, scaled by a factor of 8. Unlike Nemotron, Gemma 4 26B-A4B and Laguna, **there's no shared expert**, the always-on expert those models use to hold common knowledge. The 128 experts are the survivors of the 384 it trained with, chosen by how often they were used.

Counting from the config (my arithmetic): each layer reads about 19M attention weights and 64M expert weights per token, so one pass through all 24 layers reads about 2.0B parameters, and each extra pass through the core adds about 1.0B. That matches the model card's "each extra pass adds about 1.0B." Add the 0.46B output layer, which the large 201K vocabulary makes heavy, and **Inkling reads roughly 4.4B parameters' worth of weights per token**, about 3.1 GB at its native precision.

### 2.3 Attention, and a cache that the loop doubles

Each six-layer block has five sliding-window layers, which only look at the last 1,024 tokens, and one global layer that sees everything: 20 local layers and 4 global, the same 5 : 1 ratio as the original Inkling and Gemma 4. The global layers keep all 8 key-value heads at 128 dimensions.

The loop changes the cache arithmetic. ggml-org's model card states it directly: "Each pass keeps its own KV and convolution cache." Two of the four global layers (11 and 17) sit inside the core, so they store **three caches each**. That gives 8 global caches per token instead of 4:

![Bar chart of 16-bit attention cache. Inkling 2 Mini: 1.2 GiB at 32K tokens, 4.2 at 128K, 8.2 at 256K and 32 at 1M. The same layers without looping would need 0.6, 2.1, 4.1 and 16. Laguna XS 2.1: 1.3, 5.1 and 10. Gemma 4 26B-A4B: 0.5, 1.4 and 2.7. Nemotron 3.5 Lightning: 0.2, 0.8 and 1.5. An 8-bit cache halves each bar.](/assets/images/inkling-kv-cache.svg)

That's **32 KiB per token at 16-bit** (my arithmetic: 8 caches × 8 heads × 128 × keys and values × 2 bytes), plus a fixed ~160 MiB for the 40 sliding-window caches. It sits between Laguna's 40 KiB and Gemma 4 26B-A4B's 10 KiB. It's double what the same layers would need without the loop.

It also makes the **1M-token context** theoretical on this machine. A full 1M cache is 32 GiB at 16-bit and 16 GiB at 8-bit, before the 18 GB of weights. On 32 GB, the realistic ceiling is a few hundred thousand tokens with an 8-bit cache and a raised GPU limit, and section 6 shows why you wouldn't want to wait for a prompt that long anyway.

### 2.4 Trained in 4-bit

Most models are trained in 16-bit and quantised afterwards, and the earlier labs spent a lot of space on which quantisation to trust. Inkling skips that problem: "Most of Inkling 2 Mini's weights were trained and are deployed natively in NVFP4, with the last four layers in MXFP8 ... so there is no conversion loss from quantization." The lab trained the expert layers in 4-bit on every forward pass from pretraining through RL.

The GGUF conversions bear this out. ggml-org reports KL divergence against the 16-bit reference of 0.0029 for its NVFP4 file and 0.0030 for Q8_0. The 4-bit file is as close to the reference as the 8-bit one. Its IQ4_NL file, at the same 17.6 GB, measures 0.0095, and Unsloth's UD-Q4_K_XL measures 0.0107. Those numbers are much closer to "lossless" than a typical post-training 4-bit file.

One catch: **NVFP4 is an NVIDIA format**, and Apple GPUs have no hardware for it. On a Mac, runtimes either convert it (llama.cpp's IQ4_NL) or emulate it in software (MLX and Ollama's NVFP4 builds). Both work. The NVFP4 advantage is quality, not speed.

### 2.5 DSpark drafter

The repository includes a 636 MB, three-layer **DSpark** draft model. It reads the main model's state at visits 5, 23 and 41 and at the final layer, and proposes tokens for the main model to check. SGLang supports it on NVIDIA hardware. Unsloth's llama.cpp build accepts it with `--spec-type draft-dspark`, and Ollama has a `dflash2` tag. I found no measurement of drafting on a Mac. Treat it as a possible future speed-up, not part of the plan.

### 2.6 Thinking effort, and the loops the card warns about

Inkling uses a continuous **reasoning effort** from 0.0 to 0.99, set through the chat template's `reasoning_effort` variable. The named levels map to none 0.0, minimal 0.1, low 0.2, medium 0.7, **high 0.9 (the default)** and xhigh/max 0.99. The template turns this into a system line, "Thinking effort level: 0.9".

Two warnings come from the model card itself. First, "Setting reasoning effort to its minimum does not fully disable reasoning." Pratik Gandhi saw this as the model planning in its visible answer even at `none`, which cost it most of its instruction-following score (section 4). Second: "In internal testing the model sometimes became stuck in long reasoning loops ... We recommend setting limits on output tokens and agent turns." Launch-week users hit both. One HN commenter on a 32 GB M1 Pro gave up "after 12,000 tokens of it babbling incessantly" and found that low effort "was better." Another, on a 64 GB M4 Pro Mac mini, reported a "runaway loop" when asking it to find issues in a dataset, which ran for over three hours and 180 tool calls by their account.

## 3. Compared with Inkling 2 Small

There's no earlier small Inkling to compare against, so the useful comparison is with **Inkling 2 Small**, the 594B model Mini is effectively distilled from. Thinking Machines says Mini's "strengths mirror those of Inkling 2 Small": agentic search, tool use, coding and vision. It's also candid about the gaps: Mini "is not the strongest small model for multi-turn chat or for instructions with many constraints."

What Mini gives up against Small is scale: about 22 times fewer parameters and a third of the active compute. Its training changes are about making that smaller size go further. It keeps the 128 most-used experts out of 384, adds three passes through the core instead of more layers, and heals on 1T tokens distilled from a bigger sibling. The lab doesn't publish a Small-versus-Mini table on the same tests, so I can't put a number on the gap.

## 4. Compared with other models

Thinking Machines' table compares Mini with four larger models: Google's dense Gemma 4 31B (covered in lab 3), Alibaba's dense Qwen3.8-27B, NVIDIA's 124B Nemotron 3.5 Super VL, and Muse Glimmer.

![Grouped bars from Thinking Machines' model card. Artificial Analysis Intelligence Index v5.0: Inkling 2 Mini 20.1, Gemma 4 31B 4.4, Qwen3.8-27B 20.1, Nemotron 3.5 Super VL 13.6. SWE-bench Verified, bash only: 79.2, 46.1, 77.8, 71.1. Terminal-Bench 2.1: 71.6, 43.4, 73.0, 60.7. BrowseComp with compaction: 79.0, 37.0, 61.6, 78.9. GPQA Diamond: 86.6, 85.7, 90.5, 89.5. HLE text only: 30.7, 23.6, 33.9, 30.7. MMMU Pro: 74.9, 73.4, 76.3, 72.3. AA-Omniscience non-hallucination rate: 63.4, 14.5, 71.4, 69.5.](/assets/images/inkling-benchmarks.svg)

| Benchmark (maker's table) | Inkling 2 Mini | Gemma 4 31B | Qwen3.8-27B | Nemotron 3.5 Super VL |
| --- | --- | --- | --- | --- |
| Size (total / active) | 26.4B / 5.4B eff. | 30.7B dense | 27B dense | 124.5B / 12B |
| AA Intelligence Index v5.0 | **20.1** | 4.4 | **20.1** | 13.6 |
| SWE-bench Verified (bash only) | **79.2** | 46.1 | 77.8 | 71.1 |
| SWE-bench Pro v2 Hard | **77.9** | 14.2 | 73.8 | 44.1 |
| Terminal-Bench 2.1 | 71.6 | 43.4 | **73.0** | 60.7 |
| BrowseComp (with compaction) | **79.0** | 37.0 | 61.6 | 78.9 |
| MCP Atlas | **82.7** | 54.2 | 77.3 | 67.7 |
| GPQA Diamond | 86.6 | 85.7 | **90.5** | 89.5 |
| HLE (text only) | 30.7 | 23.6 | **33.9** | 30.7 |
| MMMU Pro (vision) | 74.9 | 73.4 | **76.3** | 72.3 |
| AA-Omniscience non-hallucination | 63.4 | 14.5 | **71.4** | 69.5 |

On its maker's numbers, Mini is level with the dense Qwen3.8-27B overall (both 20.1 on Artificial Analysis's index). It's slightly ahead on coding and well ahead on agentic search. It's slightly behind on knowledge and science, and behind on avoiding hallucination. Gemma 4 31B, the dense model from lab 3, trails on almost every agentic row here. That fits the Gemma lab's finding that much of Gemma's strength needs thinking and its own harness. The lab says Mini "leads in 32 benchmarks out of 48" against these four, and the HF blog adds a fair caveat: "In our vibe tests, it's at least comparable with Qwen 3.8 27B. More validation is needed."

Two outside numbers help. Artificial Analysis is a third party, and its index puts Mini at 20.1 on version 5.0. The [Qwen 4 lab](/notes/2026-12-04-qwen4-35b-a3b-features-benchmarks-local-setup) quoted Qwen4-35B-A3B at 25 and Nemotron Lightning at 6 on version 5.0.2. The versions differ, so treat that as a rough ordering, not a ranking. Stanford's intelligence-per-watt study, as quoted by Thinking Machines, scored Mini 0.703 on a DGX Spark, against 0.430 for Qwen3.6-35B-A3B and 0.159 for Gemma 4 26B-A4B.

**Across this series**, SWE-bench Verified is again the only shared row, and again everyone runs it differently: Inkling 79.2 (bash-only, maker), Laguna 70.9 (poolside's harness), Qwen 3.6 73.4 (Qwen's), Gemma 4 26B-A4B 57.4 and Nemotron Lightning 51.6 (NVIDIA's). Taken at face value, Inkling is the strongest repository-fixer of the models in this series that fit a 32 GB Mac.

**Hands-on reports are more mixed than the table.**

- **Quality:** HN users split. chr15m found it "as good as Qwen 27b for many tasks"; nittanymount said "qwen works better and faster." On a data-analytics exam, chriddyp gave it a B, the same as two hosted models, while "the only model that got a better score was Qwen 3.8 27B (it got a B+)."
- **Verbosity:** RandyOrion found that "in SWE workflows the output length of inkling is longer than qwen 3.8 27b xhigh," and called languages other than English "another pain point." dofm's summary: "a fast-outputting model that wastes endless tokens on thinking and then gets it wrong is not much use."
- **Structured local tests:** Pratik Gandhi's suite scored math 20/20, code 10/10 and needle recall 8/8, but instruction following 2/10, because of the planning preamble at `reasoning_effort=none`. Nick Leghorn's Ollama run scored tool use 6/6, logic 9/9 and instruction following 6/6 with thinking left on.

The pattern: strong when it's allowed to think and use tools, weak at terse, tightly constrained answers, and expensive in tokens either way.

## 5. Running it on a Mac mini M6 (32 GB)

### 5.1 Will it fit?

![Estimated footprints on a 32 GB Mac. IQ4_NL at 17.6 GB plus a 0.35 GB vision projector, an 8-bit cache for 32K tokens and about 1.5 GB of runtime comes to about 20.1 GB, under the default GPU limit of about 22 GB. With 128K of 8-bit cache, about 21.6 GB, right at the limit. Measured peaks on other Macs: about 22 GB with MLX and 23.1 GB resident with llama.cpp and a 128K slot. File sizes: Unsloth UD-IQ2_XXS 8.49 GB, UD-Q3_K_XL 13.63, UD-IQ4_XS 15.73, ggml-org IQ4_NL 17.63, NVFP4 GGUF 17.6, UD-Q4_K_XL 17.63, Ollama tags 19 to 20, UD-Q8_K_XL 22.87 which is too tight, and Q8_0 27.8 which does not fit.](/assets/images/inkling-memory-fit.svg)

**Yes, at 4-bit, and it's the official minimum.** Thinking Machines lists "Apple silicon devices with 32GB or more memory (MacBooks, Mac minis and Studios)," and 32 GB is exactly what this machine has.

- **IQ4_NL or NVFP4 GGUF (17.6 GB)** with the vision projector, 32K of context and an 8-bit cache comes to about 20 GB, under the roughly 22 GB macOS lets the GPU use by default. Start here.
- **128K of context** adds about 2 GiB of 8-bit cache and lands right at the default limit. Raise it to about 26 GB, as in the [Qwen 4 lab](/notes/2026-12-04-qwen4-35b-a3b-features-benchmarks-local-setup), and close other apps.
- **Measured peaks** on bigger Macs were 22–23 GB at short context: ModelFit's MLX run reported about 22 GB, Pratik Gandhi's llama.cpp resident memory was 23.1 GB with a 128K slot reserved, and Nick Leghorn's Ollama load was 22.2 GB. Pratik also saw **32 GB peaks during long needle tests** on their 64 GB machine. On a 32 GB Mac, that's swap, so keep contexts moderate.
- **8-bit doesn't fit.** Q8_0 is 27.8 GB, and since the 4-bit file is already near-lossless, there's nothing to gain from it.

| File | Size | Fit on 32 GB |
| --- | --- | --- |
| UD-IQ2_XXS (Unsloth) | 8.49 GB | Yes; large quality loss, for 16 GB machines only |
| UD-IQ4_XS (Unsloth) | 15.73 GB | Yes, roomy |
| **IQ4_NL (ggml-org)** | **17.63 GB** | **Yes, the default; the HF blog says it "fits in 32 GB"** |
| NVFP4 GGUF (ggml-org) | 17.6 GB | Yes; the native weights |
| UD-Q4_K_XL (Unsloth) | 17.63 GB | Yes; Unsloth's recommendation |
| Ollama `inkling-2-mini` (nvfp4 or iq4_NL) | 19–20 GB | Yes, short-to-medium context |
| UD-Q8_K_XL (Unsloth) | 22.87 GB | Too tight |
| Q8_0 (ggml-org) | 27.8 GB | No |

### 5.2 Setup

**Ollama** is the path Thinking Machines named for Macs at launch:

```bash
ollama run inkling-2-mini
```

Nick Leghorn's working setup used Ollama 0.40.18, which runs the model through its MLX runner. Pratik Gandhi found that 0.40.14 didn't have it yet. Set an output limit in your client. For example, cap `num_predict` around 8K tokens for interactive use, per the model card's advice.

**llama.cpp**, with the official GGUF:

```bash
llama-server -hf ggml-org/Inkling-2-Mini-GGUF:IQ4_NL \
  --jinja -ngl 99 -c 32768 -fa on -ctk q8_0 -ctv q8_0 \
  --temp 1.0 --top-p 1.0 --top-k 0 --min-p 0.0 \
  --chat-template-kwargs '{"reasoning_effort":"low"}' \
  -n 8192 --port 8080
```

Temperature 1.0 is the repository's default. The other sampling values are Unsloth's recommendations. `reasoning_effort` low (0.2) keeps the long thinking under control for everyday use; raise it per request for hard problems. `-n 8192` caps the reply length. You need a recent build: Unsloth updated its quants on 23 November "so mainline llama.cpp can load them," and its notes put mainline support around build b12649.

**MLX**: the HF blog says support is upstream in mlx-lm, using the native NVFP4 and MXFP8 weights without conversion:

```bash
mlx_lm.server --model thinkingmachines/Inkling-2-Mini --port 8080
```

Launch week was rough here. ModelFit had to run from MLX-VLM's main branch, and Pratik Gandhi's mlx-lm test failed to load ("Received 146 parameters not in model"). Check that your mlx-lm release postdates the Inkling support before relying on it.

## 6. Speed, context and the cost of thinking

![Bars of approximate gigabytes of weights read per generated token at 4-bit, with the Mac mini M6 ceiling and measured speed. Laguna XS 2.1 about 1.7 GB, ceiling 100, estimated 50 to 65 tok/s. Nemotron 3.5 Lightning about 2 GB, ceiling 85, measured 60.9. Gemma 4 26B-A4B about 2 GB, ceiling 85, measured 49. Inkling 2 Mini about 3.1 GB, ceiling about 55, one community measurement of 33. Gemma 4 31B dense about 17 GB, ceiling 10, measured 8.](/assets/images/inkling-bytes-per-token.svg)

**The loop sets the speed ceiling.** Reading about 3.1 GB per token on the M6's 170 GB/s gives a ceiling of about **55 tok/s** (my arithmetic). That's well below the ~85 of Nemotron Lightning and Gemma 4 26B-A4B, which read about 2 GB, and far above the dense Gemma 4 31B's 10. The one M6 figure, **33 tok/s** from a community oMLX run at 1K context, is 60% of that ceiling, in line with the other MoEs measured on this machine.

The runtime matters as much as the chip:

![Left: measured decode at short context. Mac mini M6 32 GB with oMLX 4-bit: 33 tok/s (community). M5 Pro 48 GB with oMLX: 58.2 (community). M5 Pro 48 GB with MLX-VLM main: 27 (ModelFit). M5 Pro 64 GB with llama.cpp IQ4_NL: 29.95 (Pratik Gandhi). M4 Max 64 GB with oMLX: 85 (community). M1 Max 64 GB with Ollama MLX: 23.1 (Nick Leghorn). Right: Pratik Gandhi's M5 Pro run by prompt length; decode falls from 30 tok/s at 512 tokens to 17 at 128K, and prefill from 491 to 95 tok/s. Time to first token: 1.1 s at 512 tokens, 66 s at 16K and 23 minutes at 128K.](/assets/images/inkling-speed.svg)

The same M5 Pro ran it at 27 tok/s under MLX-VLM, 30 under llama.cpp and 58 under oMLX. The model card says as much: "Support for looped models in local runtimes is new, and speed varies by runtime and hardware." Expect these numbers to improve as runtimes add loop-aware kernels. On NVIDIA hardware, Unsloth's own llama.cpp build is already 20–60% faster than mainline.

| Metric | Value | Source |
| --- | --- | --- |
| Decode, Mac mini M6 32 GB, oMLX 4-bit, 1K | **33 tok/s** | Community (omlx.ai via LLMCheck), one run |
| Decode, M5 Pro 64 GB, llama.cpp IQ4_NL | 30 → 25 → 17 tok/s at 512 / 32K / 128K | Pratik Gandhi |
| Prefill, M5 Pro 64 GB, llama.cpp | 491 → 249 → 95 tok/s at 512 / 16K / 128K | Pratik Gandhi |
| Prefill, M1 Max 64 GB, Ollama MLX | 278 tok/s at 14K; 216 at 64K | Nick Leghorn |
| Prefill, Mac mini M6 | **not measured** | – |
| Bandwidth ceiling, M6 | ~55 tok/s (~3.1 GB read per token) | My arithmetic |
| Cache, 16-bit | 32 KiB/token + ~160 MiB fixed | My arithmetic, from config |
| Context | 1M advertised; ~32K–64K practical here | Model card; my reading |

**Prompt reading is the real bottleneck.** Every token of the prompt also goes through 48 layer visits, and Mac prefill is slow for it. Gemma 4 26B-A4B read prompts at about 1,500 tok/s on the M6. Inkling managed 250–490 tok/s on an M5 Pro, which has more GPU cores than a base M6. On Pratik's machine, a 16K-token prompt took **66 seconds** to first token, and 128K took **23 minutes**. I'd expect the M6 to be slower still, though no one has measured it. For agents, prompt caching rescues follow-up turns. Nick Leghorn's Ollama run took 80 seconds for a fresh 21.5K-token agent turn but only 4.6–4.8 seconds once 95% of the prompt was cached. The first turn of every session still pays in full.

**Thinking multiplies everything.** At the default effort (0.9), hard questions produce thousands of reasoning tokens. At 33 tok/s, 5,000 tokens take 2.5 minutes, and the 12,000-token ramble an HN user abandoned would take six. One user's data-analysis questions took "between 4min-30min to answer" on an M4 Pro Mac mini, against a median of about 70 seconds hosted. Use low effort by default, cap output tokens and agent turns, and raise effort only when a task needs it.

## 7. Caveats

- **Maker's benchmarks.** The table is Thinking Machines' own, across harnesses of its choosing. The lab itself says "more validation is needed," and hands-on reports range from "as good as Qwen 27b" to "qwen works better and faster."
- **Runaway reasoning.** The model card warns about it, and users hit it within days. Minimum effort doesn't turn thinking off. Any deployment needs output-token and turn limits.
- **Slow prompt reading.** Hundreds of tokens per second, falling as prompts grow. Long-context agent work is painful on a base M6.
- **Young runtimes.** Mac support for looped models is weeks old: an MLX load failure, draft PRs and a 2× spread in speed between runtimes on the same chip. Expect speeds to change, mostly upwards.
- **Thin M6 evidence.** One community decode figure and no prefill measurement.
- **1M context is not for this machine.** Even at 8-bit, the cache alone would take 16 GiB, and reading the prompt would take hours.
- **Weak spots the maker names**: multi-turn chat and instructions with many constraints. Users add languages other than English.

## 8. Should you run it?

**For a single user who'll tune it, yes. It's the strongest model in this series on paper.** On its maker's table it matches a dense 27B model while reading only about 3 GB per token. It also has vision, an Apache 2.0 licence, and 4-bit weights with essentially no quantisation loss. Start with Ollama or the IQ4_NL GGUF, 32K of context, an 8-bit cache, low reasoning effort and an output cap.

**For consumer-grade deployment, I'd wait.** Three things stand in the way of handing it to non-experts on a 32 GB Mac:

1. **32 GB is the floor, not a comfortable fit.** Measured peaks run 22–23 GB, right at macOS's default GPU limit, and long prompts push higher. Many consumer Macs ship with 16 or 24 GB. Those need 2- or 3-bit quants that give up the model's main advantage.
2. **Unbounded thinking is a support problem.** A model that can spend minutes, or hours, on one question needs guard rails most users won't set. Your app would have to enforce effort levels, token caps and turn limits.
3. **Runtimes are still settling.** Speed varies twofold by runtime on the same chip, and MLX support had load failures in launch week. A consumer product needs a pinned, tested runtime, and the right one hasn't emerged yet.

For a consumer build today, **Gemma 4 26B-A4B** remains the safer default on 32 GB. It has measured speeds, cheap context, vision and predictable latency. Inkling 2 Mini is the one to retest in a month or two, once runtimes are loop-aware and someone has measured it properly on an M6. If its speed moves towards the 55 tok/s ceiling and effort control proves reliable, it could take the top spot.

### The series so far, on one machine

| Lab | Model | Memory on M6 | Decode on M6 | Strength |
| --- | --- | --- | --- | --- |
| 1 | Qwen4-35B-A3B | ~23 GB with table on SSD | ~25–40 tok/s (my estimate) | Agentic coding, 1M context |
| 2 | Nemotron 3.5 Lightning | 18.7 GB peak | 45–61 tok/s (community) | Speed, cheap long context |
| 3 | Gemma 4 26B-A4B | 14.3 GB peak | 48–52 tok/s (community) | Balance, vision, licence |
| 3 | Gemma 4 31B | ~20 GB at 32K | ~8 tok/s (community) | Quality, too slow here |
| 4 | Laguna XS 2.1 | ~20 GB at 32K (IQ4_XS) | ~50–65 tok/s (my estimate) | Repo-level coding, few bytes per token |
| 5 | **Inkling 2 Mini** | **~20 GB at 32K; 22–23 GB measured peaks elsewhere** | **33 tok/s (one community run)** | **Benchmarks, tool use, vision; native 4-bit** |

## References

- Thinking Machines Lab: [Inkling 2 Mini announcement](https://thinkingmachines.ai/news/inkling-2-mini/), [model card](https://thinkingmachines.ai/model-card/inkling-2-mini/), [Inkling 2 Small](https://thinkingmachines.ai/news/inkling-2-small/), [Introducing Inkling](https://thinkingmachines.ai/news/introducing-inkling/), [end-to-end 4-bit training](https://thinkingmachines.ai/blog/end-to-end-4-bit-training/)
- Hugging Face: [thinkingmachines/Inkling-2-Mini](https://huggingface.co/thinkingmachines/Inkling-2-Mini) (`config.json`, `generation_config.json`, `chat_template.jinja`), [launch blog](https://huggingface.co/blog/inkling2mini), [ggml-org GGUF](https://huggingface.co/ggml-org/Inkling-2-Mini-GGUF)
- [Unsloth: Inkling 2 Mini](https://unsloth.ai/docs/models/inkling-2-mini), [Ollama library](https://ollama.com/library/inkling-2-mini)
- Mac measurements: [Pratik Gandhi, M5 Pro Mac mini benchmark](https://huggingface.co/datasets/pratikgx/inkling-2-mini-m5-pro-mac-mini-bench), [ModelFit](https://modelfit.io/blog/inkling-2-mini-mac-benchmark/), [Nick Leghorn](https://blog.nickleghorn.com/2026/11/28/benchmark-test-inkling-2-mini-on-ollama-mlx-on-the-2021-m1-macbook-pro/), [LLMCheck](https://llmcheck.net/can-i-run/inkling-2-mini/)
- [Hacker News launch thread](https://news.ycombinator.com/item?id=50581260)
- Background: [Universal Transformers](https://arxiv.org/abs/1807.03819), [Attention Residuals](https://arxiv.org/abs/2603.15031), [Intelligence per Watt](https://arxiv.org/abs/2511.07885)
- Related notes: [Qwen 4 lab](/notes/2026-12-04-qwen4-35b-a3b-features-benchmarks-local-setup), [Nemotron 3.5 Lightning lab](/notes/2026-12-05-nemotron-35-lightning-features-benchmarks-mac-mini-m6), [Gemma 4 lab](/notes/2026-12-05-gemma-4-26b-a4b-31b-features-benchmarks-mac-mini-m6), [Laguna XS 2.1 lab](/notes/2026-12-05-laguna-xs-21-features-benchmarks-mac-mini-m6), [Dense vs MoE Models](/notes/2026-09-17-dense-vs-moe-local-llms-macos), [Benchmarking Local LLMs on Apple Silicon](/notes/2026-09-18-benchmarking-local-llms-apple-silicon)
