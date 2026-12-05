---
title: "LLM model labs: Gemma 4, Google's first mixture of experts against its dense 31B on a Mac mini M6"
date: 2026-12-05
series: llm-model-labs
series_order: 3
tags: [local-llm, gemma, gemma4, google, open-weights, moe, dense, llama-cpp, mlx, apple-silicon, mac-mini, benchmarks, inference]
summary: "Gemma 4 came out on 2 April under Apache 2.0, with two models that suit a 32 GB machine: the 26B-A4B, Google's first mixture of experts, and the dense 31B. Both keep Gemma 3's five-local-to-one-global attention pattern, but the global layers now use fewer, wider key-value heads and store keys and values as one tensor, which halves the growing cache. A thinking mode, 256K context and June add-ons (4-bit QAT checkpoints and MTP drafters) complete the upgrade. Against Gemma 3 27B, Google's scores jump by 15 to 80 points, though much of that comes from thinking. On a 32 GB Mac mini M6 the two models show the MoE-versus-dense trade-off clearly: the 26B-A4B runs at about 49 tok/s in 14 GB, while the 31B, though stronger, manages about 8 tok/s."
---

This is the third entry in **LLM model labs**: one open-weight model at a time, explained and sized for a **Mac mini M6 with 32 GB**. The earlier labs covered [Qwen4-35B-A3B](/notes/2026-12-04-qwen4-35b-a3b-features-benchmarks-local-setup) and [Nemotron 3.5 Lightning](/notes/2026-12-05-nemotron-35-lightning-features-benchmarks-mac-mini-m6). This one covers Google's **Gemma 4**.

Gemma 4 comes in five sizes. Two of them are the right size for this machine, and they're a useful pair because they show the main choice in local models better than any explainer. The **26B-A4B** is a mixture of experts: 25.2B parameters stored, 3.8B used per token. The **31B** is dense: every token uses all 30.7B. They share a tokenizer, a training recipe and an attention design. On the Mac mini, one writes six times faster than the other, and the slower one is the smarter.

I haven't run either myself. There are community measurements on the M6 Mac mini for both, and I use those; anything I worked out myself is marked as mine.

## A note on sources

