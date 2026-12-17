---
title: "Qwen 4 is out: what's new, how it compares, and running it on a Mac mini M6 or an RTX 4090"
date: 2026-12-04
series: llm-model-labs
series_order: 1
tags: [local-llm, qwen, qwen4, open-weights, moe, llama-cpp, mlx, apple-silicon, rtx-4090, benchmarks, inference]
summary: "Alibaba released Qwen4-35B-A3B today, the first open-weight Qwen 4 model, three weeks after the API-only Qwen4-Max. It keeps Qwen3.6's 35B-total, ~3B-active MoE backbone and adds four things: sparse attention, a 20.5B-parameter n-gram lookup table that can live in RAM or on SSD, four gated residual streams, and a native 1M-token context. On Qwen's own numbers it beats the dense Qwen3.8-27B on 10 of 12 benchmarks and trades blows with the 125B Qwen3.8-Flash-Next. This note explains each feature with diagrams, lays out the benchmarks and their caveats, and works through two home setups: a 32 GB Mac mini M6 and an RTX 4090 with 32 GB of RAM. Both run it at 4-bit; the 4090 is roughly four times faster."
---

Qwen 4 arrived in two parts. On 16 November Alibaba put **Qwen4-Max** on its API: a 2.4-trillion-parameter model with no downloadable weights. Today, 4 December, it released **Qwen4-35B-A3B** on Hugging Face under Apache 2.0. That's the one you can run at home, and it's the main subject of this note.

The short version: Qwen4-35B-A3B is the same size as Qwen3.6-35B-A3B from April, and it costs about the same per token to run. What's new is how it handles memory. Two new pieces, a sparse attention layer and a large n-gram lookup table, let it hold a 1M-token context in a small cache and keep about a third of its parameters off the GPU entirely. That matters more for local deployment than any single benchmark score.

I haven't run it myself yet. It came out today, and my machines are busy. Everything below comes from the model card, the launch posts and early reports, and I mark my own estimates as estimates. If you want the background first, [Dense vs MoE models](/notes/2026-09-17-dense-vs-moe-local-llms-macos) and [how to read a model listing](/notes/2026-08-08-how-to-choose-local-llm) cover the vocabulary.

**Correction, 17 December:** this post first said the n-gram table has 10 million rows, the figure on the model card. That's the size of each of its 16 hash tables. The whole table has 160 million rows. The [n-gram embedding post](/notes/2026-12-17-qwen4-ngram-embedding-vs-deepseek-engram) explains how it works.

## A note on sources

