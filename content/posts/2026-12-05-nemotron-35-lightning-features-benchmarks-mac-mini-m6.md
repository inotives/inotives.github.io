---
title: "LLM model labs: Nemotron 3.5 Lightning, what NVIDIA changed and how it runs on a Mac mini M6"
date: 2026-12-05
series: llm-model-labs
series_order: 2
tags: [local-llm, nemotron, nvidia, open-weights, moe, mamba, hybrid, llama-cpp, mlx, apple-silicon, mac-mini, benchmarks, inference]
summary: "Nemotron 3.5 Lightning is NVIDIA's 30B-total, 3B-active open model for local agents, released on 11 August. It keeps Nemotron 3 Nano's body, 52 layers of which only 6 are attention, and changes how it was trained: 1T tokens of distillation from Nemotron 3 Super, a built-in drafting head, a 1M-token context phase and a 4-bit recipe designed for local machines. On NVIDIA's own harness it beats Nano 3 by 17 to 25 points on agentic coding and still trails Qwen 3.6 on 13 of 14 rows. It fits a 32 GB Mac mini M6 with about 13 GB to spare, and community runs measure 45 to 61 tok/s there. This lab explains the architecture with diagrams, lays out the benchmarks and works through the Mac mini setup."
---

This is the second entry in **LLM model labs**, a series where I take one open-weight model at a time, explain what it is and how it differs from its predecessor, and size it for one machine: a **Mac mini M6 with 32 GB**. The first lab covered [Qwen4-35B-A3B](/notes/2026-12-04-qwen4-35b-a3b-features-benchmarks-local-setup). This one covers NVIDIA's **Nemotron 3.5 Lightning 30B-A3B**.

Lightning isn't new. It came out on 11 August. I picked it because it's the most interesting Western model in the size class that fits a 32 GB machine, and because it's built differently from Qwen. Most of its layers aren't attention at all: they're Mamba-2 layers, which keep a fixed-size summary of the conversation in place of a cache that grows with every token. That makes long context cheap and decoding fast. The trade-off, on every benchmark that doesn't come from NVIDIA's marketing, is that it's less capable than Qwen at the same size.

I haven't run it myself. Unlike for Qwen 4, there are community measurements on an actual M6 Mac mini, and I use those. Anything I calculated or estimated is marked as mine.

## A note on sources

