---
title: "LLM model labs: Laguna XS 2.1, poolside's coding MoE, and the Metal bug that hid it from Macs"
date: 2026-12-05
series: llm-model-labs
series_order: 4
tags: [local-llm, laguna, poolside, open-weights, moe, coding-agents, llama-cpp, mlx, apple-silicon, mac-mini, benchmarks, inference]
summary: "Laguna XS 2.1 is a 33B-total, 3B-active mixture of experts from poolside, a coding-AI company most people haven't heard of. Released on 2 July as a refresh of April's Laguna XS.2, it keeps the same architecture and gains 5.4 points on SWE-bench Multilingual. On poolside's own benchmarks it is close to Qwen 3.6 on SWE-bench and well behind on terminal tasks. It reads fewer weights per token than any model in this series, but its attention cache is four times Gemma 4 26B-A4B's, and its activations grow large enough in the last ten layers that llama.cpp on Macs produced garbage until a fix on 26 October. It fits a 32 GB Mac mini M6 at 4-bit with care. Nobody has published a Mac speed measurement yet; I estimate 50 to 65 tok/s."
---

This is the fourth entry in **LLM model labs**: one open-weight model at a time, explained and sized for a **Mac mini M6 with 32 GB**. The earlier labs covered [Qwen4-35B-A3B](/notes/2026-12-04-qwen4-35b-a3b-features-benchmarks-local-setup), [Nemotron 3.5 Lightning](/notes/2026-12-05-nemotron-35-lightning-features-benchmarks-mac-mini-m6) and [Gemma 4](/notes/2026-12-05-gemma-4-26b-a4b-31b-features-benchmarks-mac-mini-m6). This one covers **Laguna XS 2.1** from poolside.

Laguna is the odd one out. Qwen, NVIDIA and Google are household names in AI; poolside isn't, and Laguna XS.2, its first open model, came out only in April. It's built for one job: running coding agents. It's also the model in this series with the least evidence behind it on a Mac. Until late October it didn't run correctly on Apple Silicon in llama.cpp at all, and as far as I can find, nobody has published a speed measurement for it on any Mac since. So this lab is more explanation and estimate than the others, and I mark the estimates as such.

## A note on sources

