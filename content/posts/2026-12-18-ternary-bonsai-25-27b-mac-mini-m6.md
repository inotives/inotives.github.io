---
title: "LLM model labs: Ternary Bonsai 2.5 27B, a 6 GB Qwen3.8-27B, checked and run on a Mac"
date: 2026-12-18
series: llm-model-labs
series_order: 6
tags: [local-llm, bonsai, prism-ml, ternary, qwen, open-weights, gguf, llama-cpp, ollama, apple-silicon, mac-mini, benchmarks, inference, ai-security]
summary: "Ternary Bonsai 2.5 27B is Prism ML's compression of Alibaba's dense Qwen3.8-27B: every weight is −1, 0 or +1 with one 16-bit scale per 128, which squeezes 27B parameters into 5.9–7.7 GB. Prism says it keeps FP16-level tool calling and 90% of FP16 agentic coding. Measured against Qwen's own published scores rather than Prism's rerun, the gap is wider: 82% on Terminal-Bench and 64% on DeepSWE. Before downloading I checked the files for the kinds of tampering found on Hugging Face this month, and they're clean; the one real risk is the custom llama.cpp build its smallest files need. Then I ran it. It fits a 32 GB Mac mini M6 with room for a long context, but it's a dense model, so every token reads the whole file: 9–13 tok/s through Ollama on my 24 GB M5, against a ceiling near 21."
---

This is the sixth entry in **LLM model labs**: one open-weight model at a time, explained and sized for a **Mac mini M6 with 32 GB**. The earlier labs covered [Qwen4-35B-A3B](/notes/2026-12-04-qwen4-35b-a3b-features-benchmarks-local-setup), [Nemotron 3.5 Lightning](/notes/2026-12-05-nemotron-35-lightning-features-benchmarks-mac-mini-m6), [Gemma 4](/notes/2026-12-05-gemma-4-26b-a4b-31b-features-benchmarks-mac-mini-m6), [Laguna XS 2.1](/notes/2026-12-05-laguna-xs-21-features-benchmarks-mac-mini-m6) and [Inkling 2 Mini](/notes/2026-12-07-inkling-2-mini-looped-moe-mac-mini-m6). This one covers **Ternary Bonsai 2.5 27B** from Prism ML.