The architecture comes from the [Lightning model card](https://huggingface.co/nvidia/NVIDIA-Nemotron-3.5-Lightning-30B-A3B-BF16), its `config.json`, and NVIDIA's [Nemotron 3.5 Super and Lightning technical report](https://research.nvidia.com/labs/nemotron/files/NVIDIA-Nemotron-3.5-Super-and-Lightning-Technical-Report.pdf) (dated 27 October). The predecessor comes from the [Nemotron 3 white paper](https://research.nvidia.com/labs/nemotron/files/NVIDIA-Nemotron-3-White-Paper.pdf). Benchmarks are from the model card, where NVIDIA ran Lightning and its rivals through one harness, and from [Artificial Analysis](https://artificialanalysis.ai/models/nemotron-3-5-lightning). Mac speeds come from community runs collected on [llmcheck.net](https://llmcheck.net/models/nemotron-35-lightning-on-m6/) and from omlx.ai. The DGX Spark numbers come from a hands-on [Classmethod write-up](https://dev.classmethod.jp/en/articles/dgx-spark-nemotron-3-5-lightning-first-touch/). Quant details come from [Unsloth](https://unsloth.ai/docs/models/nemotron-3.5) and a [discussion on its GGUF repo](https://huggingface.co/unsloth/NVIDIA-Nemotron-3.5-Lightning-30B-A3B-GGUF/discussions/1).

The sources disagree in three places. The card says "30B (3B active)"; Artificial Analysis says 31.6B total and 3.6B active, which matches my own count from the config (about 31.6B stored, about 3.5B used per token). The card recommends temperature 1.0; Unsloth quotes NVIDIA as recommending 0.6 for thinking and 0.2 without. And Artificial Analysis scored Lightning 24 at launch but 6 today, after it moved to version 5 of its index. I use today's number and explain it in section 4.

## 1. Where Lightning comes from

![Timeline. December 2025: Nemotron 3 Nano, 30B total and about 3B active, hybrid Mamba-2 and MoE, 1M context. March 2026: Nemotron 3 Super, 120B total and 12B active, LatentMoE, trained in NVFP4. June 2026: Nemotron 3 Ultra, about 550B MoE. 11 August 2026: Nemotron 3.5 Lightning, 30B total and 3B active, the same skeleton as Nano 3, distilled from Super 3 Base, with multi-token prediction and DSpark and DFlash drafters, OpenMDW licence. October 2026: Nemotron 3.5 Super VL, 120B total and 12B active, multimodal.](/assets/images/nemotron35-lineage.svg)

NVIDIA released the Nemotron 3 family in stages: **Nano** (30B, ~3B active) in December 2025, **Super** (120B, 12B active) in March and **Ultra** (about 550B) in June. The "3.5" models are an upgrade to two of them, not a new generation:

| Model | Released | Size | Built from | Licence |
| --- | --- | --- | --- | --- |
| Nemotron 3 Nano | Dec 2025 | 30B / ~3B active | trained from scratch | NVIDIA Open Model License |
| **Nemotron 3.5 Lightning** | 11 Aug 2026 | 30B / ~3B active, text only | Nano 3 Base | **OpenMDW 1.1** |
| Nemotron 3.5 Super VL | Oct 2026 | 120B / 12B active, vision | Super 3 Base | OpenMDW 1.1 |

There is no "Nemotron 3.5 Nano". Lightning *is* the small one, and NVIDIA calls it "the smallest member of the Nemotron 3 model family." Its licence moved to OpenMDW, a permissive open licence, and the card says it's ready for commercial use.

## 2. What's inside, and what each part does

![Diagram of the 52 layers in order. 23 are Mamba-2 layers with a fixed-size state, 23 are mixture-of-experts layers using 6 of 128 routed experts plus one shared expert, and only 6 are attention layers, at positions 6, 13, 20, 27, 34 and 43. Hidden size 2,688; vocabulary 131,072. A one-layer multi-token prediction head drafts extra tokens. About 3.5B of roughly 31.6B parameters are used per token. Only the attention layers keep a cache that grows, about 6 KiB per token at FP16; the Mamba layers keep about 48 MB of state in total.](/assets/images/nemotron35-layer-stack.svg)

Lightning was initialised from Nano 3 Base, so the skeleton is identical:

| | Nemotron 3 Nano (Dec 2025) | Nemotron 3.5 Lightning (Aug 2026) |
| --- | --- | --- |
| Layers | 52: 23 Mamba-2, 23 MoE, 6 attention | same |
| Hidden size | 2,688 | same |
| Experts | 128 routed, 6 per token, 1 shared | same |
| Attention | 32 query heads, 2 KV heads, dim 128 | same |
| Multi-token prediction | no | **yes, 1-layer head transplanted from Super 3** |
| Teacher | none | **1T tokens of distillation from Super 3 Base** |
| Long-context training | yes | **21B more tokens at 1M context** |
| Speculative drafters | none | **DSpark and DFlash, shipped separately** |
| Deployment format | BF16 | **NVFP4 W4A16: 4-bit weights, 16-bit activations** |
| Licence | NVIDIA Open Model License | OpenMDW 1.1 |

So, as with Qwen 4, the name hides a story about training, not layers. Three parts of the architecture matter for running it at home.

### 2.1 Mixture of experts: why "A3B" is cheap

Each MoE layer holds 128 small expert networks. For every token, a router picks 6 of them, plus a shared expert that always runs. The experts hold about 93% of the weights. Per token, the chip reads about 3.5B parameters, not 31.6B, and on home hardware decoding speed is mostly set by how many bytes of weights it reads per token. At 4-bit that's roughly 2 GB per token. On the M6's 170 GB/s, that puts the ceiling around 85 tok/s (my arithmetic). All 31.6B still have to *fit* in memory, because any expert can be picked on the next token.

### 2.2 Mamba-2: a running summary in place of a growing cache

This is what makes Nemotron different from Qwen, Gemma and Llama. A normal attention layer keeps a key and a value for every token it has seen (the KV cache), and each new token compares itself against all of them. That cache grows with the conversation.

A Mamba-2 layer works more like a person reading. It keeps a fixed-size state, a compressed summary, and updates it as each token goes past. Lightning's Mamba layers each have 64 heads with a state size of 128, which is about 2 MB per layer and **about 48 MB in total**, in FP32, at 1K tokens or 1M. NVIDIA keeps six attention layers spread through the stack, because a summary can't recall an exact detail from 200 pages back, and attention can.

![Illustration and bar chart. Mamba-2 layers keep a fixed-size state of about 48 MB per conversation however long it gets, while the 6 attention layers keep a key-value cache of about 6 KiB per token at FP16. Cache size at FP16 for 32K, 128K, 256K and 1M tokens: Lightning 0.19, 0.75, 1.5 and 6 GiB; Qwen4-35B-A3B in llama.cpp about 0.6, 2.5, 5 and 20 GiB; a hypothetical version of Lightning with attention in all 52 layers would need about 1.6, 6.5, 13 and 52 GiB.](/assets/images/nemotron35-memory-state.svg)

The numbers make the point. With 6 attention layers × 2 KV heads × 128 dimensions × key and value × 2 bytes, Lightning's cache costs **6 KiB per token at FP16**, or about 3 KiB at 8-bit (my arithmetic). A full 128K-token context costs 0.75 GiB at FP16. The same 128K costs Qwen4-35B-A3B about 2.5 GiB in llama.cpp, and would cost 6.5 GiB if all 52 of Lightning's layers were attention. On a 32 GB Mac, that leftover memory is what lets you keep a long context open without swapping.

The second benefit is speed at long context. Attention cost grows with context length, but 46 of Lightning's 52 layers don't do attention, so decoding barely slows as the conversation grows.

### 2.3 How it was trained: a bigger teacher

![Flow diagram of the training recipe. Start from the Nemotron 3 Nano 30B-A3B base model. Transplant a multi-token prediction head from Nemotron 3 Super Base, pruned to fit, with a 100B-token warm-up. Distil for 1 trillion tokens from Super 3 Base using its top 128 logits. Extend to a 1M-token context with 21B tokens. One text-only SFT stage, then reinforcement learning with verifiable rewards. Boost the MTP head for 48 thousand steps. Quantise to NVFP4 with 4-bit weights and 16-bit activations, keeping 99.24% of BF16 accuracy. Results versus Nano 3: SWE-bench Verified 34.1 to 51.6, Terminal-Bench 2.1 8.3 to 24.6, BrowseComp 13.7 to 37.0, AA-LCR 32.8 to 52.0, GPQA 74.1 to 75.4, IFBench 72.2 to 71.9.](/assets/images/nemotron35-recipe.svg)

The technical report describes the steps:

1. **Transplant a drafting head.** NVIDIA took the multi-token prediction (MTP) head from Super 3 Base and pruned it to Lightning's size: hidden size 4,096 to 2,688, experts 512 to 128. It then trained only that head for 100B tokens with the rest frozen.
2. **Distil from Super 3.** For 1 trillion tokens, Lightning learned to match the top 128 next-token probabilities of the 120B Super 3 Base, not just the single right answer. This passes on more of what the bigger model knows than ordinary training on text does.
3. **Stretch to 1M tokens** with 21B tokens of long-context training.
4. **Post-train lightly**: one supervised fine-tuning stage on text, then reinforcement learning with verifiable rewards. Super 3.5 got a much longer pipeline; Lightning didn't.
5. **Boost the drafter** for 48,000 more steps against the finished model.
6. **Quantise for local use.** NVIDIA says it designed Lightning's 4-bit recipe "to excel in local, agentic use cases," keeping activations at 16-bit and making weights 4-bit "to minimize weight fetch." On its tests, the 4-bit checkpoint kept 99.24% of the BF16 model's accuracy (median across benchmarks).

### 2.4 Multi-token prediction and the drafters: free speed

![Illustration. The main model writes a token. The built-in one-layer multi-token prediction head guesses the next four. The main model checks them in one pass and keeps the ones it agrees with: three kept, one rejected, so four tokens come out of one pass. Measured on a DGX Spark with vLLM and NVFP4: 79.6 tokens per second without drafting, 115.8 with the DSpark drafter, a 1.45 times speed-up.](/assets/images/nemotron35-mtp.svg)

Speculative decoding means guessing several tokens cheaply, then letting the main model check them all in one pass. When the guesses are right, which happens often in code and boilerplate, you get several tokens for the price of one. Lightning gives you three ways to do it:

- the **built-in MTP head**, a single extra layer inside the checkpoint;
- **DSpark**, a stand-alone drafter that NVIDIA recommends as the default;
- **DFlash**, a second stand-alone drafter.

The one clean measurement I found is on a DGX Spark: **79.6 tok/s without drafting, 115.8 with DSpark**, a 1.45× gain for a single user. The stand-alone drafters ship as NVFP4 checkpoints for vLLM and SGLang. In llama.cpp, the built-in MTP head works with `--spec-type draft-mtp` from build b10362 (according to bartowski's GGUF page). I found no Mac measurement of any of the three.

### 2.5 Thinking on or off

Lightning is a reasoning model, and thinking is on by default. Unlike Qwen 4's four effort levels, the main card offers only a switch: `enable_thinking` true or false in the chat template. (Super 3.5 has effort levels and a reasoning budget; Unsloth's copy of the card mentions a thinking budget for Lightning but gives no example.) For coding agents, NVIDIA suggests adding `force_nonempty_content: true` so the model always writes an answer after it thinks.

## 3. Compared with Nemotron 3 Nano

![Grouped bar chart of NVIDIA's scores under one harness for Nemotron 3.5 Lightning, Nemotron 3 Nano, Qwen3.6-35B-A3B and Gemma 4 26B-A4B. SWE-bench Verified: 51.56, 34.08, 70.12, 57.4. SWE-bench Multilingual: 39.33, 14.07, 63.4, 43.4. Terminal-Bench 2.1: 24.58, 8.29, 44.38, 37.22. PinchBench: 85.37, 66.11, 88.07, 74.7. BrowseComp: 36.97, 13.74, 48.74, 26.3. AA-LCR: 52, 32.75, 61.06, 57.56. GPQA Diamond: 75.44, 74.05, 83.4, 79.61. IFBench: 71.88, 72.17, 63.71, 77.25.](/assets/images/nemotron35-benchmarks.svg)

NVIDIA ran all of these through the same harness (NeMo Gym), which is unusual and useful: the numbers are comparable with each other, though not with other vendors' own claims.

| Benchmark | Lightning | Nemotron 3 Nano | Change |
| --- | --- | --- | --- |
| SWE-bench Verified | 51.56 | 34.08 | +17.5 |
| SWE-bench Multilingual | 39.33 | 14.07 | +25.3 |
| Terminal-Bench 2.1 | 24.58 | 8.29 | +16.3 |
| PinchBench (agent tasks) | 85.37 | 66.11 | +19.3 |
| BrowseComp | 36.97 | 13.74 | +23.2 |
| AA-LCR (long context) | 52.00 | 32.75 | +19.3 |
| GDPval-AA (Elo) | 832 | 473 | +359 |
| MMLU-Pro | 81.94 | 78.46 | +3.5 |
| GPQA Diamond | 75.44 | 74.05 | +1.4 |
| HLE (text, no tools) | 11.72 | 10.89 | +0.8 |
| IFBench (loose) | 71.88 | 72.17 | −0.3 |
| AA-Omniscience | 17.50 | 20.15 | −2.7 |

The pattern is clear. The training went into **agent work**: coding, tool use, browsing and long documents gained 16 to 25 points. **Knowledge and reasoning barely moved**, and AA-Omniscience, a test of factual recall, went down. That fits how it was made: distillation and RL teach a model *how* to work, but a 3B-active model still can't *store* much more about the world.

## 4. Compared with other models

Against rivals of its own size, on the same NVIDIA table:

| Benchmark | Lightning | Qwen3.6-35B-A3B | Gemma 4 26B-A4B | gpt-oss-20B | Nemotron 3 Super (120B) |
| --- | --- | --- | --- | --- | --- |
| SWE-bench Verified | 51.56 | **70.12** | 57.40 | 52.44 | 63.08 |
| Terminal-Bench 2.1 | 24.58 | **44.38** | 37.22 | 15.17 | 39.61 |
| PinchBench | 85.37 | **88.07** | 74.70 | 57.20 | 80.36 |
| BrowseComp | 36.97 | **48.74** | 26.30 | – | 22.77 |
| AA-LCR | 52.00 | **61.06** | 57.56 | 32.88 | 58.44 |
| GPQA Diamond | 75.44 | **83.40** | 79.61 | 71.46 | 78.60 |
| IFBench (loose) | 71.88 | 63.71 | **77.25** | 68.50 | 71.92 |

Qwen 3.6, released in April, wins 13 of the 14 rows on the full card. Lightning's only win against it is instruction following. Against Gemma 4's MoE it wins PinchBench and BrowseComp and loses the rest. It clearly beats gpt-oss-20B. NVIDIA's launch pitch was "up to 4× faster output than similar-size models" and "35% faster than Qwen 3.6 35B on PinchBench at similar accuracy," which is a claim about speed, not quality.

**Artificial Analysis** puts it at **6** on its Intelligence Index v5.0.2, bottom quartile among open models of 4B–40B, where the median is 11. At launch, on the older index, it scored 24; version 5 uses harder tasks. For scale, the [Qwen 4 lab](/notes/2026-12-04-qwen4-35b-a3b-features-benchmarks-local-setup) noted Qwen4-35B-A3B at **25** on the same v5.0.2 index. The flip side shows in the cost columns: Lightning finished the index in 3.9 minutes per task (class median 15.4) using 77.8M output tokens (median 95.9M), and hosted providers serve it at about 276 tok/s for $0.06 in and $0.20 out per million tokens. It's a cheap, fast model that thinks less.

**Hands-on reports point the same way.** On the Hacker News launch thread, one developer ran a "build an app" coding test across local models: the MoE models, Qwen 3.6-35B and Lightning, "just couldn't get the job done at all," while the dense ~30B models succeeded. "They are really fast though!" Classmethod's DGX Spark tests were kinder: 5 of 5 from-scratch coding tasks (Nano 3 managed 3), 5 of 5 bug fixes and 5 of 5 basic tool calls. But with `tool_choice: required` it looped, making 159 identical calls until it ran out of tokens, and on a fixed-format report task it scored 0 of 5 with a 4K thinking budget against 10 of 15 with 16K. The author's verdict: "Fast, but a model with prerequisites for use."

## 5. Running it on a Mac mini M6 (32 GB)

### 5.1 Will it fit?

![Stacked memory bar for a 32 GB Mac mini M6: MLX 4-bit weights and runtime peaked at 18.7 GB in a measured run, leaving about 13 GB for macOS and apps, under the default GPU limit of about 22 GB. GGUF file sizes: bartowski IQ4_XS 18.9 GB and Q4_0 19.1 GB; Unsloth's low-bit files from UD-IQ1_M to UD-IQ3_XXS are all about 19.4 to 19.8 GB because llama.cpp falls back to IQ4_NL for this model's expert tensors; MXFP4_MOE 23.2 GB; UD-Q4_K_M 25.3 GB; Q8_0 35 GB does not fit.](/assets/images/nemotron35-memory-fit.svg)

**Easily.** A community run on an M6 Mac mini with an MLX 4-bit build peaked at **18.7 GB**. That's under the roughly 22 GB macOS lets the GPU use by default on a 32 GB machine, so unlike Qwen 4 you don't need to raise the limit with `sysctl`. It leaves about 13 GB for macOS, a browser and your editor.

**One trap with the GGUF files.** Lightning's expert matrices are 1,856 and 2,688 wide, and llama.cpp's K- and I-quants need widths divisible by 256. So llama.cpp falls back to IQ4_NL for the experts, which are 93% of the model. In practice, Unsloth's "1-bit", "2-bit" and "3-bit" files are all about **19.4 GB** with nearly identical contents, and an audit of the files measured all four IQ2 variants at 4.58 bits per weight. Don't download a smaller-named file expecting a smaller model. The Unsloth team said on the thread that it can't change how Hugging Face labels the files.

| File | Size | Fit on 32 GB | Note |
| --- | --- | --- | --- |
| MLX 4-bit | ~18.7 GB peak in use | Yes, comfortable | Fastest measured on the M6 |
| bartowski IQ4_XS | 18.92 GB | Yes | Honest 4-bit GGUF |
| bartowski Q4_0 | 19.06 GB | Yes | What the M5 Max llama.cpp run used |
| Unsloth UD-IQ1_M … UD-IQ3_XXS | 19.4–19.8 GB | Yes | Really IQ4_NL experts |
| Unsloth MXFP4_MOE | 23.2 GB | Yes, raise the GPU limit | |
| Unsloth UD-Q4_K_M / Q4_K_XL | 25.3–25.5 GB | Tight, raise the GPU limit | Experts become Q5_0 |
| Q8_0 | 35 GB | No | |

### 5.2 Setup

**Option A, MLX (fastest measured).** The 60 tok/s M6 run used oMLX with an MLX 4-bit build; plain `mlx-lm` is the simpler route and measured about 15% slower than oMLX on an M5 Max. Pick a 4-bit MLX conversion of `NVIDIA-Nemotron-3.5-Lightning-30B-A3B` on Hugging Face and serve it with `mlx_lm.server`. Check the conversion's notes: a plain `mlx_lm.convert` 4-bit can lose noticeably more accuracy than a mixed-precision one, as the Qwen 4 lab found.

**Option B, llama.cpp (most compatible).** Use a build from b10362 or later for MTP support:

```bash
./llama.cpp/build/bin/llama-server \
  -hf bartowski/NVIDIA-Nemotron-3.5-Lightning-30B-A3B-GGUF:IQ4_XS \
  -ngl 99 -c 131072 -fa on -ctk q8_0 -ctv q8_0 \
  --spec-type draft-mtp --spec-draft-n-max 2 \
  --temp 0.6 --top-p 0.95 \
  --port 8080
```

At 128K context the q8_0 cache is about 0.4 GiB (my arithmetic), so even 256K fits on this machine. I haven't tested the `--spec-draft-n-max 2` setting; it's a starting point borrowed from the Qwen 4 lab. If drafting makes it slower, remove the two `--spec` flags. Ollama and LM Studio both support the model, and the [local LLM toolbox](/notes/2026-06-14-local-llm-tools-comparison) note covers the runners.

### 5.3 Sampling settings

| | Thinking on | Thinking off |
| --- | --- | --- |
| Model card | temperature 1.0, top_p 0.95 | not given |
| NVIDIA, as quoted by Unsloth | temperature 0.6, top_p 0.95 | temperature 0.2 |

The two sources conflict. I'd start with 0.6 for agent and coding work, where wandering hurts, and try 1.0 for open-ended writing. Switch thinking off with `--chat-template-kwargs '{"enable_thinking": false}'` in llama.cpp, or per request.

## 6. Speed, context and the cost of thinking

![Horizontal bar chart of decode speed in tokens per second. M5 Max 128 GB: oMLX 4-bit 164.7, mlx-lm 4-bit 139.3, llama.cpp Q4_0 116.8, all community runs. DGX Spark with vLLM NVFP4: 79.6, and 115.8 with DSpark, measured by Classmethod. M5 Pro 48 GB: mlx-lm 93.7, LM Studio Q4_K_M 72.3, community. Mac mini M6 32 GB: oMLX 4-bit 60.9 at 4K context with 18.7 GB peak, and llama.cpp Q4_K_M 45 with context not stated, community. For reference, my estimate for Qwen4-35B-A3B on the same Mac mini is about 25 to 40.](/assets/images/nemotron35-decode-speed.svg)

| Metric | Value | Source |
| --- | --- | --- |
| Decode, Mac mini M6 32 GB, oMLX MLX 4-bit | 60.3 tok/s at 1K, 60.9 at 4K | Community (omlx.ai) |
| Decode, Mac mini M6 32 GB, llama.cpp Q4_K_M | 45 tok/s | Community (llmcheck) |
| Prefill, Mac mini M6, MLX, 4K prompt | 1,116 tok/s; 1.4 s to first token | Community (omlx.ai) |
| Peak memory, Mac mini M6, MLX 4-bit | 18.7 GB | Community (omlx.ai) |
| Decode, M5 Pro 48 GB | 72 (LM Studio) to 94 (MLX) tok/s | Community |
| Decode, M5 Max 128 GB | 117 (llama.cpp) to 165 (oMLX) tok/s | Community, engine authors' runs |
| Decode, DGX Spark, vLLM NVFP4 | 79.6; 115.8 with DSpark | Classmethod |
| KV cache | 6 KiB/token FP16, ~3 KiB q8_0 | My arithmetic |
| Mamba state | ~48 MB per conversation, fixed | My arithmetic |
| Context | 1M (card); 256K validated on one H100 | Model card |
| Hosted API | ~276 tok/s; $0.06 / $0.20 per 1M tokens | Artificial Analysis |

**About 45–60 tok/s on the Mac mini** is roughly 50–70% of the bandwidth ceiling I worked out in section 2.1, which is normal. It's also roughly 1.5 to 2 times my estimate for Qwen4-35B-A3B on the same machine. Prefill is good for a base chip: a 4K prompt is read in under 4 seconds, so a 30K-token codebase should take around half a minute (my extrapolation, and prefill slows somewhat as prompts grow).

The bigger number is how much it **thinks**. NVIDIA's report lists the average tokens Lightning generated per task in its own evaluations. At 60 tok/s on the Mac mini, that turns into waiting time:

| Task type (NVIDIA eval) | Tokens per task | Time at 60 tok/s |
| --- | --- | --- |
| PinchBench (agent tasks) | 7,206 | 2 min |
| GPQA Diamond (one science question) | 15,552 | 4.3 min |
| SWE-bench Verified (one coding fix) | 24,569 | 6.8 min |
| Terminal-Bench 2.1 (one terminal task) | 76,219 | 21 min |
| BrowseComp (one research question) | 142,589 | 40 min |

So the speed advantage is real, but a hard question still takes minutes. Turn thinking off for chat and quick edits. Give it a generous budget (16K or more) when you do want it to think, because Classmethod found it fails formatted tasks when the budget runs out mid-thought.

## 7. Caveats

- **It's a fast model, not a smart one.** Artificial Analysis puts it in the bottom quartile of its class, and NVIDIA's own table shows Qwen 3.6 ahead on 13 of 14 rows. Pair it with search for facts.
- **Tool loops.** With `tool_choice: required` it repeated one call 159 times in Classmethod's test. Cap tool-call counts in your agent loop.
- **GGUF names mislead.** Low-bit Unsloth files aren't actually low-bit (section 5.1).
- **Text only.** Super 3.5 VL has vision; Lightning doesn't.
- **NVFP4 is for NVIDIA GPUs.** NVIDIA's headline speed numbers come from Blackwell GPUs with NVFP4. On a Mac you use GGUF or MLX, and none of NVIDIA's speed claims transfer directly. One HN user also failed to get NVFP4 working on a DGX Spark after a day of trying, so even NVIDIA's own small box isn't plug-and-play.
- **Speed figures are community runs.** The M6 numbers come from two community benchmarks, one of them with no stated context length. Measure your own workload; the [Apple Silicon benchmarking note](/notes/2026-09-18-benchmarking-local-llms-apple-silicon) has a method.

## 8. Should you run it?

**On a 32 GB Mac mini M6, it's the easiest strong model to run.** It fits with no tweaks, leaves 13 GB free, holds 128K–256K of context for under a gigabyte, and writes at 45–60 tok/s. For a fast assistant, summarising, quick code edits, a local tool-calling worker or a long-document reader, it's a very good fit.

**For hard coding or agent work, use something smarter.** On every independent measure, Qwen4-35B-A3B and Qwen3.6-35B-A3B are stronger at the same size, at roughly half Lightning's speed. A reasonable split on one Mac mini is Lightning for fast, high-volume steps and Qwen 4 for the difficult ones. Both fit, just not at the same time with long contexts.

**Compared with its predecessor**, it's a big step: if you run Nemotron 3 Nano today, switch. The agentic gains are 16 to 25 points for the same memory and speed.

Next in the series: **Gemma 4**, Google's 26B-A4B mixture of experts and its dense 31B sibling.

## References

- [NVIDIA Nemotron 3.5 Lightning 30B-A3B model card (BF16)](https://huggingface.co/nvidia/NVIDIA-Nemotron-3.5-Lightning-30B-A3B-BF16)
- [NVIDIA, Nemotron 3.5 Super and Lightning research page](https://research.nvidia.com/labs/nemotron/Nemotron-3.5-Super-and-Lightning/)
- [NVIDIA, Nemotron 3.5 Super and Lightning technical report (PDF)](https://research.nvidia.com/labs/nemotron/files/NVIDIA-Nemotron-3.5-Super-and-Lightning-Technical-Report.pdf)
- [NVIDIA, Nemotron 3 white paper (PDF)](https://research.nvidia.com/labs/nemotron/files/NVIDIA-Nemotron-3-White-Paper.pdf)
- [Unsloth, Nemotron 3.5 guide](https://unsloth.ai/docs/models/nemotron-3.5)
- [Unsloth GGUF repo](https://huggingface.co/unsloth/NVIDIA-Nemotron-3.5-Lightning-30B-A3B-GGUF) and [discussion on the IQ4_NL fallback](https://huggingface.co/unsloth/NVIDIA-Nemotron-3.5-Lightning-30B-A3B-GGUF/discussions/1)
- [bartowski GGUF quants](https://huggingface.co/bartowski/NVIDIA-Nemotron-3.5-Lightning-30B-A3B-GGUF)
- [llmcheck.net: Lightning on M6](https://llmcheck.net/models/nemotron-35-lightning-on-m6/), [on M5 Pro](https://llmcheck.net/models/nemotron-35-lightning-on-m5-pro/), [on M5 Max](https://llmcheck.net/models/nemotron-35-lightning-on-m5-max/)
- [Classmethod, "I tried NVIDIA Nemotron 3.5 Lightning 30B-A3B-NVFP4" (DGX Spark)](https://dev.classmethod.jp/en/articles/dgx-spark-nemotron-3-5-lightning-first-touch/)
- [Artificial Analysis, Nemotron 3.5 Lightning](https://artificialanalysis.ai/models/nemotron-3-5-lightning)
- [Digital Applied, Nemotron 3.5 Lightning: built for speed, not peak](https://www.digitalapplied.com/blog/nvidia-nemotron-3-5-lightning-30b-a3b-efficiency-tier-2026)
- [Hacker News, Nvidia Nemotron 3.5 Lightning and NeMo Switchyard](https://news.ycombinator.com/item?id=49263340)
- Related notes: [Qwen 4 lab](/notes/2026-12-04-qwen4-35b-a3b-features-benchmarks-local-setup), [Dense vs MoE Models](/notes/2026-09-17-dense-vs-moe-local-llms-macos), [Benchmarking Local LLMs on Apple Silicon](/notes/2026-09-18-benchmarking-local-llms-apple-silicon), [How to Read an Open-Source LLM Listing](/notes/2026-08-08-how-to-choose-local-llm), [The Local LLM Toolbox](/notes/2026-06-14-local-llm-tools-comparison)