The architecture and training come from poolside's [Laguna M.1/XS.2 technical report](https://poolside.ai/assets/laguna/laguna-m1-xs2-technical-report.pdf) (25 May), the [XS 2.1 model card](https://huggingface.co/poolside/Laguna-XS-2.1) and its `config.json`. The release history comes from poolside's posts on [XS.2 and M.1](https://poolside.ai/blog/introducing-laguna-xs2-m1), [XS 2.1](https://poolside.ai/blog/introducing-laguna-xs-2-1) and [S 2.1](https://poolside.ai/blog/introducing-laguna-s-2-1). The Mac story comes from llama.cpp's GitHub: the support PR [#25165](https://github.com/ggml-org/llama.cpp/pull/25165), the bug report [#30896](https://github.com/ggml-org/llama.cpp/issues/30896) and the fix [#31147](https://github.com/ggml-org/llama.cpp/pull/31147). File sizes come from the Hugging Face listings. User reports come from Hacker News threads on the [XS.2 launch](https://news.ycombinator.com/item?id=47936511), [S 2.1](https://news.ycombinator.com/item?id=48995261) and [Nemotron 3.5](https://news.ycombinator.com/item?id=49263340).

Three caveats up front:

- **Every benchmark number is poolside's own**, run in its own agent harness (pool). I found no independent evaluation, and Artificial Analysis doesn't list the model.
- **The model card is out of date** on llama.cpp. It still says support isn't upstream (it was merged on 22 July) and that the Mac fix is "pending in #25389" (that PR was closed without merging; a different fix landed in October).
- **No measured Mac speed exists** that I could find, for XS 2.1 or XS.2. The speed section is my arithmetic plus one third-party estimate.

## 1. Where Laguna comes from

![Timeline. 28 April 2026: poolside releases Laguna M.1, 225.8B total and 23.4B active, and Laguna XS.2, 33.4B total and 3B active, built in five weeks, Apache 2.0. 25 May 2026: technical report, more than 30T training tokens. 2 July 2026: Laguna XS 2.1, same architecture as XS.2, plus 5.4 points on SWE-bench Multilingual, OpenMDW licence and DFlash drafters. 21 July 2026: Laguna S 2.1, 118B total and 8B active, 1M context. llama.cpp support merged on 22 July, a YaRN fix on 13 October and a Metal overflow fix on 26 October.](/assets/images/laguna-lineage.svg)

poolside released two models on 28 April: **Laguna M.1** (225.8B total, 23.4B active), its flagship, and **Laguna XS.2** (33.4B total, 3B active), which it open-sourced under Apache 2.0. The technical report says XS.2 went from start of training to release in five weeks, using lessons from M.1. **XS 2.1** followed on 2 July and **Laguna S 2.1** (118B, 8B active) on 21 July.

| Model | Released | Size | Weights | Licence |
| --- | --- | --- | --- | --- |
| Laguna M.1 | 28 Apr 2026 | 225.8B / 23.4B active | open from 26 May | – |
| Laguna XS.2 | 28 Apr 2026 | 33.4B / 3B active | open | Apache 2.0 |
| **Laguna XS 2.1** | **2 Jul 2026** | **33B / 3B active** | **open: BF16, FP8, NVFP4, INT4, GGUF** | **OpenMDW 1.1** |
| Laguna S 2.1 | 21 Jul 2026 | 118B / 8B active | open | OpenMDW 1.1 |

**What changed from XS.2 to XS 2.1?** Less than the version number suggests. poolside says the architecture is the same. The headline is SWE-bench Multilingual "up 5.4 points to 63.1%," plus "stronger performance on terminal-style tasks." The S 2.1 post says S 2.1 was "trained on exactly the same pre-training data as XS 2.1," which suggests XS 2.1 got a refreshed data mix, but poolside doesn't describe the training changes. The other changes are packaging: a move from Apache 2.0 to OpenMDW (also permissive), official FP8, NVFP4 and INT4 checkpoints, and **DFlash** draft models for speculative decoding.

## 2. What's inside, and what each part does

![Diagram of the 40 layers. Every fourth layer, starting with the first, uses global attention with 48 query heads; the other 30 use sliding-window attention over the last 512 tokens with 64 query heads. All layers use 8 key-value heads of dimension 128 and a per-head output gate. The first layer has a dense feed-forward block; the other 39 are mixtures of experts with 256 small experts, 8 chosen per token, plus one shared expert. Hidden size 2,048, vocabulary 100,352. About 33B parameters stored, about 2.8B used per token.](/assets/images/laguna-layer-stack.svg)

From the config and the report:

| | Laguna XS 2.1 |
| --- | --- |
| Layers | 40: 10 global attention, 30 sliding-window (3 : 1) |
| Sliding window | 512 tokens |
| Attention heads | global layers 48 query heads, window layers 64; 8 key-value heads × 128 in both |
| Attention extras | per-head output gate; RoPE on half the dimensions in global layers |
| Feed-forward | layer 1 dense (8,192 wide); layers 2–40: 256 experts (512 wide), 8 per token + 1 shared |
| Router | sigmoid scores, normalised after picking the top 8; routed output × 2.5 |
| Hidden size / vocab | 2,048 / 100,352 |
| Parameters | ~33B stored, ~2.8B used per token (my count) |
| Context | trained to 128K; 256K by doubling the RoPE scale, without further training |
| Training | >30T tokens, Muon optimizer, from scratch |
| Thinking | on by default; "interleaved thinking with preserved thinking" |

### 2.1 Mixture of experts, and where each token's work goes

The mixture of experts works the same way as in the earlier labs: 256 small experts per layer, 8 chosen for each token, plus a shared expert that always runs. Laguna's experts are the smallest in the series (512 wide), and it picks 8 of them, like Gemma 4.

What's unusual is the balance. Counting from the config, Laguna reads about **2.8B parameters per token**, the fewest in the series, and **about half of that is attention**:

![Stacked bar chart of the weights each model reads per generated token, in billions. Laguna XS 2.1: attention 1.43, experts and dense block 1.15, output layer 0.21, about 2.8 in total. Gemma 4 26B-A4B: attention 1.11, experts 1.96, output layer 0.74, about 3.8. Nemotron 3.5 Lightning: attention and Mamba 1.27, experts 1.84, output layer 0.35, about 3.5.](/assets/images/laguna-active-split.svg)

The 30 sliding-window layers each carry 64 query heads, which is a lot of attention weight for a model with a 2,048-wide hidden state. The small vocabulary (100K tokens against Gemma's 262K) keeps the output layer cheap. For a Mac, fewer bytes per token means a higher speed ceiling: at 4-bit, Laguna reads about 1.7 GB per token, so on the M6's 170 GB/s the ceiling is about **100 tok/s** (my arithmetic). For comparison, Gemma 4 26B-A4B's ceiling is about 85.

### 2.2 Attention: three local layers to one global, and a heavier cache

Like Gemma 4, Laguna mixes **sliding-window** layers, which only see the last 512 tokens, with **global** layers that see everything. Two differences matter at home:

- **The ratio is 3 : 1, not 5 : 1**, so a larger share of layers keep a growing cache: 10 of 40.
- **The global layers keep all 8 key-value heads**, at 128 dimensions each. Gemma 4 26B-A4B cut its global layers to 2 heads and stores keys and values as one tensor.

The result is **40 KiB of cache per token at 16-bit** (my arithmetic: 10 layers × 8 heads × 128 × keys and values × 2 bytes), four times Gemma 4 26B-A4B's 10 KiB and nearly seven times Nemotron Lightning's 6. The sliding-window layers add only a fixed ~60 MiB.

![Bar chart of attention cache at 16-bit for 32K, 128K and 256K tokens. Laguna XS 2.1: 1.31, 5.06 and 10.06 GiB. Laguna with llama.cpp's --swa-full option, which keeps full sliding-window caches so prompts can be reused: about 5 and 20 GiB at 32K and 128K. Gemma 4 26B-A4B: 0.51, 1.45 and 2.7 GiB. Nemotron 3.5 Lightning: 0.19, 0.75 and 1.5 GiB. An 8-bit cache roughly halves each figure.](/assets/images/laguna-kv-cache.svg)

There's a llama.cpp wrinkle as well. A commenter on the support PR found that **`--swa-full` is needed to reuse a cached prompt** with this model. Agents resend the whole conversation every turn, so prompt reuse matters, but `--swa-full` keeps full-length caches for the window layers too. That raises the cost to about 160 KiB per token: 5 GiB at 32K tokens. Without it, each agent turn has to re-read the whole prompt. On a 32 GB Mac you have to choose between long context and fast follow-up turns.

### 2.3 Activation outliers, and the bug that broke Macs

![Illustration. In Laguna's residual stream, the largest activations stay small for about 30 layers and then grow sharply in the last 10, per poolside's technical report. On Apple's Metal backend, llama.cpp's expert matrix multiply stored inputs as 16-bit floats, which top out at 65,504. Laguna's activations exceeded that, and the model repeated an assistant token or returned nothing. A fix enabling input rescaling for Laguna landed in llama.cpp on 26 October. poolside's own 4-bit build keeps the last 10 layers at 8-bit for the same reason.](/assets/images/laguna-outliers.svg)

This is the most useful thing to know before you try Laguna on a Mac, and it explains two odd facts at once.

poolside's report describes "an accumulation of outlier activations beginning around layer 30 of the 40-layer network." In the last ten layers, a few values in the model's internal state grow far larger than the rest. That had two consequences:

1. **poolside's own 4-bit checkpoint keeps the last 10 layers at 8-bit.** Plain 4-bit quantisation of those layers "introduced a non-negligible quality drop." Community GGUFs (bartowski, ggml-org and others) use their own recipes, and I haven't seen any of them treat these layers specially.
2. **Macs produced garbage.** On Apple's Metal backend, llama.cpp's expert matrix multiply stored its inputs as 16-bit floats, which can't hold values above 65,504. Laguna's activations overflowed. A poolside engineer reported it in July ([#25389](https://github.com/ggml-org/llama.cpp/pull/25389), closed without merging), and in October a user traced it precisely ([#30896](https://github.com/ggml-org/llama.cpp/issues/30896)): on an M4 Max, Laguna printed nothing but a repeated `<assistant>` token whenever the prompt was processed in batches of 32 or more tokens. Batches of 31, `--cpu-moe` and CPU-only runs all worked.

The fix landed on **26 October** ([#31147](https://github.com/ggml-org/llama.cpp/pull/31147), "enable moe amax rescaling for laguna"), and current llama.cpp source has Laguna on the list of models whose expert inputs get rescaled. The bug report itself was closed as "stale" on 4 December, which makes it look unresolved when it isn't. **Use llama.cpp 1.0 (13 November) or any build from late October on.** On an older build, `-ub 31` works around it at the cost of slower prompt reading. The model card's warning about Ollama returning empty output on Apple Silicon is the same bug; whether a given Ollama version is fixed depends on which llama.cpp it bundles.

### 2.4 DFlash drafters

poolside ships a **DFlash** draft model for each XS 2.1 checkpoint: "a 5-layer Llama-style draft model that proposes up to 7 tokens per step at ~70% per-position acceptance on coding tasks." poolside says it "double[s] the achieved tok/s" on its GPUs. The draft models are aimed at vLLM, SGLang and TensorRT-LLM. In llama.cpp, a user on the support PR couldn't load the DFlash GGUF ("wrong number of tensors"), and there are only community conversions. I wouldn't count on drafting on a Mac yet.

### 2.5 Thinking

Laguna thinks by default and is meant to keep earlier reasoning between agent turns ("preserved thinking"). Without the earlier thinking blocks in the history, the card warns, "Reasoning may not be generated in follow-up steps." All poolside's benchmarks ran with thinking on. In llama.cpp, users hit two problems: runaway reasoning with `--jinja` (one workaround was `--reasoning off`), and, on the S 2.1 thread, one user who couldn't make XS reason at all but found it, without thinking, "shockingly good at researching using web tool calls" and "very fast."

## 3. Compared with Laguna XS.2

![Grouped bar chart of poolside's published scores. SWE-bench Verified: Laguna XS 2.1 70.9, XS.2 69.9, Qwen3.6-35B-A3B 73.4, North Mini Code 67.6, Claude Haiku 4.5 73.3. SWE-bench Multilingual: 63.1, 57.7, 67.2. SWE-Bench Pro: 47.6, 46.3, 49.5, 40.2, 39.5. Terminal-Bench 2.0: 37.5, 35.7, 51.5, 36.0, 29.8.](/assets/images/laguna-benchmarks.svg)

| Benchmark (poolside harness) | Laguna XS 2.1 | Laguna XS.2 | Change |
| --- | --- | --- | --- |
| SWE-bench Verified | 70.9 | 69.9 | +1.0 |
| SWE-bench Multilingual | 63.1 | 57.7 | **+5.4** |
| SWE-Bench Pro | 47.6 | 46.3 | +1.3 |
| Terminal-Bench 2.0 | 37.5 | 35.7 | +1.8 |

It's a point release in substance as well as in name. The one real gain is on non-Python repositories (SWE-bench Multilingual), which poolside notes matches the much bigger M.1 "at a seventh of the size." Everything else moved by one or two points. If you already run XS.2 well, there's little reason to switch, apart from the drafters and the official quantised builds.

## 4. Compared with other models

On poolside's own table:

| Benchmark (poolside harness) | Laguna XS 2.1 | Qwen3.6-35B-A3B | North Mini Code 30B | MAI-Code-1-Flash 137B | Claude Haiku 4.5 |
| --- | --- | --- | --- | --- | --- |
| SWE-bench Verified | 70.9 | **73.4** | 67.6 | 71.6 | 73.3 |
| SWE-bench Multilingual | 63.1 | **67.2** | – | 65.5 | – |
| SWE-Bench Pro | 47.6 | 49.5 | 40.2 | **51.2** | 39.5 |
| Terminal-Bench 2.0 | 37.5 | 51.5 | 36.0 | **54.8** | 29.8 |

On fixing bugs in real repositories (SWE-bench), Laguna is within 2–4 points of Qwen 3.6 and level with Claude Haiku 4.5. On **terminal tasks** it's well behind: 37.5 against Qwen's 51.5. poolside's own leaderboard in the S 2.1 post tells the same story with harder tests. On Terminal-Bench 2.1 XS 2.1 scores 33.4, against Qwen3.6-35B-A3B's 44.9. On DeepSWE, a long-horizon test, it scores **0.3**, which is effectively zero.

**Across this series**, the only shared benchmark is SWE-bench Verified, and every vendor runs it differently: Laguna 70.9 (poolside's harness), Qwen 3.6 73.4 (Qwen's) or 70.1 (NVIDIA's), Gemma 4 26B-A4B 57.4 (NVIDIA's), Nemotron Lightning 51.6 (NVIDIA's). Taken at face value, Laguna is the strongest repository-fixer of the models that fit this Mac apart from Qwen. But the harness matters: Gemma 4 26B-A4B scored 57.4 on NVIDIA's harness and 17.4 on Qwen's.

**Hands-on reports are few but interesting.** In the Hacker News coding test mentioned in the earlier labs, the developer built a collaborative whiteboard app with several local models. The MoE models from Qwen and NVIDIA failed, while Laguna XS "performed similarly to the dense models" and succeeded. It then failed a drawing task the dense models passed: "Laguna drew random scribbles." On the XS.2 launch thread, one user found the web version "less capable than Gemma4-E2B in virtually any harness." The reports are mixed, and the one consistent theme is that Laguna works best inside a coding-agent loop, which is what poolside built it for.

## 5. Running it on a Mac mini M6 (32 GB)

### 5.1 Will it fit?

![Stacked memory bars for a 32 GB Mac mini M6. IQ4_XS at 18.2 GB plus an 8-bit cache for 32K tokens stays under the default GPU limit of about 22 GB. Q4_K_M at about 20.3 GB plus a 128K 8-bit cache needs the GPU limit raised to about 26 GB. File sizes: IQ3_XXS 14.3 GB, MLX 3-bit 14.6 GB, Q3_K_M 15.6 GB, IQ4_XS 18.2 GB, MLX 4-bit 18.8 GB, MXFP4_MOE 19.2 GB, ggml-org Q4_K_M 19.6 GB, poolside Q4_K_M 20.3 GB, Q8_0 35.6 GB which does not fit.](/assets/images/laguna-memory-fit.svg)

**Yes, but it's the tightest of the mixture-of-experts models in this series.** poolside's own guidance is "a Mac with 36 GB of RAM." On 32 GB:

- **IQ4_XS (18.2 GB) with a 32K context and an 8-bit cache** comes to about 19.7 GB, under the roughly 22 GB macOS lets the GPU use by default. That's the setup I'd start with.
- **Q4_K_M (19.6–20.6 GB depending on who made it) with 128K of context** needs about 24 GB. Raise the GPU limit to about 26 GB (as in the Qwen 4 lab) and close other apps.
- **Prompt reuse with `--swa-full`** costs about 5 GiB at 32K (section 2.2). With Q4_K_M, keep the context near 16K if you turn it on.

| File | Size | Fit on 32 GB |
| --- | --- | --- |
| IQ3_XXS (bartowski) | 14.3 GB | Yes, roomy; more quality loss |
| MLX 3-bit (mlx-community) | 14.6 GB | Yes, roomy |
| Q3_K_M (bartowski) | 15.6 GB | Yes, roomy |
| **IQ4_XS (bartowski)** | **18.2 GB** | **Yes, the sweet spot** |
| MLX 4-bit (mlx-community) | 18.8 GB | Yes, short-to-medium context |
| MXFP4_MOE (noctrex) | 19.2 GB | Yes, short-to-medium context |
| Q4_K_M (ggml-org / poolside / bartowski) | 19.6 / 20.3 / 20.6 GB | Tight; raise the GPU limit |
| Q8_0 | 35.6 GB | No |

Because of the outlier layers (section 2.3), lower-bit files may lose more quality on this model than on others. I'd avoid 3-bit for coding work unless memory forces it.

### 5.2 Setup

**llama.cpp** (1.0 or any build from late October on):

```bash
./llama.cpp/build/bin/llama-server \
  -hf bartowski/Laguna-XS-2.1-GGUF:IQ4_XS \
  --jinja -ngl 99 -c 32768 -fa on -ctk q8_0 -ctv q8_0 \
  --temp 1.0 --top-k 20 --top-p 1.0 \
  --port 8080
```

These are poolside's sampling settings: temperature 1.0, top_k 20, top_p 1. If the output is a repeated `<assistant>` token, your build predates the October fix; update, or add `-ub 31` as a stopgap. If reasoning runs away, try `--reasoning off`. If you want cached prompts reused between agent turns, add `--swa-full` and lower `-c`.

**MLX**: mlx-community publishes 3- to 8-bit conversions, and poolside said at the XS.2 launch that MLX support was native. With a recent mlx-lm:

```bash
mlx_lm.server --model mlx-community/Laguna-XS-2.1-4bit --port 8080
```

I found no report of anyone running the MLX build on an M6, and MLX has its own 16-bit kernels, so test that answers look sane before relying on it.

**Ollama**: `ollama run laguna-xs-2.1` (Q4_K_M by default). Check that your Ollama release is recent enough to include the October llama.cpp fix.

## 6. Speed, context and the cost of thinking

![Bar chart of decode speed on a Mac mini M6 32 GB in tokens per second. There are no measured figures for Laguna XS 2.1 yet. Its bandwidth ceiling is about 100, my estimate is about 50 to 65, and ModelFit estimates 55. For comparison, community measurements of Nemotron 3.5 Lightning and Gemma 4 26B-A4B on the same machine are 60.9 and 49.4, and my estimate for Qwen4-35B-A3B is 25 to 40.](/assets/images/laguna-speed.svg)

| Metric | Value | Source |
| --- | --- | --- |
| Decode, Mac mini M6 32 GB | **not measured**; ~50–65 tok/s | My estimate |
| Decode, Mac mini M6, Q4_K_M | ~55 tok/s | ModelFit estimate |
| Bandwidth ceiling, M6 | ~100 tok/s (~1.7 GB read per token) | My arithmetic |
| Cache, 16-bit | 40 KiB/token + 60 MiB fixed; ~160 KiB/token with `--swa-full` | My arithmetic |
| Context | 256K (trained to 128K) | Model card, tech report |
| DFlash drafter | "doubles" tok/s on GPUs | poolside |
| Hosted API | $0.10 / $0.20 per 1M tokens (in / out) | poolside |

**My estimate is 50–65 tok/s.** The ceiling is about 100. The two models measured on this machine in earlier labs reached 58–71% of their own ceilings, which would put Laguna at roughly 55–70; I've shaded that down a little because its large attention share and mixed head counts are less tuned in llama.cpp than Qwen's or Gemma's designs. If that holds, Laguna would be the fastest or second-fastest model in the series on this Mac. **Treat it as a guess until someone measures it.** If you run it, the [Apple Silicon benchmarking note](/notes/2026-09-18-benchmarking-local-llms-apple-silicon) has a method.

**The cache is what limits it here.** The global layers keep 40 KiB per token, so decoding should also slow more than Gemma's does as the context fills. At 32K tokens, each new token has to read about 1.3 GiB of cache on top of the 1.7 GB of weights.

**Thinking costs time, as with every model in this series.** At 55 tok/s, a 5,000-token reasoning trace takes 90 seconds. poolside's numbers assume thinking is on and preserved across turns, so turning it off probably costs some quality on hard tasks, though one user found it fast and capable without thinking for tool-driven research.

## 7. Caveats

- **Only vendor benchmarks.** Every score comes from poolside, run in its own harness. The S 2.1 post itself lists "harness overfitting" among the family's limitations: the models do best with poolside's tool format.
- **Weak at long-horizon and terminal work**: 37.5 on Terminal-Bench 2.0 and 0.3 on DeepSWE by poolside's own figures.
- **Mac support is young.** The Metal fix is six weeks old, and I found no Mac speed or quality report since.
- **Quantisation sensitivity.** The outlier layers hurt plain 4-bit quality in poolside's tests, and community GGUFs don't protect them. Prefer 4-bit or higher.
- **256K context is extrapolated.** In XS.2's technical report, training stopped at 128K and poolside reached 256K by doubling the RoPE scale without further training; XS 2.1 keeps the same setting. Test long-document recall before relying on it.
- **Stale documentation.** The model card's llama.cpp and Ollama notes are out of date (see the sources note).

## 8. Should you run it?

**If you want a local coding agent on a 32 GB Mac mini and can tinker, Laguna is worth a try.** It reads the fewest bytes per token of anything in this series, so it should be fast. On poolside's SWE-bench numbers it's close to Qwen 3.6, and the one blind hands-on test put it with the dense models rather than the other MoEs. Start with IQ4_XS, 32K of context and a current llama.cpp.

**If you want something that just works, pick Gemma 4 26B-A4B or Qwen.** Gemma has measured speeds, a cheaper cache and vision; Qwen leads on agentic and terminal work. Laguna's support on Macs is new, its benchmarks are all its maker's, and its cache makes long contexts expensive on 32 GB.

**Against XS.2**, it's a modest refresh: worth having for non-Python repositories, not worth a migration on its own.

### The series so far, on one machine

| Lab | Model | Memory on M6 | Decode on M6 | Strength |
| --- | --- | --- | --- | --- |
| 1 | Qwen4-35B-A3B | ~23 GB with table on SSD | ~25–40 tok/s (my estimate) | Agentic coding, 1M context |
| 2 | Nemotron 3.5 Lightning | 18.7 GB peak | 45–61 tok/s (community) | Speed, cheap long context |
| 3 | Gemma 4 26B-A4B | 14.3 GB peak | 48–52 tok/s (community) | Balance, vision, licence |
| 3 | Gemma 4 31B | ~20 GB at 32K | ~8 tok/s (community) | Quality, too slow here |
| 4 | **Laguna XS 2.1** | **~20 GB at 32K (IQ4_XS)** | **~50–65 tok/s (my estimate)** | **Repo-level coding, few bytes per token** |

## References

- [poolside, Laguna M.1/XS.2 Technical Report (PDF)](https://poolside.ai/assets/laguna/laguna-m1-xs2-technical-report.pdf) ([arXiv 2605.27605](https://arxiv.org/abs/2605.27605))
- [poolside, Introducing Laguna XS.2 and Laguna M.1](https://poolside.ai/blog/introducing-laguna-xs2-m1)
- [poolside, Introducing Laguna XS 2.1](https://poolside.ai/blog/introducing-laguna-xs-2-1)
- [poolside, Introducing Laguna S 2.1](https://poolside.ai/blog/introducing-laguna-s-2-1)
- [Laguna XS 2.1 model card](https://huggingface.co/poolside/Laguna-XS-2.1) and [official GGUF](https://huggingface.co/poolside/Laguna-XS-2.1-GGUF)
- [bartowski GGUF quants](https://huggingface.co/bartowski/Laguna-XS-2.1-GGUF), [ggml-org GGUF](https://huggingface.co/ggml-org/Laguna-XS-2.1-GGUF), [mlx-community 4-bit](https://huggingface.co/mlx-community/Laguna-XS-2.1-4bit)
- llama.cpp: [#25165 Laguna support](https://github.com/ggml-org/llama.cpp/pull/25165), [#25389 first Metal fix attempt](https://github.com/ggml-org/llama.cpp/pull/25389), [#30896 Metal bug report](https://github.com/ggml-org/llama.cpp/issues/30896), [#31147 the fix](https://github.com/ggml-org/llama.cpp/pull/31147)
- Hacker News: [Laguna XS.2 and M.1](https://news.ycombinator.com/item?id=47936511), [Laguna S 2.1](https://news.ycombinator.com/item?id=48995261), [Nemotron 3.5 Lightning thread with the whiteboard test](https://news.ycombinator.com/item?id=49263340)
- [ModelFit, best LLM for a Mac mini M6 32 GB](https://modelfit.io/blog/best-llm-mac-mini-m6-32gb/)
- Related notes: [Qwen 4 lab](/notes/2026-12-04-qwen4-35b-a3b-features-benchmarks-local-setup), [Nemotron 3.5 Lightning lab](/notes/2026-12-05-nemotron-35-lightning-features-benchmarks-mac-mini-m6), [Gemma 4 lab](/notes/2026-12-05-gemma-4-26b-a4b-31b-features-benchmarks-mac-mini-m6), [Dense vs MoE Models](/notes/2026-09-17-dense-vs-moe-local-llms-macos), [Benchmarking Local LLMs on Apple Silicon](/notes/2026-09-18-benchmarking-local-llms-apple-silicon)