The architecture comes from Google's [Gemma 4 model card](https://gemma.ai/models/gemma-4/model-card/), the [Gemma 4 technical report](https://arxiv.org/abs/2607.02770) (June, revised July) and each model's `config.json`. The predecessor's details come from the [Gemma 3 27B card](https://huggingface.co/google/gemma-3-27b-it) and its config. Sebastian Raschka's [release notes](https://sebastianraschka.com/blog/2026/gemma-4-release-notes.html) and Google's [visual guide](https://gemma.ai/tutorials/visual-guides/gemma-4/) helped me read the configs. Mac speeds come from community runs on [llmcheck.net](https://llmcheck.net/models/gemma-4-26b-a4b-on-m6/), [llamaperf.com](https://llamaperf.com/model/gemma-4) and [Silicon Score](https://siliconscore.com/models/gemma-4-26b-a4b/), plus two write-ups with clear methods: [Guillaume Laforge's on an M4 Pro](https://glaforge.dev/posts/2026/07/25/running-gemma-4-locally-on-mac-benchmarking-qxotic-jinfer-llama-cpp-mlx-and-connecting-java-25-with-langchain4j/) and [Trevor Lasnier's on an M4 Max](https://www.trevorlasn.com/blog/what-a-local-llm-can-do-llama-cpp-1-0).

Three things don't line up across sources:

- **Size.** The name says 26B and "A4B". The model card says 25.2B total and 3.8B active, and the report's parameter table counts 2.8B active in the layers plus a 0.74B embedding table. I use 25.2B and 3.8B.
- **Benchmarks depend heavily on who runs them.** On SWE-bench Verified, NVIDIA's harness gives the 26B-A4B 57.4; Qwen's model card gives it 17.4. I show both and say whose numbers they are.
- **Artificial Analysis** scores for Gemma 4 vary between its launch article and its current pages by too much to use. I use LMArena, a blind human-preference ranking, which the Gemma report also cites, in their place.

## 1. The Gemma family

![Timeline. February 2024: Gemma 1, 2B and 7B dense, 8K context. June 2024: Gemma 2, 2B, 9B and 27B dense, with local and global attention. March 2025: Gemma 3, 1B, 4B, 12B and 27B dense, 5 to 1 local to global attention, vision, 128K context. June 2025: Gemma 3n, E2B and E4B for phones. 2 April 2026: Gemma 4, with E2B, E4B, the 26B-A4B mixture of experts and the 31B dense model, thinking mode, 256K context, Apache 2.0. June 2026: an encoder-free 12B model, quantisation-aware trained 4-bit checkpoints and multi-token prediction drafters.](/assets/images/gemma4-lineage.svg)

Gemma is Google's open-weight line, built from the same research as Gemini. Gemma 3 (March 2025) was the last big generation: dense models up to 27B, with vision and a 128K context. Gemma 4 arrived on 2 April 2026 and got three additions in June: an encoder-free 12B, 4-bit checkpoints trained for quantisation (QAT), and drafters for speculative decoding.

| Gemma 4 model | Parameters | Layers | Context | Inputs |
| --- | --- | --- | --- | --- |
| E2B | 2.3B effective (5.1B with embeddings) | 35 | 128K | text, image, audio |
| E4B | 4.5B effective (8B with embeddings) | 42 | 128K | text, image, audio |
| 12B (June, encoder-free) | 11.95B | 48 | 256K | text, image, audio |
| **26B-A4B** (MoE) | **25.2B total, 3.8B active** | **30** | **256K** | **text, image** |
| **31B** (dense) | **30.7B** | **60** | **256K** | **text, image** |

Four things are new to the family in Gemma 4: a mixture-of-experts model, a thinking mode, a 256K context for the larger sizes, and the **Apache 2.0** licence. Gemma 1 to 3 used Google's own Gemma terms. Apache 2.0 removes the main reason companies avoided Gemma.

## 2. What's inside, and what each part does

![Comparison of the two larger Gemma 4 models. 26B-A4B: 30 layers, hidden size 2,816, each layer a mixture of experts with 128 small experts, 8 chosen per token, plus one shared expert; 25.2B parameters stored, 3.8B used per token. 31B: 60 layers, hidden size 5,376, a dense feed-forward block in every layer; all 30.7B parameters used per token. At 4-bit, the 26B-A4B reads about 2 GB of weights per token and the 31B about 17 GB, so on a Mac mini M6 the bandwidth ceilings are about 85 and 10 tokens per second; community runs measured about 49 and 8.](/assets/images/gemma4-two-models.svg)

Here are the two Gemma 4 models next to Gemma 3 27B, from the three config files:

| | Gemma 3 27B (Mar 2025) | Gemma 4 31B | Gemma 4 26B-A4B |
| --- | --- | --- | --- |
| Type | dense | dense | **mixture of experts** |
| Layers | 62 | 60 | 30 |
| Hidden size | 5,376 | 5,376 | 2,816 |
| Feed-forward | dense, 21,504 wide | dense, 21,504 wide | **128 experts (704 wide), 8 per token, + 1 shared (2,112 wide)** |
| Attention pattern | 5 local : 1 global | 5 : 1, last layer global | 5 : 1, last layer global |
| Local window | 1,024 tokens | 1,024 | 1,024 |
| Global KV heads | 16 × 128 dims, keys + values | **4 × 512 dims, keys = values** | **2 × 512 dims, keys = values** |
| Position encoding (global) | RoPE | **p-RoPE, p = 0.25** | **p-RoPE, p = 0.25** |
| Context | 128K | **256K** | **256K** |
| Thinking mode | no | **yes** | **yes** |
| MTP drafter | no | **yes, ~500M** | **yes, ~430M** |
| Licence | Gemma terms | **Apache 2.0** | **Apache 2.0** |

The 31B is Gemma 3 27B's body with a new attention cache and a lot more training. The 26B-A4B is a new design: half as many layers, half the width, and experts in place of the big dense block.

### 2.1 Mixture of experts against dense: what it means on a Mac

On home hardware, decoding speed is mostly set by memory bandwidth: for every token, the chip has to read every weight that token uses. That one fact explains the speed gap.

- **The 31B reads all 30.7B parameters for every token.** At 4-bit that's about 17 GB per token. The M6 moves 170 GB/s, so the ceiling is about 10 tok/s (my arithmetic). Measured: about 8.
- **The 26B-A4B reads only about 3.5B**: the attention layers, 8 of 128 small experts plus the shared expert in each layer, and the output layer. At 4-bit that's about 2 GB per token, a ceiling of about 85 tok/s. Measured: about 49.

Two Gemma details are worth knowing. The experts are unusually small (704 wide) and numerous, with 8 picked per token where most rivals pick 6, plus a shared expert three times the size of a routed one. And the 262K-token vocabulary is a tax: the output layer alone is 0.74B parameters, read on every token. For the MoE, that's about a fifth of everything it reads per token.

The catch is the usual one for MoE models: all 25.2B parameters still have to *fit* in memory, because any expert can be picked on the next token. You pay the memory of a 25B model and get roughly the speed of a 4B one.

### 2.2 Attention: five local layers, then one global

![Diagram of the attention pattern in the 31B model. Layers repeat in groups of six: five sliding-window layers that only see the last 1,024 tokens, then one global layer that sees everything, and the final layer is always global, giving 50 local and 10 global layers. Local layers use 16 key-value heads of dimension 256. Global layers use 4 key-value heads of dimension 512, store keys and values as one tensor, and apply rotary position encoding to a quarter of the dimensions. The cache grows by 40 KiB per token at 16-bit, half of Gemma 3 27B's 80 KiB, while the local layers hold a fixed 0.8 GiB.](/assets/images/gemma4-attention.svg)

Gemma has mixed two kinds of attention layer since Gemma 2. **Local** layers only look at the last 1,024 tokens, so their cache stops growing once the conversation passes that length. **Global** layers look at everything, so their cache grows with every token. Gemma 4 keeps Gemma 3's ratio of five local layers to one global and makes the global layers cheaper in three ways:

1. **Fewer key-value heads.** In the 31B, the global layers use 4 key-value heads where the local ones use 16. Each head is wider (512 dimensions), so the model keeps the detail but stores fewer copies.
2. **Values = keys.** Normally each token stores a key (used to find it) and a value (the content passed on). Gemma 4's global layers use the same vector for both, so they store one tensor in place of two.
3. **p-RoPE.** Position information is applied to only a quarter of each head's dimensions. The rest carry content only, which the report says helps the model retrieve facts over long distances.

The report says these choices cut the global cache by up to 37.5%. My own numbers from the configs:

| Model | Global cache growth (16-bit) | Local cache (fixed) | Total at 128K tokens |
| --- | --- | --- | --- |
| Gemma 3 27B | 80 KiB per token | 0.41 GiB | ~10.4 GiB |
| Gemma 4 31B | 40 KiB per token | 0.78 GiB | ~5.8 GiB |
| Gemma 4 26B-A4B | 10 KiB per token | 0.20 GiB | ~1.45 GiB |

These match Google's own figures. The report says an int8 cache at 32K tokens adds 0.28 GB to the 26B-A4B and 1.10 GB to the 31B; my arithmetic gives 0.27 and 1.09. So the 31B doubled its context length while halving the cache cost per token.

![Bar chart of total attention cache at 16-bit for 32K, 128K and 256K tokens. Gemma 3 27B: 2.9 and 10.4 GiB, no 256K support. Gemma 4 31B: 2.0, 5.8 and 10.8 GiB. Gemma 4 26B-A4B: 0.51, 1.45 and 2.7 GiB. Nemotron 3.5 Lightning for reference: 0.19, 0.75 and 1.5 GiB. An 8-bit cache halves each figure. On a 32 GB Mac mini, the 31B's weights take about 18 GB, so under the default GPU limit it can hold about 64K tokens at 16-bit or 128K at 8-bit; the 26B-A4B can hold its full 256K.](/assets/images/gemma4-kv-cache.svg)

**On a 32 GB machine, this decides how much context you can use.** The 26B-A4B can hold its full 256K tokens in under 3 GiB. The 31B, with about 18.5 GB of weights already loaded, has room for roughly 64K tokens at 16-bit or 128K with an 8-bit cache before it hits macOS's default GPU limit.

There's still a cost. Unlike Nemotron's Mamba layers, global attention reads the whole cache on every token, so decoding slows as the conversation grows. On the M6, the 26B-A4B drops from 49 tok/s at 1K tokens to 33 at 16K (section 6).

### 2.3 Thinking mode

Gemma 4 is Google's first Gemma that can reason before answering. Thinking is switched on by putting a `<|think|>` token at the start of the system prompt. With thinking off, the larger models still print the thought tags, just with nothing inside. In multi-turn chats, earlier thoughts should be dropped from the history, except for tool-calling turns.

There's no effort dial like Qwen 4's. Thinking is on or off, and section 6 shows why that matters on a small machine.

### 2.4 The drafter: speculative decoding, added in June

![Illustration. Each Gemma 4 model ships with a small separate drafter: a 4-layer transformer of width 1,024, about 430M parameters for the 26B-A4B and 500M for the 31B. It reads the main model's last activations and cross-attends to the main model's cache, so it needs no cache of its own, and guesses the next tokens. The main model verifies them in one pass. Measured in llama.cpp on an M4 Pro with the 26B-A4B: 40.2 tokens per second without the drafter and 45.3 with it, 13 percent faster.](/assets/images/gemma4-mtp.svg)

Every Gemma 4 size now has a matching **MTP drafter**, published as an `-assistant` checkpoint. It's a small 4-layer model (about 430M parameters for the 26B-A4B, 500M for the 31B) that guesses the next few tokens while the main model checks them in one pass. Unlike Nemotron's head, which is built into the checkpoint, Gemma's drafter is a separate file. It keeps no cache of its own: it reads the main model's cache, so it adds little memory.

Unsloth claims 1.4–2.2× in general. The one careful Mac measurement I found is smaller: on an M4 Pro MacBook Pro with llama.cpp, the 26B-A4B went from **40.2 to 45.3 tok/s (+13%)**, and prompt reading went from 112 to 154 tok/s. Drafters help most on dense models, where every saved forward pass is expensive, so the 31B may gain more. I found no measurement for it.

### 2.5 QAT checkpoints

Google also released versions trained with **quantisation-aware training**: the model learns during training to cope with 4-bit weights, so it loses less quality when you run it at 4-bit. They come as `-qat-q4_0-gguf` for llama.cpp and LM Studio, as MLX conversions (for example `mlx-community/gemma-4-26B-A4B-it-qat-4bit`), and as `w4a16` files for vLLM (31B only). The report puts the 4-bit weights at 16.2 GB for the 26B-A4B and 19.2 GB for the 31B. All the M6 measurements below used QAT builds.

### 2.6 Vision

Both models read images through a 550M-parameter vision encoder. You can pick how many tokens an image costs (70, 140, 280, 560 or 1,120), which trades detail for context. Video is read as frames, up to 60 seconds at one frame per second. Neither model takes audio; only the small E2B, E4B and 12B do.

## 3. Compared with Gemma 3

![Grouped bar chart of Google's scores for Gemma 4 31B, Gemma 4 26B-A4B and Gemma 3 27B without thinking. MMLU Pro: 85.2, 82.6, 67.6. GPQA Diamond: 84.3, 82.3, 42.4. AIME 2026: 89.2, 88.3, 20.8. LiveCodeBench v6: 80.0, 77.1, 29.1. BigBench Extra Hard: 74.4, 64.8, 19.3. Tau2 retail: 86.4, 85.5, 6.6. Tau2 telecom: 69.3, 43.0, 3.1. Terminal Bench Hard: 36.0, 14.0, 4.0. MRCR v2 at 128K: 66.4, 44.1, 13.5.](/assets/images/gemma4-benchmarks.svg)

Google's table, with Gemma 4 in thinking mode:

| Benchmark | Gemma 4 31B | Gemma 4 26B-A4B | Gemma 3 27B (no thinking) |
| --- | --- | --- | --- |
| MMLU Pro | **85.2** | 82.6 | 67.6 |
| GPQA Diamond | **84.3** | 82.3 | 42.4 |
| AIME 2026 (no tools) | **89.2** | 88.3 | 20.8 |
| LiveCodeBench v6 | **80.0** | 77.1 | 29.1 |
| Codeforces Elo | **2150** | 1718 | 110 |
| BigBench Extra Hard | **74.4** | 64.8 | 19.3 |
| IFBench | **76.0** | 72.0 | 32.0 |
| Tau2 retail (tool use) | **86.4** | 85.5 | 6.6 |
| Tau2 telecom (tool use) | **69.3** | 43.0 | 3.1 |
| Terminal Bench Hard | **36.0** | 14.0 | 4.0 |
| HLE (no tools) | **19.5** | 8.7 | – |
| MRCR v2, 8 needles, 128K | **66.4** | 44.1 | 13.5 |

**Read this carefully.** Gemma 3 had no thinking mode, so its column is a model answering immediately against models that reason first. Much of the 40-to-80-point jump on maths and coding comes from thinking. The fairer measures are the ones that don't depend on it:

- **Long context, without thinking** (report Table 9): RULER at 128K goes 66.0 → 96.4 (31B) and 89.8 (26B-A4B). Retrieval on LOFT at 128K goes 8.6 → 79.5. This is the attention redesign at work.
- **Human preference** (LMArena, June 2026): Gemma 3 27B ranked 157th at 1366 Elo. Gemma 4 31B ranks 43rd at 1451, the top dense open model on the board, just behind DeepSeek V4 Pro. The 26B-A4B ranks 61st at 1438, just above DeepSeek V4 Flash.

Between the two Gemma 4 models, the gap is small on knowledge and maths (2–3 points) and large on agent work: Tau2 telecom 69.3 against 43.0, Terminal Bench Hard 36 against 14, long-context retrieval 66.4 against 44.1. That's the usual MoE trade-off: a dense model with eight times the active parameters handles long, multi-step tasks better.

## 4. Compared with other models

NVIDIA's Nemotron card ran the 26B-A4B through its own harness next to Qwen and Nemotron, which gives a comparison not run by Google:

| Benchmark (NVIDIA harness) | Gemma 4 26B-A4B | Qwen3.6-35B-A3B | Nemotron 3.5 Lightning |
| --- | --- | --- | --- |
| SWE-bench Verified | 57.40 | **70.12** | 51.56 |
| Terminal-Bench 2.1 | 37.22 | **44.38** | 24.58 |
| GPQA Diamond | 79.61 | **83.40** | 75.44 |
| MMLU Pro | 85.20 | **85.63** | 81.94 |
| SciCode | **40.28** | 35.33 | 32.60 |
| IFBench (loose) | **77.25** | 63.71 | 71.88 |
| τ³-bench (banking) | **14.02** | 10.52 | 9.28 |
| AA-LCR (long context) | 57.56 | **61.06** | 52.00 |
| BrowseComp | 26.30 | **48.74** | 36.97 |

The 26B-A4B sits between the other two: behind Qwen 3.6 on coding and browsing, ahead on instruction following and scientific code, and ahead of Lightning on most rows. Qwen's own card is harsher. It shows the 26B-A4B at 17.4 on SWE-bench Verified and the 31B at 52.0, against Qwen 3.6's 73.4. Coding-agent benchmarks depend heavily on the agent setup around the model, so treat any single number with care.

**Hands-on reports favour the dense model.** On the Hacker News thread about Nemotron's launch, one developer ran the same app-building task across local models. The dense ~30B models, Gemma 4 31B among them, produced working apps, and the MoE models he tried (Qwen 3.6-35B and Lightning) failed. Trevor Lasnier's 10-task JavaScript suite on an M4 Max found something else worth knowing: the 26B-A4B passed **10 of 10 with thinking off in 51 seconds, and 5 of 10 with thinking on in 14 minutes.** For short, well-defined tasks, thinking cost both time and accuracy.

## 5. Running it on a Mac mini M6 (32 GB)

### 5.1 Will it fit?

![Stacked memory bars for a 32 GB Mac mini M6. 26B-A4B with an MLX 4-bit QAT build peaked at 14.3 GB in a measured run; adding a full 256K cache of 2.7 GiB still leaves about 15 GB. 31B at 4-bit needs about 18.5 GB of weights plus about 2 GB of cache at 32K tokens, close to the default GPU limit of about 22 GB. File sizes: 26B-A4B UD-Q3_K_M 12.7 GB, Q4_0 14.6 GB, MLX 4-bit 15.3 GB, UD-Q4_K_XL 17.0 GB, Q8 27.6 GB which does not fit; 31B Q4_K_M 18.3 GB, UD-Q4_K_XL 18.8 GB, Q8_0 32.6 GB which does not fit.](/assets/images/gemma4-memory-fit.svg)

**Both fit at 4-bit, but only the 26B-A4B fits comfortably.**

- **26B-A4B**: a community run on an M6 Mac mini with an MLX 4-bit QAT build peaked at **14.3 GB**. Even with a full 256K-token cache, it stays under the roughly 22 GB macOS gives the GPU by default, and leaves about 15 GB for everything else.
- **31B**: about 18.5 GB of 4-bit weights plus the cache. At 32K tokens that's about 20 GB, close to the default limit. For longer contexts, raise the limit as in the Qwen 4 lab and use an 8-bit cache.

| File | Size | Fit on 32 GB |
| --- | --- | --- |
| 26B-A4B MLX 4-bit QAT | 15.3 GB (14.3 GB peak in use) | Yes, comfortable |
| 26B-A4B Q4_0 QAT (ggml-org) | 14.6 GB | Yes, comfortable |
| 26B-A4B UD-Q4_K_XL (Unsloth) | 17.0 GB | Yes |
| 26B-A4B 8-bit | 27.6–28 GB | No |
| 31B Q4_K_M / UD-Q4_K_XL | 18.3–18.8 GB | Yes, short-to-medium context |
| 31B MLX 4-bit | 18.4 GB | Yes, short-to-medium context |
| 31B Q8_0 | 32.6 GB | No |

### 5.2 Setup

**26B-A4B with MLX** (what the M6 measurements used):

```bash
pip install mlx-lm
mlx_lm.server --model mlx-community/gemma-4-26B-A4B-it-qat-4bit --port 8080
```

**26B-A4B with llama.cpp**, with the drafter:

```bash
./llama.cpp/build/bin/llama-server \
  -hf unsloth/gemma-4-26B-A4B-it-GGUF:UD-Q4_K_XL \
  -ngl 99 -c 131072 -fa on -ctk q8_0 -ctv q8_0 \
  --model-draft gemma-4-26B-A4B-it-assistant-Q4_K_M.gguf --spec-draft-n-max 4 \
  --temp 1.0 --top-p 0.95 --top-k 64 \
  --port 8080
```

The `--model-draft` file is the drafter in GGUF form. Google publishes the drafter as `google/gemma-4-26B-A4B-it-assistant`, and the GGUF conversions on Hugging Face are community-made, so check the uploader. The draft settings are the ones from Laforge's +13% run. Drop those two flags if you don't have the drafter. To switch thinking off, add `--chat-template-kwargs '{"enable_thinking": false}'`.

**31B with llama.cpp**: raise the GPU limit and keep the context modest:

```bash
sudo sysctl iogpu.wired_limit_mb=26624   # resets on reboot

./llama.cpp/build/bin/llama-server \
  -hf unsloth/gemma-4-31B-it-GGUF:UD-Q4_K_XL \
  -ngl 99 -c 65536 -fa on -ctk q8_0 -ctv q8_0 \
  --temp 1.0 --top-p 0.95 --top-k 64 \
  --port 8080
```

Google and Unsloth agree on the sampling settings for both models: temperature 1.0, top_p 0.95, top_k 64. For the image encoder in llama.cpp, add the model's `--mmproj` file. The [local LLM toolbox](/notes/2026-06-14-local-llm-tools-comparison) note covers LM Studio and Ollama, which both run Gemma 4.

One warning about runners. On Macs, results vary more with Gemma 4 than with the other models in this series. One M1 Max owner got 5–13 tok/s from oMLX and about 40 from llama.cpp; another got 49 from oMLX on the same chip. If your numbers look far off, try another runner before blaming the hardware.

## 6. Speed, context and the cost of thinking

![Horizontal bar chart of Gemma 4 decode speed in tokens per second. 26B-A4B: M5 Max 48 GB 116.9; M4 Pro 48 GB Mac mini about 82 (user report); Mac mini M6 32 GB with SwiftLM 52.2, oMLX QAT 49.4 falling to 33 at 16K context, and LM Studio QAT 48; M4 Pro llama.cpp 40.2, 45.3 with the MTP drafter. 31B: M5 Max 128 GB MLX 26; Mac mini M6 32 GB LM Studio QAT 8; DGX Spark vLLM NVFP4 6.8. For reference, Nemotron 3.5 Lightning on the M6 with oMLX: 60.9.](/assets/images/gemma4-decode-speed.svg)

| Metric | 26B-A4B | 31B | Source |
| --- | --- | --- | --- |
| Decode, Mac mini M6 32 GB | 48–52 tok/s at short context | ~8 tok/s | Community (llmcheck, three runners) |
| Decode vs context, M6, oMLX | 49.4 (1K) · 44.7 (4K) · 40.1 (8K) · 33 (16K) | – | Community (omlx.ai) |
| Prefill, M6, oMLX, 8K prompt | 1,504 tok/s | – | Community (omlx.ai) |
| Peak memory, M6 | 14.3 GB | ~20 GB at 32K (my estimate) | Community / my arithmetic |
| Bandwidth ceiling, M6 | ~85 tok/s | ~10 tok/s | My arithmetic |
| Decode, M4 Pro, llama.cpp | 40.2; 45.3 with drafter | – | Laforge |
| Decode, M5 Max | 116.9 (48 GB) | 26 (128 GB, MLX) | Community |
| Decode, DGX Spark, NVFP4 | – | 6.8 tok/s | Classmethod |
| Cache growth, 16-bit | 10 KiB/token | 40 KiB/token | My arithmetic |
| Context | 256K | 256K | Model card |

**The 26B-A4B is quick.** About 49 tok/s at short context is close to Nemotron Lightning's 61 and faster than my estimate for Qwen 4. Prefill is fast too: an 8K-token prompt is read in about five seconds. It slows as the context grows, to about two-thirds of its short-context speed at 16K. Agent sessions that carry tens of thousands of tokens of history will run nearer 30 tok/s than 50.

**The 31B is slow.** About 8 tok/s is reading speed, not working speed. A 500-word answer takes about 80 seconds, before any thinking.

**Thinking makes the gap matter.** Thinking traces on hard questions run to thousands of tokens. At 49 tok/s, 5,000 thinking tokens take under two minutes; at 8 tok/s they take over ten. Trevor Lasnier's test suggests leaving thinking off for routine coding on the 26B-A4B, and on the 31B the case is stronger still. Keep thinking for problems that need it, and if you use the 31B with thinking on, give it work you can leave running.

## 7. Caveats

- **Old knowledge.** The training data stops in **January 2025**, nearly two years ago. Expect it not to know recent libraries, APIs or events. Pair it with search or documentation.
- **Benchmarks disagree.** The 26B-A4B's SWE-bench Verified score is 57.4 on NVIDIA's harness and 17.4 on Qwen's. Test on your own tasks.
- **Memory pressure.** Trevor Lasnier's 36 GB M4 Max hit macOS memory-pressure warnings within 90 seconds of running the 26B-A4B alongside a busy workload. On 32 GB, close what you don't need, especially with the 31B.
- **Runner variance** on Macs is larger than usual (section 5.2).
- **No audio** on the 26B-A4B or 31B, despite "multimodal" in the headlines.
- **Empty thought tags.** With thinking off, the larger models still print empty thought tags. Strip them in your client if they confuse it.

## 8. Should you run it?

**The 26B-A4B is the best all-rounder of the series so far on a 32 GB Mac mini.** It fits with room to spare, holds its full 256K context, reads images, writes at about 49 tok/s and carries an Apache 2.0 licence. On independent tests it's stronger than Nemotron Lightning and close to Qwen 3.6 apart from agentic coding. For a general assistant, document and screenshot work, and short coding tasks with thinking off, start here.

**The 31B is the smartest of the three, and the wrong size for this machine.** It ranks as the best dense open model on LMArena and does much better on long agent tasks. But at about 8 tok/s on the M6 it suits overnight batch jobs, not interactive work. If the 31B is the model you want, a 64 GB M5 Pro Mac mini, with more memory and more bandwidth, is the better buy.

**Against its predecessor**, there's no contest: if you run Gemma 3 27B, switch to the 31B for quality or the 26B-A4B for speed. Either gives you thinking, twice the context and a cheaper cache under a better licence.

### The series so far, on one machine

| Lab | Model | Memory on M6 | Decode on M6 | Strength |
| --- | --- | --- | --- | --- |
| 1 | Qwen4-35B-A3B | ~23 GB with table on SSD (raise GPU limit) | ~25–40 tok/s (my estimate) | Agentic coding, 1M context |
| 2 | Nemotron 3.5 Lightning | 18.7 GB peak | 45–61 tok/s (community) | Speed, cheap long context |
| 3 | **Gemma 4 26B-A4B** | **14.3 GB peak** | **48–52 tok/s (community)** | **Balance, vision, licence** |
| 3 | Gemma 4 31B | ~20 GB at 32K | ~8 tok/s (community) | Quality, too slow here |

Next lab: probably **poolside's Laguna XS 2.1**, a 33B coding-focused mixture of experts that most people haven't heard of. It has one known Apple Silicon bug to check first.

## References

- [Google, Gemma 4 model card](https://gemma.ai/models/gemma-4/model-card/) and [Gemma 4 overview](https://gemma.ai/models/gemma-4/)
- [Gemma Team, Gemma 4 Technical Report (arXiv 2607.02770)](https://arxiv.org/abs/2607.02770)
- [Google, A Visual Guide to Gemma 4](https://gemma.ai/tutorials/visual-guides/gemma-4/)
- [Sebastian Raschka, Gemma 4 architecture and benchmark notes](https://sebastianraschka.com/blog/2026/gemma-4-release-notes.html)
- [Google, Gemma 3 27B model card](https://huggingface.co/google/gemma-3-27b-it)
- [Unsloth, Gemma 4 guide](https://unsloth.ai/docs/models/gemma-4)
- [llmcheck.net: Gemma 4 26B-A4B on M6](https://llmcheck.net/models/gemma-4-26b-a4b-on-m6/) and [Gemma 4 31B on M6](https://llmcheck.net/models/gemma-4-31b-on-m6/)
- [llamaperf.com, Gemma 4 benchmarks](https://llamaperf.com/model/gemma-4)
- [Silicon Score, Gemma 4 26B-A4B](https://siliconscore.com/models/gemma-4-26b-a4b/) and [Gemma 4 31B](https://siliconscore.com/models/gemma-4-31b/)
- [Guillaume Laforge, Running Gemma 4 locally on Mac](https://glaforge.dev/posts/2026/07/25/running-gemma-4-locally-on-mac-benchmarking-qxotic-jinfer-llama-cpp-mlx-and-connecting-java-25-with-langchain4j/)
- [Trevor Lasnier, What a local LLM can do in 2026: Gemma 4 on llama.cpp 1.0](https://www.trevorlasn.com/blog/what-a-local-llm-can-do-llama-cpp-1-0)
- [Hacker News, April 2026 TLDR setup for Ollama and Gemma 4 26B on a Mac mini](https://news.ycombinator.com/item?id=47624731)
- [NVIDIA Nemotron 3.5 Lightning model card (cross-vendor benchmark table)](https://huggingface.co/nvidia/NVIDIA-Nemotron-3.5-Lightning-30B-A3B-BF16)
- Related notes: [Qwen 4 lab](/notes/2026-12-04-qwen4-35b-a3b-features-benchmarks-local-setup), [Nemotron 3.5 Lightning lab](/notes/2026-12-05-nemotron-35-lightning-features-benchmarks-mac-mini-m6), [Dense vs MoE Models](/notes/2026-09-17-dense-vs-moe-local-llms-macos), [Benchmarking Local LLMs on Apple Silicon](/notes/2026-09-18-benchmarking-local-llms-apple-silicon), [The Local LLM Toolbox](/notes/2026-06-14-local-llm-tools-comparison)