The architecture comes from the [Qwen4-35B-A3B model card](https://huggingface.co/Qwen/Qwen4-35B-A3B), Hugging Face's [launch post](https://huggingface.co/blog/qwen4) and [vLLM's day-0 post](https://vllm.ai/blog/2026-12-04-qwen4-35b-a3b). The model card's benchmark table is an image, so the numbers below come from the copies in [Unsloth's guide](https://unsloth.ai/docs/models/qwen4) and [AgentsPulse](https://agentspulse.github.io/tutorials/qwen-4-35b-a3b-benchmarks/). The two match. Speed numbers come from Unsloth's measurements and from the [Hacker News thread](https://news.ycombinator.com/item?id=50755448), which is user reports, so I treat it as anecdote. Qwen4-Max figures come from Alibaba's launch as summarised by [Geotoolbox](https://geotoolbox.ai/blog/qwen-4) and [Yotta Labs](https://www.yottalabs.ai/post/qwen-4-release-date-what-is-known-how-to-prepare-2026), plus Artificial Analysis and Vals AI.

The sources don't fully agree on parameter counts. Hugging Face says about **3.8B active** parameters per token; Qwen's card and Unsloth say **3B**. The n-gram table is 20.5B (Hugging Face) or 20B (Unsloth). The difference is likely whether the shared expert and the table lookups are counted as "active". I use "~3B active" and "20.5B table" and note where it matters.

## 1. The Qwen 4 family so far

![Timeline. April 2026: Qwen3.6-35B-A3B, 35B total and 3B active, 262K context. August 2026: Qwen3.8-27B dense. Late August 2026: Qwen3.8-Flash-Next, an open preview of the Qwen4 architecture with 125B total, 6B active and a 51B n-gram table. 16 November 2026: Qwen4-Max, API only, 2.4 trillion total, 71B active, 328B n-gram table, 1M context. 4 December 2026: Qwen4-35B-A3B, first open-weight Qwen4, 35B total, about 3B active, 20.5B n-gram table, 1M context, Apache 2.0.](/assets/images/qwen4-lineage.svg)

| Model | Weights | Total / active | N-gram table | Context | Price per 1M tokens (in / out) |
| --- | --- | --- | --- | --- | --- |
| Qwen4-Max | API only | 2.4T / 71B | 328B | 1M | $1.50 / $4.50 |
| Qwen4-35B-A3B | Apache 2.0 | 35B / ~3B | 20.5B | 1,048,576 | $0.06 / $0.48 on QwenCloud |
| Qwen3.8-Flash-Next (preview of the design) | Qwen Community License | 125B / 6B | 51B | 262K, extends to 1M | – |

Smaller Qwen 4 models were promised at the Apsara keynote in September: a "Plus", a "Flash" and a 27B. None has a date. A Hacker News commenter spotted Qwen4-27B and Qwen4-4B in commits, but the pull request was deleted, so treat that as a rumour.

Qwen3.8-Flash-Next is worth knowing about. Alibaba released it in late August as an open preview of the Qwen 4 architecture, and it's the model Qwen chose to compare the new 35B against.

## 2. What's inside, and what each part does

![Diagram of the model. Token embedding, vocabulary 248,320, dimension 2,048, feeds four residual streams that gates mix before every block. Layer 2 adds an n-gram embedding: 20.5B parameters, 160 million hashed bigram and trigram rows, 16 lookups per token, which can live in RAM or on SSD. Then 10 repeated blocks make 40 layers: three Gated DeltaNet linear-attention layers with fixed-size memory, then one Qwen Sparse Attention layer that reads up to 2,048 selected tokens. Each is followed by a mixture-of-experts layer using 8 of 256 experts plus one shared expert. The output head predicts the next token and a one-layer MTP head drafts extra tokens. Compared with Qwen3.6-35B-A3B, the sparse attention, the n-gram table and the four residual streams are new; layers, hidden size, heads and the MoE are the same.](/assets/images/qwen4-layer-stack.svg)

Put the two model cards side by side and most of the skeleton is unchanged from Qwen3.6-35B-A3B:

| | Qwen3.6-35B-A3B (April) | Qwen4-35B-A3B (today) |
| --- | --- | --- |
| Layers, hidden size | 40, 2,048 | 40, 2,048 |
| Block pattern | 3 × Gated DeltaNet + 1 × Gated Attention | 3 × Gated DeltaNet + 1 × **Qwen Sparse Attention** |
| Experts | 256, 8 routed + 1 shared | 256, 8 routed + 1 shared |
| N-gram table | none | **20.5B params, 160M rows, at layer 2** |
| Residual stream | 1 | **4, with learned gates** |
| Context | 262,144 native, ~1M with YaRN | **1,048,576 native** |
| KV cache format it was trained for | not stated (standard BF16) | **NVFP4** (3.6× smaller) |
| Multi-token prediction | yes | yes, 1 layer, used as a speculative drafter |
| Reasoning control | thinking on/off | `reasoning_effort`: `off`, `low`, `high` (default), `xhigh` |
| On disk (BF16) | ~36B params | ~57B params |

So the "35B" in the name now hides a 57B-parameter download. The extra 22B is the n-gram table and the MTP head. That difference drives most of the deployment decisions later.

### 2.1 Mixture of experts: why "A3B" is cheap to run

This part isn't new, but everything else depends on it. Each layer has 256 small "expert" networks. For every token, a router picks 8 of them, plus one shared expert that always runs. So each token touches about 3B of the 35B parameters.

Generation speed on home hardware is mostly limited by how many bytes of weights the chip must read for each token. Reading 3B parameters is far quicker than reading 27B, which is why a 35B-A3B model writes several times faster than a dense 27B on the same machine. The catch hasn't changed either: all 35B still have to *fit* in memory, because the router can pick any expert on the next token.

### 2.2 The n-gram table: memory that doesn't have to be on the GPU

![Illustration. For the token sequence def get _ user _ by _ id, the current token id is combined with the token before it into a bigram and with the two before it into a trigram. Each is hashed 8 ways, giving 16 row ids into a 160-million-row table with 20.5B parameters, about 11.5 to 41 GB on disk depending on precision. The 16 rows are combined into one vector with a short convolution over nearby tokens and gated into each residual stream. Common short patterns are remembered by a table lookup instead of being recomputed, and because each token reads only 16 small rows, the table can sit in RAM or be memory-mapped from SSD.](/assets/images/qwen4-ngram-lookup.svg)

This is the most interesting part of Qwen 4. Hugging Face calls it the Per-Layer N-gram Embedding (PLE); Unsloth calls it the "engram". At layer 2, the model takes the current token together with the one or two tokens before it, hashes each pair and triple eight ways, and fetches 16 rows from a 160-million-row table. It merges those rows into one vector and gates it into the residual streams.

In plain terms, it's a big phrasebook. Short, common patterns, like `_by_id`, a function name or a stock phrase, get looked up instead of being rebuilt by the layers each time. That frees the backbone's capacity for actual reasoning. Alibaba says the new design as a whole (n-gram table, sparse attention and gated residuals together) cut Qwen4-Max's base-model bits-per-byte by 5% to 13% in its own tests; it hasn't published the table's share of that.

The practical win is where the table can live. A token reads only 16 small rows from 20.5B parameters, so the table doesn't need fast memory. You can put it in system RAM, or memory-map it from an SSD and let the OS cache the rows you actually use. One HN user measured 79 tok/s with the table on disk against 81 tok/s with it in RAM (on Flash-Next). The GPU keeps its memory for the backbone. At 4-bit the table is about 11.5 GB, so this is the difference between fitting in 24 GB and not.

One open question from the thread: whether reading the table from SSD wears the drive. Reads don't wear flash the way writes do, so I'd expect this to be fine, but nobody has measured it yet.

### 2.3 Sparse attention and a small cache: how 1M tokens fits

![Illustration. Earlier tokens are grouped in fours. A small indexer averages keys per group and scores the groups; the query keeps the top 512 groups, up to 2,048 tokens, plus the open last group, and full attention runs only on those. The other 30 of 40 layers are Gated DeltaNet with fixed-size memory. Bar chart: cache memory for a 1M-token context is 80 GiB with BF16 full attention in all 40 layers versus 8 GiB for Qwen4's 10 attention layers with an NVFP4 cache, per vLLM. In llama.cpp the cache is FP16 or q8_0, roughly 10 to 20 KiB per token.](/assets/images/qwen4-sparse-attention.svg)

Long context is expensive for two reasons. The KV cache grows with every token, and attention compares each new token against every earlier one. Qwen 4 cuts both.

- **30 of the 40 layers are Gated DeltaNet**, a form of linear attention. Each keeps a fixed-size memory that it updates as tokens go past, so it has no growing cache. Qwen3.6 already had this.
- **The other 10 layers are now Qwen Sparse Attention (QSA).** A small indexer averages the keys in each group of four tokens and scores the groups. Each query then attends only to the best 512 groups, at most 2,048 tokens, plus the unfinished last group. Attention cost stays flat as the context grows.
- **The cache is trained for NVFP4**, a 4-bit format 3.6 times smaller than BF16.

vLLM puts the result at 8 GiB of cache for a full 1M-token context, against 80 GiB if all 40 layers used BF16 full attention. On a datacentre card like the B300, that means the model and a full 1M context fit on one GPU.

At home, the format matters. llama.cpp doesn't use NVFP4 for the cache; it uses FP16 or q8_0. By my arithmetic (10 attention layers × 2 KV heads × 256 dimensions × key and value), that's about **20 KiB per token at FP16 and about 10.6 KiB at q8_0**, plus a little for the indexer. So 128K tokens of context costs about 1.3 GiB at q8_0 and 256K about 2.7 GiB. That's very cheap for the length, and it's why the 4090 and the Mac mini can hold long contexts at all.

Don't expect 1M tokens to be equally useful all the way through. One HN commenter says quality degrades well before the limit. That's normal for long-context models, and I'd verify it on your own documents before relying on it.

### 2.4 Four residual streams

Most transformers pass one vector per token from layer to layer, and each layer adds its output to it. Qwen 4 keeps **four** copies of that vector. Before each block, learned gates mix the four into one input; after it, each stream adds a scaled copy of the output with its own learned scale. The idea is that different streams can carry different kinds of information without overwriting each other. It costs little memory, and you won't notice it when you deploy. I mention it because it's in every diagram and it isn't obvious what it is.

### 2.5 Multi-token prediction: free speed

The model ships with a one-layer **MTP head** that guesses the next one to three tokens. The main model then checks those guesses in a single pass. When the guesses are right, which is often in code, you get several tokens for the price of one. This is speculative decoding without a separate draft model.

Unsloth measured a 1.22× to 1.30× speed-up with one draft token, and recommends two. Gains are larger on code than on prose: on an M5 Max, two drafts gave 1.40× on code and 1.21× on prose. Hugging Face reports 22% on an M5 with three drafts. Unsloth found three or four drafts slower than two, so start at two.

### 2.6 Thinking levels, vision and video

- **Reasoning effort** has four settings: `off`, `low`, `high` (the default) and `xhigh`. Qwen suggests saving `xhigh` for hard problems. HN users found it odd in places: `low` sometimes wrote pages of reasoning while `xhigh` wrote a few sentences, and `xhigh` sometimes looped on "wait". "Preserve thinking" keeps earlier reasoning across turns.
- **Vision**: a vision encoder reads images in 16×16 patches and merges each 2×2 group into one token. In llama.cpp you add it with `--mmproj`.
- **Video** is sampled at 2 frames per second, with pairs of frames encoded together. Unsloth gives a setting for about 224K tokens of hour-long video.
- **Output** is text only.

## 3. Compared with earlier Qwen models

![Grouped bar chart of Qwen's published scores for Qwen4-35B-A3B, Qwen3.8-Flash-Next, Qwen3.8-27B and Inkling 2 Mini. DeepSWE v1.1: 61.8, 58.7, 42.2, 48.2. NL2Repo: 51.7, 48.1, 42.3, 41.8. AutomationBench-AA: 57.9, 55.9, 48.2, 41.8. APEX Agents v1.1: 59.0, 61.0, 47.5, 50.9. HealthBench Professional: 47.4, 34.8, 29.8, 45.7. Work360: 42.9, 43.7, 37.1, 30.4. Terminal Bench 4.1: 21.2, 24.2, 5.6, 5.6. FrontierCode-AA 2.0: 16.1, 27.1, 14.9, 15.1. GPQA: 86.9, 91.7, 89.2, 86.9.](/assets/images/qwen4-benchmarks.svg)

These are Qwen's own published scores. Several come from Artificial Analysis (Terminal Bench, FrontierCode, AA-Briefcase, AutomationBench) or from Mercor's leaderboard (APEX Agents); Work360 is Qwen's in-house test.

| Benchmark | Qwen4-35B-A3B | Qwen3.8-Flash-Next (125B / 6B) | Qwen3.8-27B (dense) | Inkling 2 Mini |
| --- | --- | --- | --- | --- |
| DeepSWE v1.1 | **61.8** | 58.7 | 42.2 | 48.2 |
| NL2Repo | **51.7** | 48.1 | 42.3 | 41.8 |
| AutomationBench-AA | **57.9** | 55.9 | 48.2 | 41.8 |
| HealthBench Professional | **47.4** | 34.8 | 29.8 | 45.7 |
| VideoIndex | **52.9** | 51.4 | 51.9 | 44.0 |
| Chartography | **27.8** | 24.6 | **27.8** | 22.1 |
| APEX Agents v1.1 | 59.0 | **61.0** | 47.5 | 50.9 |
| Work360 (Qwen in-house) | 42.9 | **43.7** | 37.1 | 30.4 |
| AA-Briefcase v1.1 (Elo) | 1486 | **1567** | 1391 | 1263 |
| Terminal Bench 4.1 | 21.2 | **24.2** | 5.6 | 5.6 |
| FrontierCode-AA 2.0 | 16.1 | **27.1** | 14.9 | 15.1 |
| GPQA | 86.9 | **91.7** | 89.2 | 86.9 |

What I take from it:

- **Against the dense Qwen3.8-27B, it's a clear upgrade.** It wins or ties 10 of 12 rows, often by 10 points or more on agentic coding (DeepSWE, NL2Repo) and on Terminal Bench (21.2 against 5.6). It loses only GPQA, a knowledge-heavy science quiz. With about a ninth of the active parameters, it also writes several times faster.
- **Against Flash-Next, which is 3.5× larger, it's roughly even.** It wins on repo-level coding and health questions and loses on the hardest coding (FrontierCode, 16.1 against 27.1) and on GPQA. That's the expected pattern: a bigger model holds more facts, and the 35B makes up for it on tasks that reward the new architecture.
- **There's no head-to-head with Qwen3.6-35B-A3B.** Its card used different benchmarks: SWE-bench, Terminal-Bench 2.0, AIME. The only overlap is GPQA, 86.9 against 86.0, and Qwen's 86.9 carries an asterisk the card doesn't explain. Qwen chose to compare against the 3.8 generation, which makes the jump look bigger. For your own decision, the 27B row is the fairest yardstick, because many people run it today.

Two early user reports point the same way. One HN user running code audits on a 48 GB M5 MacBook Pro said a job took about 7 minutes, against up to 19 minutes with Qwen3. Their score was 229, against 226 for Qwen3.8-27B and 233 for Inkling 2 Mini. Another found that **4-bit quants scored below Qwen3.8-27B** on their own programming tests. Quantisation hurts a 3B-active model more than a dense 27B, so if quality matters most, test the quant you'll actually run.

## 4. Compared with other models

**Artificial Analysis** puts Qwen4-35B-A3B at 25 on its Intelligence Index (v5.0.2, at `xhigh`). That ranks it first of six open-weight models in the 40B–150B class, where the median is 9. HN commenters quote Mistral Large 4 at 26 and Flash-Next at 28 on the same index. Those two numbers come from the thread, not the AA page. On Unsloth's description it's "the strongest model under 50B parameters".

There's a cost. To earn that 25, it wrote 175 million output tokens, against a class median of 96 million, and took 14.3 minutes per task, against a median of 5.3. It reaches its scores by thinking at length, and on a home machine that length is paid in time, not money (see section 6).

**Older open models.** Neither the Qwen 4 card nor the launch posts compare against Gemma, gpt-oss or Llama. The best I can offer is lineage. Qwen3.6-35B-A3B's own card showed it well ahead of Gemma4-26B-A4B on agentic coding (SWE-bench Verified 73.4 against 17.4) and level on reasoning (GPQA 86.0 against 82.3). Those are Qwen's numbers from April, and Qwen 4 should be at least that far ahead.

**Qwen4-Max against the frontier.** The bigger model lands in the second tier, at a low price:

| | Qwen4-Max | Previous: Qwen3.8-Max |
| --- | --- | --- |
| Artificial Analysis Intelligence Index | 43 (#38 of 81) | 34 |
| AA cost per index task | $3.27 | $10.02 |
| Vals Index | 63.2% (#11 of 38, top Chinese model) | 59.1% |
| API price per 1M tokens | $1.50 / $4.50 | $2 / $6 |

For reference, the same AA index has Claude Fable 5.2 at 65, Gemini 4 Carbon at 60, Claude Opus 5.5 at 59, GPT-6.1 Sol at 55 and Kimi K3.1 Pro at 46. In Alibaba's own chart of 16 benchmarks, Qwen4-Max came top on four, including DeepSWE (75.7, just ahead of Kimi's 75.5). It was behind the best rival on the other twelve, sometimes by a lot: ProgramBench 31.5 against Opus 5.5's 65.0. It's a good-value API model, not a frontier one.

## 5. Running it at home

### 5.1 How much memory each quant needs

Unsloth publishes 21 GGUF quants. The useful column is **"resident"**: what must sit in GPU or unified memory with the n-gram table kept elsewhere.

| Quant | Download (incl. table) | Resident (table on SSD/RAM) | Accuracy vs BF16 (Unsloth test) |
| --- | --- | --- | --- |
| UD-IQ3_XXS | 28.7 GB | ~17.2 GB | – |
| **UD-IQ4_XS** | 32.0 GB | **20.5 GB** | 95.2% (BF16: 95.3%) |
| UD-Q4_K_XL | 36.2 GB | 24.7 GB | 95.0% |
| UD-Q8_K_XL | 62.3 GB | 40.5 GB | 94.8% |

The table itself is 11.5 GB at IQ4_NL, 15.4 GB at Q5_1 or 21.8 GB at Q8_0, and llama.cpp can load it separately with `--ple`. UD-IQ4_XS is the sweet spot: on Unsloth's test it gives up almost nothing against BF16, holds a perfect score on their 32K–128K long-context test, and leaves room for a cache in 24 GB. Unsloth recommends it for 24 GB cards and 24 GB Macs.

You need llama.cpp built from master (PR #33626 or later). Older builds won't load the architecture. The model card also lists Ollama, mlx-vlm and LiteRT-LM as supporting it, but I haven't seen numbers from them yet.

![Stacked memory bars. Mac mini M6 with 32 GB unified memory: 20.5 GB of UD-IQ4_XS weights, about 2.5 GB of cache and buffers, and about 9 GB left for macOS and apps; the GPU memory limit should be raised to about 26 GB; the 11.5 GB n-gram table is memory-mapped from SSD. RTX 4090 with 24 GB VRAM: 20.5 GB of weights and about 3 GB of cache, leaving about half a gigabyte. Its 32 GB of system RAM holds the 11.5 GB n-gram table and the OS with about 14.5 GB free. UD-Q4_K_XL at 24.7 GB does not fit in 24 GB; spilling to RAM has been reported at about 35 tokens per second.](/assets/images/qwen4-memory-fit.svg)

### 5.2 Setup A: Mac mini M6, 32 GB

The M6 Mac mini went on sale in September. Its 32 GB configuration is the maximum for the M6 (the M5 Pro model goes to 64 GB), with up to 170 GB/s of memory bandwidth. On a Mac the "32 GB of VRAM" is unified memory, shared by macOS, your apps and the GPU.

**It fits, but only just.** UD-IQ4_XS needs 20.5 GB resident. Add about 1.3 GiB of q8_0 cache for 128K context and a GB of working buffers, and you're near 23 GB. By default macOS doesn't let the GPU wire that much on a 32 GB machine; it caps it at somewhere around two-thirds to three-quarters of RAM. So raise the limit, and leave about 6 GB for macOS:

```bash
# Let the GPU use up to 26 GB (resets on reboot)
sudo sysctl iogpu.wired_limit_mb=26624

./llama.cpp/build/bin/llama-server \
  -hf unsloth/Qwen4-35B-A3B-GGUF:UD-IQ4_XS \
  --load-mode mmap --lazy-mode on \
  -ot per_layer_token_embd=CPU \
  -ngl 99 -c 65536 -fa on -ctk q8_0 -ctv q8_0 \
  --spec-type draft-mtp --spec-draft-n-max 2 \
  --temp 1.0 --top-p 0.95 --top-k 20 --min-p 0.0 \
  --port 8080
```

`-ot per_layer_token_embd=CPU` with `mmap` leaves the n-gram table on the SSD and pages in the rows it needs. On a Mac those pages still come out of the same 32 GB, so the OS keeps the frequently used rows and drops the rest. Close the browser tabs you don't need.

If memory pressure goes yellow, step down to **UD-IQ3_XXS** (about 17 GB resident) or halve the context. The MLX 4-bit build is 34 GB, so it won't fit; oMLX can push the table to SSD, but llama.cpp is the simpler route on 32 GB. The [local LLM toolbox](/notes/2026-06-14-local-llm-tools-comparison) note covers the runners if you'd rather use LM Studio.

**Speed (my estimate):** about **25–40 tok/s** for writing, about 30–40 with MTP. There are no M6 Mac mini numbers yet. I'm scaling from two data points. An M5 Max (128 GB) runs it at 91 tok/s in llama.cpp. An HN user with an M2 Pro (32 GB, 200 GB/s) reported 10–20 tok/s. That's slower than bandwidth alone would predict, which suggests memory pressure, a warning for every 32 GB machine. Prefill, the time to read your prompt, is the bigger issue. A base M6 has far fewer GPU cores than an M5 Max, which manages about 4,000 tok/s. Expect hundreds of tokens per second, so pasting a 30K-token codebase may take a minute before the first word appears.

**Context:** 64K to 128K in practice. More is possible at q8_0, but every GB of cache comes out of what macOS needs.

### 5.3 Setup B: RTX 4090 24 GB + 32 GB RAM

This is the better machine for this model. The 4090 has about six times the Mac mini's memory bandwidth (1,008 GB/s), and the 32 GB of system RAM is a natural home for the n-gram table.

```bash
./llama.cpp/build/bin/llama-server \
  -hf unsloth/Qwen4-35B-A3B-GGUF:UD-IQ4_XS \
  -ot per_layer_token_embd=CPU \
  -ngl 99 -c 131072 -fa on -ctk q8_0 -ctv q8_0 \
  --spec-type draft-mtp --spec-draft-n-max 2 \
  --temp 1.0 --top-p 0.95 --top-k 20 --min-p 0.0 \
  --port 8080
```

The backbone (20.5 GB) goes on the GPU and the table (11.5 GB) into RAM, leaving about 14 GB of RAM for Windows or Linux and your tools. Start at 128K context and watch VRAM. If your build rejects a quantised cache for the sparse-attention layers, drop `-ctk`/`-ctv` and halve the context.

**Don't use UD-Q4_K_XL on a 24 GB card with plain llama.cpp.** At 24.7 GB resident it doesn't fit, and when MoE layers spill to system RAM, speed collapses. One HN user with a 24 GB RX 7900 XTX and 32 GB of RAM got about **35 tok/s** that way at 131K context, against 50–60 for the dense 27B. Another user with the same card and a Q4 build that fit got **100+ tok/s** at 180K context. Unsloth's desktop app has an expert cache for this case and claims 131–138 tok/s on 24 GB cards when the model doesn't fit, against 69–72 without it. I haven't seen independent numbers for that.

**Speed (my estimate):** about **110–140 tok/s**, and 140–170 with MTP. That's between the RTX 5090's measured 175 (224 with MTP) and the 7900 XTX's 100+, in line with the bandwidth gap between those cards. Prefill should run into the thousands of tokens per second; a B200 did 6,000–7,700 tok/s and a 4090 will be some way below that.

**Context:** 128K comfortably, about 200K if you're careful with VRAM. 1M needs vLLM with the NVFP4 cache on a datacentre GPU.

### 5.4 Sampling settings

Qwen's recommended settings, via Unsloth:

| | Thinking (default) | Non-thinking (`--reasoning off`) |
| --- | --- | --- |
| temperature | 1.0 | 0.7 |
| top_p | 0.95 | 0.80 |
| top_k | 20 | 20 |
| min_p | 0.0 | 0.0 |
| presence_penalty | 0.0 | 1.5 |

For 1-bit and 2-bit quants, add `min_p 0.01` and `presence_penalty 1.5`; small quants sometimes loop. To set the effort level, pass `--chat-template-config '{"reasoning_effort": "low"}'` or set it per request.

## 6. Speed, context and the cost of thinking

![Horizontal bar chart of decode speed in tokens per second. RTX 5090: 175, 224 with MTP, measured by Unsloth. RTX 4090 24 GB with UD-IQ4_XS: about 125, about 160 with MTP, my estimate. RX 7900 XTX at 180K context: 100 plus, user report. Mac M5 Max llama.cpp: 91, 118 with MTP, measured. Mac M5 Max MLX: 69 at a 4K prompt, measured. RTX Spark: 63, 85 with MTP, measured. Mac mini M6 32 GB: about 32, about 40 with MTP, my estimate. RX 7900 XTX with Q4_K_XL spilling to RAM: about 35, user report. M2 Pro 32 GB: 10 to 20, user report.](/assets/images/qwen4-decode-speed.svg)

| Metric | Value | Source |
| --- | --- | --- |
| Native context | 1,048,576 tokens | Model card |
| Suggested max output for agentic work | 262,144 (thinking) / 131,072 (answer) | Unsloth |
| KV cache, 1M tokens, NVFP4 | ~8 GiB | vLLM |
| KV cache in llama.cpp | ~20 KiB/token FP16, ~10.6 KiB/token q8_0 | My arithmetic |
| Decode, RTX 5090, Q4 | 175 tok/s; 224 with MTP | Unsloth |
| Decode, M5 Max 128 GB, Q4 | 91 tok/s (llama.cpp); 69–75 (MLX) | Unsloth |
| Prefill, M5 Max, MLX, 4K prompt | 3,977 tok/s | Unsloth |
| Decode, B300, FP8, 1 user | 514 tok/s | vLLM |
| Hosted API | 238 tok/s output; 13.7 s to first answer token | Artificial Analysis |
| Decode, Mac mini M6 32 GB | ~25–40 tok/s | My estimate |
| Decode, RTX 4090 24 GB | ~110–140 tok/s | My estimate |

The number that matters most on a small machine isn't in the table: **how many tokens it thinks before it answers**. At `high` effort a hard question can take a few thousand reasoning tokens. At 30 tok/s, 3,000 tokens is a 100-second wait. At 130 tok/s it's 23 seconds. Artificial Analysis's run shows the model thinks about twice as long as its peers at `xhigh`. So on the Mac mini:

- Use `reasoning_effort: low` or `off` for chat, summaries and quick edits.
- Keep `high` for coding and multi-step agent work, where it earns its keep.
- Don't use `xhigh` locally unless you're happy to wait.

The [Apple Silicon benchmarking note](/notes/2026-09-18-benchmarking-local-llms-apple-silicon) has a method for measuring cold start, prefill and decode on your own workload. That's worth an hour before you commit to a setup.

## 7. Caveats from the first day

- **Instruction following** on complex prompts is weaker than Flash-Next, according to one user who needed three instructions before it uploaded a file. Coding was "quite good" in the same report. Another found tool use weak on a three.js task.
- **World knowledge** is the price of 3B active parameters. A table lookup helps with phrasing, not facts. Pair it with search or retrieval for anything factual.
- **Censorship**: one user reports it replaces "Taiwan" with "China". Another says it's "cyber nerfed", which may matter for security code. Expect community fine-tunes.
- **Quantisation hurts more than on a dense model.** Plain `mlx_lm.convert` 4-bit scored a KL divergence of 0.336 against Unsloth's mixed-precision MLX 4-bit at 0.043. Use a quant someone has measured.
- **Everything is a day old.** llama.cpp support has just landed and MLX support is "on its way" upstream. Expect fixes and speed-ups over the next few weeks, and re-check before drawing firm conclusions.

## 8. Should you switch?

**If you run Qwen3.8-27B or Qwen3.6-35B-A3B today**, try it. On Qwen's numbers it's a clear step up on agentic coding, and it runs at MoE speed. The 1M context with a small cache is new for this size. Keep your old model around until you've run your own tasks on the 4-bit quant.

**On a 32 GB Mac mini M6**, it works with UD-IQ4_XS, a raised GPU limit and 64K–128K context. It's a capable assistant at 25–40 tok/s, though long thinking makes it feel slow. If you buy a Mac for this, the 64 GB M5 Pro model gives you headroom and a much faster prefill.

**On an RTX 4090 with 32 GB of RAM**, it's a very good fit. The backbone goes in VRAM, the table in RAM, you get over 100 tok/s and 128K or more of context. Avoid quants above IQ4_XS unless you're using an expert cache.

**Qwen4-Max** is a cheap, decent API model, priced at a third of its predecessor's cost per task. It's not a reason to leave the frontier models for work where quality matters most.

## References

- [Qwen/Qwen4-35B-A3B model card](https://huggingface.co/Qwen/Qwen4-35B-A3B)
- [Hugging Face, "Welcome Qwen 4: Cutting-edge intelligence on-device"](https://huggingface.co/blog/qwen4)
- [vLLM, Qwen4-35B-A3B day-0 support](https://vllm.ai/blog/2026-12-04-qwen4-35b-a3b)
- [Unsloth, "Qwen4 35B-A3B: How to Run Locally"](https://unsloth.ai/docs/models/qwen4)
- [AgentsPulse, Qwen 4 35B A3B benchmarks and local GGUF guide](https://agentspulse.github.io/tutorials/qwen-4-35b-a3b-benchmarks/)
- [Hacker News discussion of Qwen4-35B-A3B](https://news.ycombinator.com/item?id=50755448)
- [Qwen/Qwen3.6-35B-A3B model card](https://huggingface.co/Qwen/Qwen3.6-35B-A3B)
- [Geotoolbox, Qwen 4: Qwen4-Max release, specs, benchmarks and price](https://geotoolbox.ai/blog/qwen-4)
- [Yotta Labs, Qwen 4 release date and what's confirmed](https://www.yottalabs.ai/post/qwen-4-release-date-what-is-known-how-to-prepare-2026)
- [Qwen on Wikipedia](https://en.wikipedia.org/wiki/Qwen)
- [Apple, Mac mini with M6 and M5 Pro](https://www.apple.com/newsroom/2026/08/apple-unveils-a-more-powerful-mac-mini-featuring-the-all-new-m6-and-m5-pro/)
- [MacRumors, M6 vs M5 Pro Mac mini buyer's guide](https://www.macrumors.com/guide/m6-vs-m5-pro-mac-mini/)
- Related notes: [Dense vs MoE Models](/notes/2026-09-17-dense-vs-moe-local-llms-macos), [Benchmarking Local LLMs on Apple Silicon](/notes/2026-09-18-benchmarking-local-llms-apple-silicon), [How to Read an Open-Source LLM Listing](/notes/2026-08-08-how-to-choose-local-llm), [The Local LLM Toolbox](/notes/2026-06-14-local-llm-tools-comparison), [AI inference costs and local models](/notes/2026-06-02-ai-inference-cost-crisis-local-models)