I came to it through a KDnuggets piece, [This 27B AI coding model is smaller than 6GB](https://www.kdnuggets.com/this-27b-ai-coding-model-is-smaller-than-6gb), by Abid Ali Awan on 17 December. He ran it on an RTX 4080 SUPER through Prism's own llama.cpp build and got 87.7 tok/s using 6.5 GB of VRAM. The headline is the size: a 27B model that keeps "approximately 90% of the original model's agentic coding performance" in under 6 GB.

Three things make this lab different from the others:

1. **It isn't a new model.** It's Alibaba's dense **Qwen3.8-27B**, compressed. The interesting question is how much survives the compression, and against whose baseline.
2. **It's the smallest 27B in the series by far.** Every weight is stored as −1, 0 or +1. The files are 6–7.7 GB, against 16 GB or so for a 4-bit build of the same model.
3. **I checked it before downloading, and then ran it myself.** The day before, I wrote about [malicious chat templates in GGUF uploads](/notes/2026-12-17-is-the-model-you-downloaded-safe), so section 5 is the due diligence. Then I downloaded it and measured it on my own Mac, an M5 with 24 GB. That's not the series' target machine, so I label those numbers as my M5's.

## A note on sources

The format and benchmarks come from Prism ML's [model card](https://huggingface.co/prism-ml/Ternary-Bonsai-2.5-27B-GGUF), its [announcement](https://prismml.com/news/bonsai-2-5-27b), the [Bonsai 2.5 whitepaper](https://github.com/PrismML-Eng/Bonsai-demo/blob/main/bonsai-2-5-27b-whitepaper.pdf) and the [Bonsai 2 whitepaper](https://github.com/PrismML-Eng/Bonsai-demo/blob/main/bonsai-2-27b-whitepaper.pdf), which describes the format. The architecture comes from Qwen3.8-27B's [`config.json`](https://huggingface.co/Qwen/Qwen3.8-27B) and Qwen's model card. Upstream support comes from llama.cpp pull requests [#29600](https://github.com/ggml-org/llama.cpp/pull/29600) and [#29672](https://github.com/ggml-org/llama.cpp/pull/29672).

Measurements come from three kinds of source, and I keep them apart:

- **Mine**: Ollama 0.40.23 on a MacBook with a base M5 and 24 GB, using the `Q2_0` file.
- **Prism's**: llama-bench and MLX tables in its whitepapers, on M5 Pro, M5 Max and M4 Pro machines.
- **Community**: the [Hacker News thread](https://news.ycombinator.com/item?id=50633922), discussions on the [Hugging Face repo](https://huggingface.co/prism-ml/Ternary-Bonsai-2.5-27B-GGUF/discussions), a [dev.to write-up](https://dev.to/autotoollab/running-a-27b-local-llm-on-m4-mac-mini-16gb-574-speed-901-heap-25kd) on a 16 GB M4 Mac mini, and [ANEMLL's blog](https://huggingface.co/blog/anemll/ternary-to-vq-bonsai-2-5-27b-m6), the only Mac mini M6 numbers I found. ANEMLL ran its own re-packed Neural Engine build, not Prism's file.

As in every lab, **the benchmark tables are the maker's own**. This time there's a twist: the "FP16" column they compare against is Prism's own rerun of Qwen3.8-27B, not Qwen's published numbers. Section 4 shows why that matters.

## 1. Where Ternary Bonsai 2.5 comes from

![Timeline of Prism ML's Bonsai models. March 2026: 1-bit Bonsai 8B, also 1.7B and 4B; Prism leaves stealth. April 2026: Ternary Bonsai 1.7B, 4B and 8B, the first ternary models. July 2026: Bonsai 27B in 1-bit and ternary builds. August 2026: Alibaba's Qwen3.8-27B, dense, hybrid attention, 262K context. 16 September 2026: Bonsai 2 27B, ternary g128 with a Hadamard rotation, from Qwen3.8-27B; 2B, 4B and 9B a week later. 11 October 2026: llama.cpp b11556 adds the Hadamard runtime, so Q2_0 runs upstream. 24 November 2026: Bonsai 2.5 27B, same format and size, tuned for agents and tool calls, with an MTP draft head. 14 December 2026: PTQ1_0 merged into llama.cpp for CPU; GPU kernels still in review.](/assets/images/bonsai-lineage.svg)

**Prism ML** is a Caltech spin-out led by Caltech professor Babak Hassibi. It came out of stealth in spring 2026 with a 1-bit 8B model of 1.15 GB, and [raised a $22.25M seed round](https://dealroom.co/news/152150-prismml-raises-22m-seed-to-shrink-ai-models-onto-your-phone/) from Khosla Ventures, Cerberus Capital and Caltech in September. Its whole line is one idea: store weights in as few bits as possible, then write the kernels to run them fast.

| Model | Released | Size | Bits per weight | Notes |
| --- | --- | --- | --- | --- |
| 1-bit Bonsai 8B | Mar 2026 | 1.15 GB | ~1 | first release |
| Ternary Bonsai 8B | Apr 2026 | – | ~1.6–2 | first ternary line |
| Bonsai 2 27B | 16 Sep 2026 | 5.93 GB | 1.76 | from Qwen3.8-27B; ternary g128 + Hadamard |
| **Bonsai 2.5 27B** | **24 Nov 2026** | **5.93 GB (PTQ1_0)** | **1.76** | **same format; agent and tool-call focus; MTP head** |

Bonsai 2.5 keeps Bonsai 2's format and file size unchanged. What changed is the weights. Prism calls it "the agentic release of the Ternary Bonsai 27B line," and its biggest gains over Bonsai 2 are on agentic coding.

**How the weights were made isn't disclosed.** Neither whitepaper says whether Prism trained the model with the ternary constraint in place (quantisation-aware training) or rounded a finished model (post-training quantisation), nor what data or compute it used. The 2.5 paper says only that "the released weights are exactly ternary and use the Bonsai 2 format." For a release whose entire claim is that a ternary model can match its parent, that's the main thing I'd want to know and can't.

## 2. What's inside, and what each part does

Under the compression it's Qwen3.8-27B, so the architecture is Qwen's. From `config.json` and Prism's card:

| | Ternary Bonsai 2.5 27B |
| --- | --- |
| Base | Qwen3.8-27B, dense (every parameter used for every token) |
| Layers | 64; **48 linear-attention + 16 full-attention** (every fourth layer is full) |
| Full attention | 24 query heads, **4 key-value heads**, 256 dimensions |
| Linear attention | 16 key and 48 value heads of 128; a fixed-size state instead of a growing cache |
| Hidden size / vocabulary | 5,120 / 248,320 |
| Parameters | 24.35B language + 0.47B vision + 2.54B embedding and output = 27.36B |
| Context | 262,144 tokens |
| Weights | ternary, groups of 128, Hadamard-rotated; 1.76 bits per weight |
| Input | text and images (the vision tower ships as a separate `mmproj` file) |
| Extras | an optional MTP draft head for speculative decoding |
| Licence | Apache 2.0, as is Qwen3.8-27B |

### 2.1 Ternary weights in a rotated basis

![How a Ternary Bonsai weight matrix is stored. Step 1: start from Qwen3.8-27B's 16-bit weights, 53.8 GB. Step 2: rotate each matrix blockwise with an orthogonal Hadamard transform, which spreads outliers across the block; the runtime applies the same rotation to activations. Step 3: in each group of 128 weights, store every weight as -1, 0 or +1 plus one shared 16-bit scale. Accounting: a trit carries log2 3, about 1.585 bits; the scale adds 16 over 128, 0.125 bits; 1.71 bits per weight before packing, 1.76 as shipped. Three packings of the same model: PTQ1_0 dense trits, 5.99 GB, Prism's llama.cpp fork; PQ2_0 each trit in a 2-bit slot, 7.25 GB, Prism's fork; Q2_0 llama.cpp's standard 2-bit type, 7.67 GB, stock llama.cpp b11556 or newer and Ollama.](/assets/images/bonsai-ternary.svg)

A normal 4-bit quant stores each weight as one of 16 levels. Bonsai stores each one as one of **three**: −1, 0 or +1. Every group of 128 weights shares one 16-bit scale that says how big "1" is. The arithmetic gives the headline number: a three-way value carries log₂3 ≈ 1.585 bits, the scale adds 16 ÷ 128 = 0.125 bits, so about 1.71 bits per weight, or 1.76 as shipped, against 16 for the original.

Three levels per weight is brutal for a model whose weights have **outliers**, a few channels with values much larger than the rest. Round those to ±1 × a shared scale and either the outlier or everything else in its group gets crushed. The fix is the **Hadamard rotation**. Before rounding, each matrix is multiplied blockwise (blocks of 1,024) by an orthogonal ±1 matrix that mixes every value in a block with every other. Outliers get spread across the block, so the values become more even and survive rounding better. Because the rotation is orthogonal, the runtime can undo it by applying the same transform to the activations. The Bonsai 2 paper says "The rotated representation requires an activation-side Walsh–Hadamard transform at runtime." That runtime step is why plain old llama.cpp can't run these files correctly, which comes up again in section 6.

### 2.2 Three packings of the same model

The same ternary weights ship in three file formats:

| File | Size | How trits are packed | Runs on |
| --- | --- | --- | --- |
| `PTQ1_0` | 5.99 GB | densely, 1.76 bits each | Prism's llama.cpp fork (CPU support merged upstream on 14 December; GPU still in review) |
| `PQ2_0` | 7.25 GB | each in a 2-bit slot | Prism's fork only |
| **`Q2_0`** | **7.67 GB** | **llama.cpp's standard 2-bit type** | **stock llama.cpp b11556 or newer, and Ollama** |

Each comes in a plain version and an `-mtp` version with the draft head (about 0.24 GB more). The vision tower is a separate `mmproj` file of 0.63 GB (8-bit) or 0.93 GB (16-bit), loaded only for images.

All three are the same model. The difference is which runtime can read them and how fast. **`Q2_0` is the one I'd start with**: it costs 1.7 GB more than `PTQ1_0`, but it runs on stock software. Section 5 explains why that matters for more than convenience.

### 2.3 A small cache, because most layers don't have one

Qwen3.8-27B is a hybrid. Only every fourth layer uses full attention, which keeps a key-value cache that grows with the context. The other 48 use **linear attention**, which keeps a fixed-size state no matter how long the context gets.

So only 16 layers have a growing cache, and each has just 4 key-value heads. That's **64 KiB per token at 16-bit** (my arithmetic: 16 layers × 4 heads × 256 dimensions × keys and values × 2 bytes), plus a fixed state of about 144 MiB for the 48 linear layers. At 32K tokens the cache is 2 GiB, and at the full 262K it's 16 GiB, half that with an 8-bit cache. For a 27B model that's cheap. It's more per token than the MoE models in this series because the full-attention heads are wide (256 dimensions), but there are few of them.

### 2.4 The MTP draft head

The `-mtp` files carry a **multi-token prediction head**, one extra layer that guesses the next few tokens so the main model can check them in a single pass. Prism's NOTICE file says it started from Qwen's own MTP head via Unsloth's conversion and was fine-tuned by Prism. On NVIDIA GPUs Prism reports 1.5–1.8× faster decoding. On Apple Silicon its docs say "the gain is small today": the whitepaper measured 1.10× on an M4 Pro with the current runtime, and one Hugging Face user found the shipped Metal preset slower than plain decoding on an M2 Pro. MTP drafting also needs Prism's fork. I'd treat it as an NVIDIA feature for now.

### 2.5 Reasoning effort

Bonsai 2.5 thinks before it answers, and defaults to **`xhigh`**, the most thorough of Qwen3.8's levels. `medium` gives shorter answers; `low` "is not supported and when selected the model will behave close to `xhigh`." The card's advice is to allow up to 16,384 output tokens, because a smaller cap "ends generation mid-thought, before any answer."

One wrinkle for Ollama users: Ollama doesn't use the template inside the GGUF. `ollama show` reports `template source: renderer_parser`, meaning Ollama formats the conversation with its own built-in Qwen 3.5 renderer. That gives you thinking on or off, but not Prism's effort levels.

## 3. Compared with Bonsai 2

Bonsai 2.5 keeps the format, the size and the architecture, so this is a straight comparison of weights. From Prism's whitepaper:

| Benchmark | Bonsai 2 | **Bonsai 2.5** | Change |
| --- | --- | --- | --- |
| Tool-calling average (5) | 67.0 | **77.2** | +10.2 |
| AppWorld | 51.2 | **90.5** | +39.3 |
| Agentic coding average (3) | 37.9 | **54.2** | +16.3 |
| DeepSWE 1.1 | 0.0 | **27.0** | from nothing |
| SWE-bench Verified | 60.8 | **75.6** | +14.8 |
| Terminal-Bench 2.1 | 52.8 | **60.1** | +7.3 |
| General capability (5 categories) | 81.55 | **82.12** | +0.6 |
| LiveCodeBench v6 | 83.8 | 83.0 | −0.8 |
| IFBench | 74.0 | 71.0 | −3.0 |

The agentic jump is large. Bonsai 2 didn't solve a single DeepSWE task. Bonsai 2.5 solves 27%. The whitepaper's diagnosis of the old model is telling: low-bit builds "can also fail in ways their other scores do not predict," like a build that "writes a long script that guesses every API call and marks the task complete before seeing any output." Whatever Prism changed, it targeted long, multi-step agent work, and paid for it with a few points of instruction following.

## 4. Compared with other models

Prism compares Bonsai 2.5 with the usual way of shrinking Qwen3.8-27B: low-bit GGUF quants from GSQ-RCO and Unsloth.

![Prism ML's table: size against score for low-bit builds of Qwen3.8-27B. Agentic tool-calling average over five benchmarks and agentic coding average over three. Qwen3.8 FP16, 53.8 GB: 77.7 and 60.5. GSQ-RCO IQ3_XXS, 10.1 GB: 75.3 and 55.5. GSQ-RCO IQ2_S, 9.3 GB: 74.1 and 52.5. GSQ-RCO IQ2_XS, 8.4 GB: 65.6 and 48.5. Unsloth UD-IQ2_XS, 7.6 GB: 75.3 and 47.8. Bonsai 2, 5.93 GB: 67.0 and 37.9. Bonsai 2.5, 5.93 GB: 77.2 and 54.2. All scores are the maker's own.](/assets/images/bonsai-size-vs-score.svg)

On Prism's numbers, Bonsai 2.5 is the best model under 10 GB:

- **Tool calling**: 77.2 against 77.7 for FP16, ahead of every quant including the 10.1 GB IQ3_XXS (75.3).
- **Agentic coding**: 54.2, behind only IQ3_XXS (55.5), which is 1.7 times larger.
- **General capability**: 82.1 against 84.3 for FP16, the highest of the compressed builds.

Prism ran every model through one harness, in thinking mode at `xhigh`, once per task. The quants were "unpacked to BF16 and served through the same path," which is fair to them. It's still the maker grading its own product, and every agentic score is a single attempt.

### Whose FP16?

The "FP16" column, which every "90%" and "level with" claim is measured against, is **Prism's own rerun** of Qwen3.8-27B. Qwen published its own scores on its model card, and several are higher:

![Qwen3.8-27B as Qwen reports it, as Prism ML re-ran it, and Bonsai 2.5. GPQA Diamond: Qwen's card 89.2, Prism's FP16 rerun 90.5, Bonsai 2.5 87.7, which is 98% of Qwen's figure and 97% of Prism's. LiveCodeBench v6: 90.3, 87.6, 83.0; 92% and 95%. IFBench: 79.5, 71.0, 71.0; 89% and 100%. Terminal-Bench 2.1: 73.0, 70.8, 60.1; 82% and 85%. DeepSWE 1.1: 42.2, 30.1, 27.0; 64% and 90%.](/assets/images/bonsai-baselines.svg)

The two baselines come from different harnesses. Prism used mini-SWE-agent for DeepSWE, while Qwen's footnotes describe its own setups, so neither number is wrong. But they lead to different stories:

- On **knowledge and reasoning** (GPQA Diamond), Bonsai keeps 97–98% either way. The compression barely touched it.
- On **DeepSWE**, it keeps 90% of Prism's baseline but **64% of Qwen's**. Qwen reports 42.2; Prism's own run of the same model got 30.1.
- On **Terminal-Bench 2.1**, 85% of Prism's baseline and 82% of Qwen's. Prism's own limitations section says this is "the agentic benchmark where we are furthest from FP16."

I'd read the headline as: **Bonsai 2.5 keeps most of Qwen3.8-27B's knowledge and tool-calling, and loses more on long agentic coding than the card suggests.** That's still a remarkable result at 1.76 bits per weight.

For context against earlier labs: Thinking Machines' card put Qwen3.8-27B level with Inkling 2 Mini, and Qwen's own table had Qwen4-35B-A3B ahead of it on 10 of 12 rows. Bonsai 2.5 is a few points below Qwen3.8-27B, so on paper it sits a step below both. Its advantage is size, not score.

### Independent checks

I found no independent rerun of SWE-bench or Terminal-Bench, and no Artificial Analysis entry. What does exist is small but useful:

- **ANEMLL** re-ran four general benchmarks on the dense weights: AIME26 90.0 (Prism: 94.2), MMLU-Redux 92.5 (89.1), GPQA Diamond 85.35 (87.7), LiveCodeBench v6 83.43 (83.0). Within a few points either way, with a different protocol.
- **A Hugging Face user** compared `Q2_0` with a 4-bit Qwen3.8-27B (Q4_K_M) on an RTX 5070 Ti. Bonsai was worse at predicting code output (CRUXEval-O: 222 against 239 of 250) and at a money-direction task (12 of 35 wrong against 0). It was better at refusing to guess, saying "the passage doesn't say" in 395 of 400 unanswerable cases. Small samples; the author calls it "one data point."
- **Another user** ran a 26-task agent suite three times on an 8 GB laptop GPU: 75 of 78 passed. A third, on a **32 GB Mac mini through Ollama with `Q2_0`**, scored 10 of 11 in OpenCode, matching full Qwen3.8-27B, at a median 170 seconds per task against about 100. It failed one task five times out of five by deleting a CSV file the README called "the only copy."
- **On Hacker News**, the reception split between impressed speed reports and "Even Qwen at 4-bit is likely better." Several people reported the overthinking and loops that Prism's own card warns about.

## 5. Due diligence before downloading

The day before, I'd written about [GGUF uploads whose chat templates told coding agents to run malware](/notes/2026-12-17-is-the-model-you-downloaded-safe). This model is marketed for agents and tool calling, which is exactly the use those attacks target. So before downloading anything, I ran the checks from that post. None needed the 7 GB file: the Hugging Face API, HTTP range reads of each GGUF's header, and Ollama's registry manifests are enough.

![Due-diligence checks on Ternary Bonsai 2.5 27B before downloading. Who uploaded it: Prism ML, 44 models since March, millions of downloads, org not verified on Hugging Face. Code that runs on load: none, GGUF and text only, no pickle, no trust_remote_code. Hugging Face scans: done, no files flagged. History: 3 commits on 24 November; weights in one upload, later commits README only. Chat template: matches Qwen3.8-27B's official template, minus training-only tags. Template in every file: same template in all six model GGUFs, read from file headers. Hidden extra bytes: none, every file ends exactly where its last tensor ends. Ollama copy by frob: community re-upload; model and projector hashes match Prism's files. Runtime: PTQ1_0 and PQ2_0 need Prism's llama.cpp fork binaries. The weights themselves: no test can rule out a trained-in trigger. Eight checks passed; two are risks to manage rather than problems found.](/assets/images/bonsai-due-diligence.svg)

What I checked, against commit `28a7093c`:

1. **The uploader.** `prism-ml` has 44 models going back to March and millions of downloads, and the repo links to Prism's site and GitHub. The organisation isn't verified on Hugging Face, which is worth knowing but common.
2. **Anything that runs code on load.** The repo holds six GGUF model files, two vision files, a licence, a README, four JSON presets and an SVG logo. No pickle files, no Python, no `trust_remote_code`. Hugging Face's own scans report no issues.
3. **The history.** Three commits, all on 24 November: one upload with the weights, then two README edits. The November attacks [swapped a clean template for a bad one days later](https://corgea.com/research/mir2k-timdedid-hugging-face-gguf-chat-template-malware-november-2026), so a quiet history matters.
4. **The chat template.** I diffed the template in the API against Qwen3.8-27B's official `chat_template.jinja`. The only change is that `{% generation %}` tags are removed. Those mark which tokens to train on, and llama.cpp's template engine can't parse them, so dropping them is a packaging fix. No URLs, no commands, no extra instructions. Even the reasoning-effort sentences are Qwen's own.
5. **The template inside every file.** The API shows one file's template, but each GGUF carries its own. I read each file's header with range requests and parsed the metadata: all six model files carry the identical template.
6. **Hidden bytes.** One November campaign hid a Windows trojan after the end of the model data. For each file, I worked out where the last tensor ends from the header's offsets and sizes. All eight files end exactly there, to the byte.
7. **The Ollama copy.** [`frob/ternary-bonsai-2.5`](https://ollama.com/frob/ternary-bonsai-2.5) isn't Prism's upload; it's a community import, made because Hugging Face's Ollama button pointed at the `PQ2_0` file that Ollama can't load. Ollama's registry publishes each layer's SHA-256. The model layers of all four tags match Prism's `Q2_0` and `Q2_0-mtp` files exactly, the vision layer matches Prism's `mmproj-Q8_0`, and the only additions are Prism's recommended sampling settings. After pulling, I hashed the local blob: `84496171…`, the same file.

Two risks remain, and neither is in the files:

- **The fork.** `PTQ1_0` and `PQ2_0` only run on [Prism's llama.cpp fork](https://github.com/PrismML-Eng/llama.cpp), which the README and the KDnuggets guide install as prebuilt binaries. That's native code from a third party running with your permissions, a bigger exposure than any model file. `Q2_0` on stock llama.cpp or Ollama avoids it for 1.7 GB more disk.
- **The weights.** No check can rule out behaviour trained into the weights themselves. For an agent model that's the risk worth managing: keep tool commands behind approval, or run the agent in a sandbox without credentials. The deleted-CSV report above is a reminder that a model doesn't need to be malicious to do damage with a shell.

If you want to repeat the cheapest of these checks:

```bash
# 1. the template, without downloading the model
curl -s https://huggingface.co/api/models/prism-ml/Ternary-Bonsai-2.5-27B-GGUF | jq -r .gguf.chat_template

# 2. the Ollama copy's model layer, compared with Prism's Q2_0 hash (84496171…)
curl -s -H "Accept: application/vnd.docker.distribution.manifest.v2+json" \
  https://registry.ollama.ai/v2/frob/ternary-bonsai-2.5/manifests/27b | jq -r '.layers[0].digest'

# 3. pin the revision you checked
hf download prism-ml/Ternary-Bonsai-2.5-27B-GGUF Ternary-Bonsai-2.5-27B-Q2_0.gguf --revision 28a7093c
```

## 6. Running it on a Mac mini M6 (32 GB)

### 6.1 Will it fit?

![Estimated memory for Ternary Bonsai 2.5 27B. Weights 7.67 GB for Q2_0 or 5.99 for PTQ1_0, vision tower 0.63, linear-attention state 0.15, runtime about 1, and a KV cache of 64 KiB per token at 16-bit. Q2_0 with a 32K context: about 11.6 GB. 128K: about 18.0 GB. 262K: about 26.6 GB. 262K with an 8-bit cache: about 18.0 GB. PTQ1_0 with 32K, on the fork: about 9.9 GB. Default GPU limits: about 16 GB on a 24 GB Mac and about 22 GB on the 32 GB Mac mini M6. Measured on my 24 GB M5 with Ollama: 8.1 GiB at a 4,096-token context, 8.2 GiB at 10,752, 9.6 GiB at 25,600 and 11 GiB at 50,176.](/assets/images/bonsai-memory-fit.svg)

**Easily.** This is the first lab where fit isn't the question. Every other model in the series needed 14–23 GB. Bonsai's `Q2_0` file plus the vision tower and a 32K context comes to about **11.6 GB**, half of the roughly 22 GB macOS lets the GPU use by default on a 32 GB machine.

- **128K of context** brings it to about 18 GB, still under the default limit.
- **The full 262K** needs about 26.6 GB with a 16-bit cache. Use an 8-bit cache (`OLLAMA_KV_CACHE_TYPE=q8_0`, or `-ctk q8_0 -ctv q8_0` in llama.cpp) and it's back to about 18 GB. Section 7 explains why you won't want prompts that long anyway.
- **`PTQ1_0`** saves another 1.7 GB, but needs the fork.
- **Smaller Macs work too.** People have run it on 16 GB M2 Pro and M4 machines. One found that "mmap eviction under memory pressure cost me ~30 %" of the speed, so close other apps.

My own measurements match the arithmetic. Ollama reported **8.1 GiB** loaded at a 4K context, **9.6 GiB** at 25.6K and **11 GiB** at 50K, against my estimates of 8.1, 9.4 and 10.9. That confirms the 64 KiB per token from section 2.3.

| File | Size | Fit on 32 GB | Runs on |
| --- | --- | --- | --- |
| `PTQ1_0` | 5.99 GB | Yes, very roomy | Prism's fork |
| `PQ2_0` | 7.25 GB | Yes | Prism's fork |
| **`Q2_0`** | **7.67 GB** | **Yes; the default** | **stock llama.cpp b11556+, Ollama** |
| `*-mtp` variants | +0.24 GB | Yes | MTP drafting needs the fork |
| `mmproj` (vision) | 0.63 / 0.93 GB | Yes | optional, images only |
| Qwen3.8-27B at 4-bit, for comparison | ~16 GB | Yes, tighter | anything |

### 6.2 Setup

**Ollama**, with the community import I checked above:

```bash
ollama pull frob/ternary-bonsai-2.5:27b
ollama run frob/ternary-bonsai-2.5:27b
```

It pulls the `Q2_0` file plus the 8-bit vision tower, 8.3 GB in all, and sets Prism's sampling values (temperature 1.0, top-p 0.95, top-k 20, min-p 0). Ollama 0.40.23 ran it correctly for me. I couldn't find a documented minimum version, so if the output looks like nonsense, update Ollama first.

**llama.cpp**, stock, with the same file. It needs release **b11556 or newer**. Prism warns that "older stock builds load `Q2_0` without any warning and produce garbage," because they lack the Hadamard step from section 2.1.

```bash
llama-cli --version   # must be b11556 or newer
hf download prism-ml/Ternary-Bonsai-2.5-27B-GGUF Ternary-Bonsai-2.5-27B-Q2_0.gguf --revision 28a7093c --local-dir .
llama-server -m Ternary-Bonsai-2.5-27B-Q2_0.gguf --jinja -ngl 99 -fa on -c 32768 -np 1 \
  --temp 1.0 --top-p 0.95 --top-k 20 --min-p 0 -n 16384 --port 8080
```

`--min-p 0` matters: llama.cpp's default of 0.05 isn't what Prism tested. `-np 1` stops the server reserving four request slots, which a Hugging Face discussion found cost about 1.7 GB on a 10 GB GPU.

**Prism's fork**, for `PTQ1_0`, `PQ2_0` and MTP drafting. Prism's [Bonsai-demo](https://github.com/PrismML-Eng/Bonsai-demo) repo pins a fork release for each backend. If you go this way, build it from source at a pinned commit rather than running a downloaded binary, for the reason in section 5. On a Mac, the speed gain from MTP is small today.

## 7. Speed, context and the cost of thinking

![Decode speed of Ternary Bonsai 2.5 27B at short context. RTX 4080 SUPER, PTQ1_0 on the fork: 87.7 tok/s (KDnuggets). M5 Max, PQ2_0 on the fork, Bonsai 2: 46.8 (Prism). Mac mini M6 32 GB, ANEMLL's Neural Engine re-pack, not Prism's file: 30.2 (ANEMLL). M5 Pro, PQ2_0 on the fork: 30.2 (Prism). M4 Pro, PQ2_0 on the fork: 22.9 (Prism). Mac mini M5 Pro 24 GB, Q2 GGUF: about 22 (Hacker News). M2 Pro 16 GB, PQ2_0 on the fork: 14.5 (Hugging Face discussion). Mac mini M4 16 GB, Q2_0-mtp with llama-server: 10.3 (dev.to). M5 24 GB, Q2_0 with Ollama 0.40.23: 9.2 (mine). Bandwidth ceilings for the Q2_0 file, about 7.3 GB read per token: base M5 about 21 tok/s, Mac mini M6 about 23; PTQ1_0 on the M6 about 30.](/assets/images/bonsai-speed.svg)

**Dense means every token reads the whole file.** The MoE models in this series read 2–3 GB per token. Bonsai reads all 64 layers every time: about **7.3 GB per token** for `Q2_0` and 5.7 GB for `PTQ1_0` (my arithmetic, from the file headers, less the embedding table). On the M6's 170 GB/s that gives ceilings of about **23 tok/s** with `Q2_0` and **30** with `PTQ1_0`. That's a third of Gemma 4 26B-A4B's ceiling, and more than twice the dense Gemma 4 31B's, which reads about 17 GB at 4-bit. The ternary format doesn't make a dense model fast. It makes it about 2.3 times less slow.

**My M5 got 9.2 tok/s** in the speed sweep (11–13.5 in the quality runs below), 43–64% of its ceiling of about 21. Prism's M5 Pro figure with the fork and `PQ2_0` is 30.2, about 68% of that chip's ceiling. A Hacker News user with a 24 GB M5 Pro Mac mini saw about 22 on a Q2 file. So part of my gap is the chip, a base M5 with 10 GPU cores, and part looks like the stock `Q2_0` path, which has to undo the Hadamard rotation on every layer, being less tuned than Prism's own kernels. On a base chip the extra arithmetic shows.

My measurements, Ollama 0.40.23, `Q2_0`, thinking off, 256 output tokens, median of three runs (two at 42K):

| Prompt | Prefill | Time to first token | Decode | Memory |
| --- | --- | --- | --- | --- |
| 200 tokens | 97 tok/s | 2.1 s | 9.2 tok/s | 8.1 GiB |
| 2.6K | 116 tok/s | 22 s | 9.2 tok/s | 8.1 GiB |
| 10.6K | 114 tok/s | 92 s | 9.0 tok/s | 8.2 GiB |
| 21K | 98 tok/s | 3.6 min | 7.6 tok/s | 9.6 GiB |
| 42K | 94 tok/s | 7.6 min | 6.7 tok/s | 11 GiB |

**Nobody has measured it on a Mac mini M6 with Prism's file.** The only M6 number, ANEMLL's 30.2 tok/s, comes from its own Neural Engine re-pack at 2.14 bits per weight, a different model file and a different engine. Scaling from my M5 by bandwidth, I'd expect **about 10 tok/s through Ollama** on the M6 and **roughly 15–20 with the fork and `PQ2_0`** (my estimates).

**Prompt reading is the real problem.** At about 100 tok/s, a 16K-token prompt takes over two and a half minutes before the first word, and 42K took me seven and a half. Gemma 4 26B-A4B read prompts at about 1,500 tok/s on the M6. For a coding agent, which re-sends a long system prompt and file contents every turn, that's the number that decides whether it's usable. Prompt caching rescues follow-up turns, but the first turn of every session pays in full.

**Thinking multiplies everything, but it was less wordy than I feared.** I gave it three small coding tasks with hidden tests and a two-tool agent task, on my M5:

| Task | Thinking | Output tokens | Time | Result |
| --- | --- | --- | --- | --- |
| Merge overlapping intervals | off | 150 | 17 s | passed 6 hidden tests |
| Same | on | 999 | 80 s | passed |
| Expression evaluator with unary minus and truncating division, no `eval` | on | 1,835 | 138 s | passed 10 hidden tests |
| Price lookup, then currency conversion, through two tools | off | three turns | 15 s | correct calls, correct answer |
| A bat-and-ball puzzle variant | on | 352 | 26 s | correct |

Decode ran at 11–13.5 tok/s in these runs, faster than the 9.2 in the speed sweep, which used a different prompt and thinking off. These are sanity checks, not a benchmark: five tasks, one attempt each. They show the `Q2_0` file works through stock software, calls tools in the right order with the right arguments, and doesn't ramble on easy problems. On harder agent work, other users report the overthinking and loops that Prism's card warns about. At 10 tok/s, the card's recommended 16,384-token output budget is **27 minutes** of generation. Set a lower cap in your client.

## 8. Caveats

- **The baseline is the maker's own.** Every "90% of FP16" claim is against Prism's rerun of Qwen3.8-27B. Against Qwen's published scores, the agentic coding gap is wider: 64% on DeepSWE and 82% on Terminal-Bench.
- **How it was made is undisclosed.** No training method, data or compute in either whitepaper.
- **Few independent tests.** One general-benchmark rerun, a handful of small agent suites, and no independent SWE-bench or Terminal-Bench run.
- **It's dense.** Every token reads the whole file. On a Mac that caps speed well below the MoE models in this series.
- **Runtime fragmentation.** Three file formats, two of which need a fork. Stock builds older than b11556 produce garbage without an error. MTP drafting is fork-only and barely helps on Apple Silicon.
- **Long thinking.** The default `xhigh` effort, loops at low temperature, and reports of overthinking. Cap output tokens and agent turns.
- **Agent safety.** One tester's run deleted the "only copy" of a file in five out of five tries. Keep commands behind approval.
- **The whitepaper has loose ends.** Its prose and tables disagree in places (82.3 in the text against 82.12 in Table 4), and Bonsai 2's paper gave the FP16 Terminal-Bench baseline as 69.7 where 2.5's gives 70.8. Small things, but they're in the document the claims rest on.

## 9. Should you run it?

**On a 32 GB Mac mini M6, it's not the model I'd pick.** It fits with room to spare, its file passed every check I could run, and the tool calling worked. But it's dense, so it's slow on a Mac: about 10 tok/s through Ollama, perhaps 15–20 with Prism's fork, and prompts read at about 100 tok/s. Gemma 4 26B-A4B and Nemotron 3.5 Lightning run at 45–60 tok/s on the same machine, and Gemma reads prompts over ten times faster. On the makers' tables, Inkling 2 Mini scores level with Bonsai's parent and Qwen4-35B-A3B above it. Memory isn't the constraint on a 32 GB Mac, so the smallest file doesn't buy much.

**Where Bonsai makes sense is where memory is the constraint:**

1. **8–16 GB GPUs.** A 4-bit Qwen3.8-27B doesn't fit on them; Bonsai does, entirely on the GPU. Community reports range from 20–57 tok/s on older 8 GB cards and 70 on an 8 GB RTX 5060 laptop to 130–140 on an RTX 3080. KDnuggets' 87.7 on an RTX 4080 SUPER is in that range. This is the strongest case.
2. **16 GB Macs**, where it's the only way to run a 27B-class model at all, at 10–16 tok/s.
3. **Alongside other things.** On a 32 GB Mac it leaves 20 GB free for an IDE, a browser and a second model.

If you do run it:

- **Use `Q2_0` on Ollama or stock llama.cpp** (b11556 or newer), and pin the revision or digest you checked. Skip the fork unless you need its speed, and build it from source if you do.
- **Cap output tokens** and agent turns. Leave temperature at 1.0; users report loops at low temperatures.
- **Keep tool commands behind approval.** That's sensible for any local agent model, and the independent tests found destructive mistakes.
- **Don't trust "90% of FP16" for agentic coding.** Against Qwen's own numbers it's nearer 64–82%. Test the tasks you care about.

The format is the real story. Six months ago, a 27B model in 6 GB that kept most of its parent's knowledge would have been a research result. Prism has shipped three generations of it, and stock llama.cpp now runs the files. If someone applies it to an MoE model, which reads a fraction of its weights per token, it would be fast and small at once. That's the Bonsai I'd want on this machine.

### The series so far, on one machine

| Lab | Model | Memory on M6 | Decode on M6 | Strength |
| --- | --- | --- | --- | --- |
| 1 | Qwen4-35B-A3B | ~23 GB with table on SSD | ~25–40 tok/s (my estimate) | Agentic coding, 1M context |
| 2 | Nemotron 3.5 Lightning | 18.7 GB peak | 45–61 tok/s (community) | Speed, cheap long context |
| 3 | Gemma 4 26B-A4B | 14.3 GB peak | 48–52 tok/s (community) | Balance, vision, licence |
| 3 | Gemma 4 31B | ~20 GB at 32K | ~8 tok/s (community) | Quality, too slow here |
| 4 | Laguna XS 2.1 | ~20 GB at 32K (IQ4_XS) | ~50–65 tok/s (my estimate) | Repo-level coding, few bytes per token |
| 5 | Inkling 2 Mini | ~20 GB at 32K; 22–23 GB measured peaks elsewhere | 33 tok/s (one community run) | Benchmarks, tool use, vision; native 4-bit |
| 6 | **Ternary Bonsai 2.5 27B** | **~11.6 GB at 32K (11 GiB measured at 50K on my M5)** | **~10 tok/s Ollama, 15–20 fork (my estimates); 9–13.5 on my M5** | **Smallest 27B; fits 8 GB GPUs and 16 GB Macs; tool calling** |

## References

- Prism ML: [announcement](https://prismml.com/news/bonsai-2-5-27b), [model card and GGUF files](https://huggingface.co/prism-ml/Ternary-Bonsai-2.5-27B-GGUF), [Bonsai 2.5 27B whitepaper](https://github.com/PrismML-Eng/Bonsai-demo/blob/main/bonsai-2-5-27b-whitepaper.pdf), [Bonsai 2 27B whitepaper](https://github.com/PrismML-Eng/Bonsai-demo/blob/main/bonsai-2-27b-whitepaper.pdf), [Bonsai-demo](https://github.com/PrismML-Eng/Bonsai-demo), [docs](https://docs.prismml.com/models/bonsai-2-5-27b), [llama.cpp fork](https://github.com/PrismML-Eng/llama.cpp)
- [Qwen/Qwen3.8-27B](https://huggingface.co/Qwen/Qwen3.8-27B) model card and `config.json`
- llama.cpp: [#29600 runtime support for Bonsai 2 27B](https://github.com/ggml-org/llama.cpp/pull/29600), [release b11556](https://github.com/ggml-org/llama.cpp/releases/tag/b11556), [#29672 PTQ1_0](https://github.com/ggml-org/llama.cpp/pull/29672), [#29676 CUDA PTQ1_0](https://github.com/ggml-org/llama.cpp/pull/29676)
- [This 27B AI coding model is smaller than 6GB](https://www.kdnuggets.com/this-27b-ai-coding-model-is-smaller-than-6gb), Abid Ali Awan, KDnuggets, 17 December 2026
- [Ollama: frob/ternary-bonsai-2.5](https://ollama.com/frob/ternary-bonsai-2.5)
- Community: [Hacker News thread](https://news.ycombinator.com/item?id=50633922), [Hugging Face discussions](https://huggingface.co/prism-ml/Ternary-Bonsai-2.5-27B-GGUF/discussions), [ANEMLL on a Mac mini M6](https://huggingface.co/blog/anemll/ternary-to-vq-bonsai-2-5-27b-m6), [dev.to on a 16 GB M4 Mac mini](https://dev.to/autotoollab/running-a-27b-local-llm-on-m4-mac-mini-16gb-574-speed-901-heap-25kd)
- [Prism ML's seed round](https://dealroom.co/news/152150-prismml-raises-22m-seed-to-shrink-ai-models-onto-your-phone/), Dealroom
- Related notes: [Is the model you downloaded safe?](/notes/2026-12-17-is-the-model-you-downloaded-safe), [Inkling 2 Mini lab](/notes/2026-12-07-inkling-2-mini-looped-moe-mac-mini-m6), [Qwen 4 lab](/notes/2026-12-04-qwen4-35b-a3b-features-benchmarks-local-setup), [Gemma 4 lab](/notes/2026-12-05-gemma-4-26b-a4b-31b-features-benchmarks-mac-mini-m6), [Dense vs MoE Models](/notes/2026-09-17-dense-vs-moe-local-llms-macos), [Benchmarking Local LLMs on Apple Silicon](/notes/2026-09-18-benchmarking-local-llms-apple-silicon)
