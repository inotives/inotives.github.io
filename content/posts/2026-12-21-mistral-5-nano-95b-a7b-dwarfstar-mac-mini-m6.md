---
title: "LLM model labs: Mistral 5 Nano, a 95B MoE that doesn't fit a 32 GB Mac, and antirez's files that stream it"
date: 2026-12-21
series: llm-model-labs
series_order: 7
tags: [local-llm, mistral, mistral5, nemochonk, open-weights, moe, gguf, dwarfstar, llama-cpp, expert-streaming, apple-silicon, mac-mini, benchmarks, inference, ai-security]
summary: "Mistral 5 Nano is a 95.2B mixture of experts with 6.7B active parameters, co-pretrained with NVIDIA and released as a preview on 17 December. On Artificial Analysis it scores 35.7, above Inkling 2 Small and Qwen4-35B-A3B. antirez's Hugging Face repo packs it into four calibrated GGUF files for his DwarfStar engine, from 33.8 to 54.5 GiB, and none of them fits a 32 GB Mac mini M6. I checked the files without downloading them, and they're clean. Then I worked out what the M6 can do: with DwarfStar's SSD streaming, about half the experts stay in memory and the rest come off the SSD, for an estimated 12–25 tok/s. Unsloth's 26.8 GB file can sit entirely in memory if you raise macOS's GPU limit, at about 30 tok/s, with almost no room left over. This is the first lab where the model is better than anything that fits, and the question is how much speed you'll trade for it."
---

This is the seventh entry in **LLM model labs**: one open-weight model at a time, explained and sized for a **Mac mini M6 with 32 GB**. The earlier labs covered [Qwen4-35B-A3B](/notes/2026-12-04-qwen4-35b-a3b-features-benchmarks-local-setup), [Nemotron 3.5 Lightning](/notes/2026-12-05-nemotron-35-lightning-features-benchmarks-mac-mini-m6), [Gemma 4](/notes/2026-12-05-gemma-4-26b-a4b-31b-features-benchmarks-mac-mini-m6), [Laguna XS 2.1](/notes/2026-12-05-laguna-xs-21-features-benchmarks-mac-mini-m6), [Inkling 2 Mini](/notes/2026-12-07-inkling-2-mini-looped-moe-mac-mini-m6) and [Ternary Bonsai 2.5 27B](/notes/2026-12-18-ternary-bonsai-25-27b-mac-mini-m6). This one covers **Mistral 5 Nano**, through [antirez's GGUF conversion](https://huggingface.co/antirez/mistral-5-nano-gguf) for his DwarfStar engine.

The name is misleading. "Nano" is 95.2B parameters. Mistral calls it small because it serves on one H100, and by data-centre standards it is. On a Mac it's the biggest model in the series.

Three things make this lab different:

1. **It doesn't fit.** Every earlier lab started from a model that fits in 32 GB. antirez's smallest file is 33.76 GiB, more than the M6's entire memory. The question here is whether the [expert-streaming idea](/notes/2026-12-13-magnitude-moe-expert-streaming-ssd-32gb-mac) from the Magnitude note makes it usable anyway.
2. **The repo is a re-pack by a well-known engineer.** antirez (Salvatore Sanfilippo, who wrote Redis) converted Mistral's checkpoint into four files with their own calibrated 2-bit recipes. So section 5 checks his files the way the Bonsai lab checked Prism's.
3. **I couldn't run it.** My MacBook has 24 GB. Every number in this post is either measured by someone else on bigger machines, labelled as such, or my own arithmetic, labelled as an estimate.

## A note on sources

The model comes from Mistral's [model card](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview), its [`params.json`](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview/blob/main/params.json) and the [Mistral 5 announcement](https://mistral.ai/news/mistral-5). The GGUF files and their recipes come from [antirez's repo](https://huggingface.co/antirez/mistral-5-nano-gguf) and DwarfStar's [`docs/MODELS.md`](https://github.com/antirez/ds4/blob/main/docs/MODELS.md) and [`docs/MISTRAL5.md`](https://github.com/antirez/ds4/blob/main/docs/MISTRAL5.md). The second is unusually thorough: perplexity for every recipe, prefill and decode on three 128 GB machines, and a section that simulates a smaller Mac by shrinking the expert cache. I read the file headers myself with HTTP range requests.

Measurements come from three kinds of source, and I keep them apart:

- **DwarfStar's**: antirez's tables on an M5 Max (128 GB), a DGX Spark and a Strix Halo box.
- **Community**: Hugging Face discussions on [Mistral's repo](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview/discussions), the [Hacker News thread](https://news.ycombinator.com/item?id=50940325), and [doesitrunlocal.com](https://doesitrunlocal.com/models/mistralai-nemochonk-nano-95b-a7b-preview/). I found no measured run on a 32 or 48 GB Mac, and nothing on an M6.
- **Mine**: estimates for the M6, from the GGUF headers, DwarfStar's 5.53 GB-per-token figure, and the bandwidth figures from the [Magnitude note](/notes/2026-12-13-magnitude-moe-expert-streaming-ssd-32gb-mac).

As in every lab, **the benchmark tables are the maker's own selection**. This time they're at least Artificial Analysis runs rather than Mistral's, which helps.

## 1. Where Mistral 5 Nano comes from

![Timeline. 16 March 2026: Mistral Small 4, 119B total and 6B active, 128 experts, Apache 2.0; the same day NVIDIA and Mistral announce the Nemotron Coalition and a co-developed base model. 29 October 2026: Mistral Large 4 weights, 1.05T total and 52B active, 1M context, under Mistral's Ecosystem open-weight licence. 17 December 2026: Mistral 5 Nano and Flash previews, 95.2B with 6.7B active and 422B with 24B active, MXFP4 weights, text and image input. 17 December 2026: llama.cpp merges support for the nemochonk architecture, with MTP the next day. 18 December 2026: antirez publishes four calibrated Nano GGUF files for DwarfStar, 33.8 to 54.5 GiB.](/assets/images/mistral5-lineage.svg)

In March, NVIDIA launched the [Nemotron Coalition](https://nvidianews.nvidia.com/news/nvidia-launches-nemotron-coalition-of-leading-global-ai-labs-to-advance-open-frontier-models) with Mistral, Thinking Machines, Perplexity, Cursor and others. Its first project was "a base model codeveloped by Mistral AI and NVIDIA." Mistral 5 is that model. The card says it was "pretrained from scratch with no base model," on NVIDIA's DSX platform with Megatron, using the Muon optimiser at MXFP8 precision, then post-trained by Mistral. Neither Mistral nor NVIDIA gives token counts or compute.

Mistral released two models on 17 December, both labelled **Preview**:

| Model | Total / active | Experts | Runs on (Mistral's words) |
| --- | --- | --- | --- |
| **Mistral 5 Nano** | **95.2B / 6.7B** | **512, 10 per token, + 1 shared** | **one H100 or H200** |
| Mistral 5 Flash | 422B / 24B | – | multi-GPU |

The family nickname is "NemoChonk", which is why the files are called `NemoChonk-Nano-95B-A7B-Preview`. The announcement promises "more improvement coming soon" with no date for a final release. A Mistral engineer, answering a complaint about language mixing, wrote "Hopefully for final release the model will feel better" ([discussion #29](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview/discussions/29)). Treat this as a beta.

The licence changed too. Mistral Small 4 was Apache 2.0. Mistral 5 uses the **Mistral 5 Ecosystem Open-Weight License**, MIT with one condition: if you run a model-as-a-service business, or your group's revenue is over $1 billion a year, you need a commercial licence. Personal and ordinary company use on your own Mac is fine.

## 2. What's inside, and what each part does

From `params.json` and the GGUF header:

| | Mistral 5 Nano |
| --- | --- |
| Parameters | 95.2B total, 6.7B active per token |
| Sublayers | 72: 32 linear-attention, 8 sparse-attention, 28 MoE, 4 dense MLP |
| Experts | 512 per MoE sublayer, 10 routed + 1 shared per token |
| Expert shape | 768-wide latent → 4,096 → 768, squared ReLU |
| Hidden size / vocabulary | 3,072 / 262,144 |
| Attention | 16 query heads, **1 key-value head** of 256; sparse, top 2,048 keys |
| Context | 1,048,576 tokens |
| Native precision | MXFP4 experts, FP8 dense weights |
| Extras | MTP predictor (1 layer, trained from scratch); vision encoder, 30 layers |
| Input | text and images |
| Licence | Mistral 5 Ecosystem Open-Weight License |

### 2.1 A mixture of very many small experts

![Mistral 5 Nano's layer pattern from params.json and the GGUF header: 72 sublayers in the order M-M-M*EMEMEM*EMEMEMEM*EMEMEMEM*EMEMEMEM*EMEMEMEM*EMEMEMEM*EMEMEM*EMEM-M-. 32 are GDP linear-attention mixers with a fixed-size state. 8 are sparse attention (DSA) with one key-value head of 256 dimensions and an indexer that picks the top 2,048 earlier tokens. 28 are mixture-of-experts sublayers, each with 512 routed experts of which 10 are used per token, plus one shared expert. 4 are dense MLPs at the two ends. Each expert works on a 768-wide latent, projecting up to 4,096 and back. Three residual streams. 512 experts times 29 MoE sublayers, counting the MTP predictor, is 14,848 experts holding about 90B of the 95.2B parameters.](/assets/images/mistral5-layer-stack.svg)

Nano has 512 experts in each of its 28 MoE sublayers, and a router picks 10 for each token. Each expert is small. Rather than working on the full 3,072-wide vector, the sublayer first squeezes it into a 768-wide latent. Each chosen expert projects that up to 4,096, squares the positive values, and projects back. That's 6.3M parameters per expert, about **3.3 MB in MXFP4**.

Add them up: 512 experts × 29 sublayers (28, plus one in the MTP predictor) is 14,848 experts, about **90B of the 95.2B parameters**. Everything else (attention, linear attention, four dense MLPs, the shared experts, embeddings) is about 5B.

That split decides everything in sections 6 and 7. Per token, Nano reads the 5B of shared weights in full and 280 of the 14,848 experts. Lots of small experts make streaming easier than a few big ones: a miss costs a 2–3 MB read, not a 50 MB one.

### 2.2 Linear attention, sparse attention, and a tiny cache

The pattern string in `params.json` is Megatron's notation: `M` for a recurrent mixer, `*` for attention, `E` for MoE, `-` for a dense MLP. Nano's `M` layers are what the card calls a "GDP linear-attention hybrid". The config's `num_householder: 3` suggests Gated DeltaProduct, a linear-RNN design that updates its state with several Householder steps per token. Like Mamba in [Nemotron 3.5 Lightning](/notes/2026-12-05-nemotron-35-lightning-features-benchmarks-mac-mini-m6), these 32 layers keep a fixed-size state however long the context gets.

Only **8 sublayers** use attention, and those are sparse: a small indexer (4 heads of 128) scores earlier tokens, and attention looks at the top 2,048 only. Each has **one** key-value head of 256 dimensions.

That makes the cache tiny. By my arithmetic, 8 layers × 1 head × 256 × keys and values × 2 bytes is **8 KiB per token** at 16-bit, or 4 KiB with the FP8 cache the config enables, plus the indexer's keys. A 32K context costs about 256 MiB. Even the full million tokens is about 8 GiB. Compare Bonsai's 64 KiB per token. On a 32 GB Mac, though, every GB of context still comes out of the expert cache, so long contexts cost speed even when they fit.

### 2.3 MTP, trained from scratch

Nano has a one-layer multi-token-prediction head, itself a small MoE, which drafts tokens for the main model to verify. Mistral's vLLM recipe drafts 3 tokens. DwarfStar drafts one, and on its short code test the guess was right **58%** of the time. On the M5 Max that turned 69.5 tok/s into **83.3**. How much it helps depends on what you're generating: on a short story the gain was 69.6 to 77.5.

### 2.4 Reasoning effort, and the knob that isn't there

Nano reasons before it answers, at three levels: low, high (default) and max. The Artificial Analysis scores are at max. There's no true off switch. DwarfStar's `--nothink` omits the reasoning request, but its docs say "the model can still decide to reason," and users on Hugging Face asked for a real off switch ([#53](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview/discussions/53), [#57](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview/discussions/57)). On a machine that does 15–25 tok/s, that matters (section 7).

### 2.5 Vision

A 30-layer image encoder, 3.11 GiB at BF16, is built into each of antirez's files as a second GGUF. DwarfStar maps it separately, so it costs nothing until you send an image. I leave it unloaded in every estimate below.

## 3. Compared with Mistral Small 4 and Large 4

Nano's most direct predecessor is **Mistral Small 4** from March: also a sparse MoE with about 6B active. On paper they're the same size class. In practice, Nano changes nearly every axis:

| | Mistral Small 4 (Mar 2026) | **Mistral 5 Nano (Dec 2026)** |
| --- | --- | --- |
| Total / active | 119B / 6B | **95.2B / 6.7B** |
| Experts | 128, 4 per token | **512, 10 per token + shared** |
| Context | 256K | **1M** |
| Attention | full attention | **32 linear + 8 sparse** |
| Hardware Mistral quotes | 4× H100 minimum | **1× H100** |
| Licence | Apache 2.0 | Ecosystem licence (MIT + $1B / MaaS clause) |

Mistral didn't benchmark Nano against Small 4. It benchmarked against **Mistral Large 4**, its 1.05T flagship from October, on Artificial Analysis evaluations from the announcement:

| Benchmark | Large 4 (1.05T / 52B) | **Nano (95B / 6.7B)** |
| --- | --- | --- |
| AutomationBench-AA | 57.8 | **70.2** |
| AA-Briefcase | 42.3 | **54.6** |
| GDP.pdf | 17.6 | **23.6** |
| Mistral's internal frontend eval | 63.4 | **68.8** |

A model with a tenth of the parameters and an eighth of the active ones beats the previous flagship on every row Mistral picked. The announcement also says Nano "outperforms Mistral Large 4 while running over 15x faster" on its coding eval of 200 real merged PRs, without giving Nano's number. Artificial Analysis has Large 4 (high) at 26 on its Intelligence Index and Nano (max) at 36.

## 4. Compared with other models

![Mistral's model card table of Artificial Analysis scores, maker-reported. Mistral 5 Nano at max effort, Inkling 2 Small, Qwen4 35B-A3B at xhigh, Qwen3.8-Flash-Next. Intelligence Index total: 35.7, 30.7, 24.7, 28.2. AutomationBench-AA: 70.2, 45.6, 57.9, 55.9. AA-Briefcase: 54.6, 51.4, 49.4, 53.2. Terminal-Bench 4.1: 32.8, 13.6, 21.2, 24.2. FrontierCode 2.0-AA: 28.2, 25.4, 16.1, 27.1. CritPt v2 Hard: 40.0, 35.0, 13.5, 24.5. HLE-Diamond: 24.6, 28.7, 11.1, 16.3. AA-Omniscience accuracy: 19.7, 33.8, 18.9, 23.5.](/assets/images/mistral5-benchmarks.svg)

Mistral's card compares Nano with three MoE models, two of which this series has met: Qwen4-35B-A3B (lab 1) and Inkling 2 Small, the bigger sibling of lab 5's Inkling 2 Mini.

- **Intelligence Index: 35.7**, against 30.7 for Inkling 2 Small (594B), 28.2 for Qwen3.8-Flash-Next (125B) and 24.7 for Qwen4-35B-A3B. Artificial Analysis's [launch article](https://artificialanalysis.ai/articles/mistral-5-flash-and-nano) says no open-weight model with under 16B active parameters scores higher.
- **Agentic work is the strength.** AutomationBench 70.2 against 45.6–57.9; Terminal-Bench 4.1 32.8 against 13.6–24.2.
- **Knowledge is the weakness.** AA-Omniscience accuracy is 19.7 against Inkling 2 Small's 33.8, and HLE-Diamond trails it too. The flip side is the best non-hallucination score in the table, 82.4: Nano says "I don't know" more often than it makes things up.

There's one inconsistency worth knowing about. Terminal-Bench 4.1 shows 32.8 in the Intelligence Index table and **25.8** in the Coding Agent Index table on the same card. The second was run in Mistral's own Vibe agent harness ([discussion #23](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview/discussions/23)). The Coding Agent Index total is 31.1, below GLM-5.3-Flash's 36.8, a model three times larger.

### Independent checks

Nothing like SWE-bench has been rerun independently yet. What exists:

- **A user with an RTX PRO 6000** and Mistral's vLLM fork reported tool calling 56 of 56, a needle-in-a-haystack test passing 5 of 5 out to about 690K tokens, and **Aider Polyglot 68.3%**, against 78.3% for Qwen3.8-Flash-Next in the same setup ([discussion #30](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview/discussions/30)).
- **A Mac Studio M4 Max user** passed 11 of 12 coding tasks ([discussion #25](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview/discussions/25)).
- **Complaints**: Korean and Japanese break down, and Italian picks up "runaway tokens from other languages" ([#29](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview/discussions/29)). Several threads report over-refusal and safety lecturing ([#36](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview/discussions/36), [#58](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview/discussions/58)), and one an agent that floods its own context with large tool outputs ([#55](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview/discussions/55)). On Hacker News, one user found a 4-bit build "worse than a q4 qwen 4"; another called it "pretty good".

DwarfStar's default sampling is a response to the language problem. Mistral recommends min-p 0.005. antirez [changed DwarfStar's default to 0.05](https://github.com/antirez/ds4/blob/main/docs/MODELS.md#mistral-5) because "this cuts down on stray words in other languages, especially in long replies."

### What the 2-bit files cost in quality

![The four Mistral 5 Nano GGUF files in antirez/mistral-5-nano-gguf, all with Q8_0 dense weights. best, MXFP4 up and down experts: 51.38 GiB language model, 54.49 GiB with the image encoder; Redis log perplexity 0.398, answer tokens 0.154. balanced, MXFP4 up and Q2_K down: 42.54 and 45.66 GiB; 0.434 and 0.168. compact, Q2_K up and down, calibrated: 33.71 and 36.82 GiB; 0.571 and 0.206. smallest, IQ2_XXS up and Q2_K down, calibrated: 30.65 and 33.76 GiB; 0.606 and 0.208. A 32 GB Mac mini M6 has 29.8 GiB of RAM in total, less than the smallest file.](/assets/images/mistral5-quant-recipes.svg)

This is the most useful part of antirez's notes. Each expert has two matrices: "up" from the 768 latent to 4,096, and "down" back again. Between them the model squares the activations, so an error in the up projection gets amplified. His measurements bear that out. On 256 tokens of Redis source, Nano with Mistral's MXFP4 experts scored 0.636 log perplexity. With both matrices at two bits it scored 1.643. Restoring only the *down* matrix barely helped (1.610). Restoring only the *up* matrix brought it back to 0.701.

That's why the `balanced` file keeps up in MXFP4 and only crushes down. For the two all-2-bit files he added a calibration step: measure the four strongest directions in each expert's input, then choose the rounding that keeps errors small along them. The files are still ordinary GGUF types, and nothing extra runs at inference time. It closes about two-thirds of the gap: on the Redis sample, the IQ2 recipe goes from 0.868 to 0.606.

The `compact` and `smallest` files still score 43–52% worse than MXFP4 on code, and 34–35% worse on Mistral's own answers. His README puts it plainly: "The two-bit up projections hurt Nano more than they hurt Flash." These are the files a 32 GB Mac has to use. Perplexity on a few thousand tokens doesn't translate directly into benchmark points, and nobody has run the 2-bit files through a benchmark suite.

## 5. Due diligence before downloading

The [malicious-template attacks](/notes/2026-12-17-is-the-model-you-downloaded-safe) I wrote about last week targeted GGUF re-uploads of popular models, and this is a popular model re-uploaded by someone other than its maker. So I ran the same checks, none of which needs the 34–55 GB files: the Hugging Face API, and HTTP range reads of each file's header.

![Due-diligence checks on antirez/mistral-5-nano-gguf at commit f945e289, done without downloading the model. Uploader: antirez, Salvatore Sanfilippo, personal account since 2022, not an organisation, about 24 thousand downloads. Code on load: none, only GGUF files, a README and a licence. History: six commits within 17 minutes on 18 December, one per GGUF, unchanged since. Chat template: none in any file. Hidden bytes: none; each file is a language GGUF followed by a vision GGUF at the next 64 KiB boundary, ending exactly at its last tensor. Metadata: architecture mistral5, 1,139 language and 276 vision tensors, calibration recipe recorded. Risks: the runtime is DwarfStar, built from source, with an open security issue about an unauthenticated server without Host or Origin checks; and no file check can rule out behaviour trained into the weights.](/assets/images/mistral5-due-diligence.svg)

What I checked, against commit `f945e289`:

1. **The uploader.** `antirez` is a personal account, created in 2022, with 13 models. It's not a verified organisation. The README links to DwarfStar's GitHub repo, which is antirez's, and the repo's `docs/MODELS.md` links back to these exact files. That cross-link is the best identity check available.
2. **Anything that runs code on load.** Four GGUF files, a README, a licence and `.gitattributes`. Nothing else.
3. **The history.** Six commits in 17 minutes on 18 December: README and licence, then one GGUF per commit. Nothing since. The November attacks swapped templates in days later, so a frozen history is what I want to see.
4. **The chat template.** There isn't one, in the API or in any file's metadata. DwarfStar writes Mistral's prompt format in C, so there's nothing in the file for an attacker to edit. That's a smaller attack surface than any GGUF I've checked before.
5. **Hidden bytes.** Each file holds two GGUFs: the language model with its MTP head, then the vision encoder starting at the next 64 KiB boundary, as `MISTRAL5.md` describes. I parsed both directories in each file and computed where the last tensor ends. All four files end exactly there, to the byte.
6. **The metadata.** Architecture `mistral5`, 1,139 language tensors and 276 vision tensors in every file. The three 2-bit files record their recipe in a `mistral5.calibration` key, which matches the README.

Two risks remain, and neither is in the files:

- **The runtime.** These files are for DwarfStar. The README says "Support in other GGUF readers is untested," and llama.cpp names the architecture `nemochonk`, not `mistral5`, so I wouldn't expect it to load them. DwarfStar has no binary releases, so you build it from source, which is good. But it's a fast-moving C codebase, 25K stars and seven months old, and an [open issue](https://github.com/antirez/ds4/issues/1467) lists seven findings from a static review, including that `ds4-server` has no authentication and doesn't check `Host` or `Origin`, so any web page you visit can send requests to it. Bind it to localhost and don't leave it running.
- **The weights.** Mistral's own weights, converted. No file check can rule out behaviour trained into them, and the card says agentic workflows "should include human review for high-impact actions." Keep tool commands behind approval.

If you go the Unsloth route in section 6 instead, that file *does* carry a chat template (10 KB). I scanned it for URLs, shell commands and the usual injection phrases and found none. I didn't diff it against Mistral's reference format, because Mistral ships its format in `tekken.json` rather than as a Jinja template.

To repeat the cheapest checks:

```bash
# 1. history and file list
curl -s https://huggingface.co/api/models/antirez/mistral-5-nano-gguf/commits/main | jq -r '.[] | "\(.id[0:8]) \(.date) \(.title)"'

# 2. confirm there's no chat template
curl -s https://huggingface.co/api/models/antirez/mistral-5-nano-gguf | jq .gguf.chat_template   # null

# 3. pin the revision you checked
hf download antirez/mistral-5-nano-gguf NemoChonk-Nano-95B-A7B-Preview-Q8_0-Q2_K.gguf --revision f945e289 --local-dir gguf
```

## 6. Running it on a Mac mini M6 (32 GB)

### 6.1 Will it fit?

**No.** Not in any file antirez publishes, and not in any file that keeps the quality Mistral benchmarked.

| File | Size (with vision) | Language part | On a 32 GB M6 |
| --- | --- | --- | --- |
| `best`: MXFP4 / MXFP4 | 54.49 GiB | 51.38 GiB | streaming only, 28% of experts in memory |
| `balanced`: MXFP4 up / Q2_K down | 45.66 GiB | 42.54 GiB | streaming only, 35% |
| `compact`: Q2_K / Q2_K, calibrated | 36.82 GiB | 33.71 GiB | streaming only, 46% |
| `smallest`: IQ2_XXS up / Q2_K down, calibrated | 33.76 GiB | 30.65 GiB | streaming only, 51% |
| Unsloth `UD-IQ2_XXS`, for llama.cpp | 24.9 GiB (no vision, no MTP) | 24.9 GiB | in memory, with the GPU limit raised to ~28 GB |
| Ollama `mistral-5-nano` (q4_K_M default; nvfp4, BF16) | 53–60 GB | – | no; a 64 GB+ option |

There are two ways to run it anyway.

**Route A: DwarfStar with SSD streaming.** DwarfStar keeps the shared weights in memory and as many experts as fit in a cache. It reads the rest from the SSD when the router asks for them. It knows which experts a layer needs before running the layer's mixer, so it reads them while the GPU works on attention. During prefill it even runs the *next* layer's router early to start reads sooner.

![Estimated memory for Mistral 5 Nano on a 32 GB Mac mini M6 with DwarfStar's SSD streaming, 32K context, images off. About 8 GB always stays in memory: the 5.2 GiB of Q8_0 dense weights plus KV cache and runtime buffers, from DwarfStar's own 32K measurement. With macOS's default GPU limit of about 22 GB, 14 GB is left for the expert cache. smallest, 1.84 MB per expert, 27.4 GB of experts: 51% in memory, 13.4 GB on the SSD. compact, 2.06 MB, 30.7 GB: 46%, 16.7 GB on the SSD. balanced, 2.70 MB, 40.1 GB: 35%, 26.1 GB. best, 3.34 MB, 49.6 GB: 28%, 35.6 GB. Raising the GPU limit to 26 GB lifts these to 66, 59, 45 and 36 percent.](/assets/images/mistral5-memory-fit.svg)

The arithmetic, from the headers and DwarfStar's own numbers:

- **Always in memory: about 8 GB.** The dense weights are 5.2 GiB at Q8_0 in every file. DwarfStar's 32K run with 12,000 cached experts planned 44.78 GiB; take out the experts and about 7.4 GiB (8 GB) is left for dense weights, cache and buffers.
- **Expert cache: about 14 GB** under macOS's default GPU limit of about 22 GB, or 18 GB if you raise the limit to 26 GB.
- **Share of experts in memory:** 51% with `smallest`, 46% with `compact`, 35% with `balanced`, 28% with `best`. Raising the limit lifts these to 66, 59, 45 and 36%.

**Route B: Unsloth's smallest GGUF on llama.cpp, entirely in memory.** llama.cpp [merged Nano support](https://github.com/ggml-org/llama.cpp/pull/35028) on 17 December, and Unsloth's [`UD-IQ2_XXS`](https://huggingface.co/unsloth/NemoChonk-Nano-95B-A7B-Preview-GGUF) is 26.76 GB (24.9 GiB). From its header, Unsloth squeezes the shared weights harder than antirez (K-quants around 4–6 bits instead of Q8_0, 3.4 GB in all) and mixes IQ1_S, IQ2_XXS, IQ2_XS and IQ2_S in the experts. The MTP head and vision encoder are separate files, which you'd leave out. With an 8–16K context, it needs roughly 26 GB of GPU memory, so you must raise the limit to about 28 GB and leave macOS 4 GB. I'd expect that to work with nothing else open, and nobody has reported trying it on a 32 GB Mac. Quality is the bigger unknown: some experts are at 1.56 bits, with no calibration data published.

### 6.2 Setup

**Route A, DwarfStar.** Build from source and pin the commit you built. The `compact` file is the one I'd start with: it's 3 GiB bigger than `smallest` but scores slightly better on every one of antirez's tests, and the expert cache coverage only drops from 51% to 46%.

```bash
git clone https://github.com/antirez/ds4 && cd ds4
make metal                       # see docs/METAL.md
hf download antirez/mistral-5-nano-gguf NemoChonk-Nano-95B-A7B-Preview-Q8_0-Q2_K.gguf \
  --revision f945e289 --local-dir gguf
./ds4 --metal --ssd-streaming --ssd-streaming-cache-experts 6800 \
  -m gguf/NemoChonk-Nano-95B-A7B-Preview-Q8_0-Q2_K.gguf --ctx 16384 --think-low
```

6,800 slots × 2.06 MB is the 14 GB from section 6.1. DwarfStar's docs pick cache sizes per machine, so treat that number as a starting point and watch `memory_pressure`. Keep the GGUF on the internal SSD, not an external drive. `--think-low` is section 7's advice.

**Route B, llama.cpp.**

```bash
sudo sysctl iogpu.wired_limit_mb=28672   # let the GPU use 28 GB; resets on reboot
llama-cli --version                       # needs a build with #35028 (17 Dec) or newer
hf download unsloth/NemoChonk-Nano-95B-A7B-Preview-GGUF \
  NemoChonk-Nano-95B-A7B-Preview-UD-IQ2_XXS.gguf --local-dir .
llama-server -m NemoChonk-Nano-95B-A7B-Preview-UD-IQ2_XXS.gguf --jinja -ngl 99 -fa on \
  -c 16384 -np 1 --temp 1.0 --top-p 1.0 --min-p 0.05 --port 8080
```

Older llama.cpp builds fail with "unknown model architecture: 'nemochonk'". MLX support in mlx-lm is still an [open pull request](https://github.com/ml-explore/mlx-lm/pull/2203).

**Ollama** has an official [`mistral-5-nano`](https://ollama.com/library/mistral-5-nano) entry, but it doesn't help on 32 GB: the default `q4_K_M` tag is 53 GB, the MLX `nvfp4` tag 54 GB and the BF16 tags 59–60 GB. There's no 2-bit tag, and Ollama doesn't stream experts. On a 64 GB or larger Mac it's the easiest route of all, `ollama run mistral-5-nano`, with Mistral's own sampling (min-p 0.005) preset. The tags list text input only, although the readme mentions images.

## 7. Speed, context and the cost of thinking

![Illustrative decode ceilings for Mistral 5 Nano on a Mac mini M6 at 170 GB/s, against the share of expert reads served from memory, no MTP and no overlap of reads with compute. About 4.6 GB per token is always read from memory; routed experts add 0.52 GB per token for the smallest file and 0.94 GB for MXFP4. Smallest file on a 6 GB/s SSD: 14 tok/s at a 51 percent hit rate (uniform routing with the cache that fits), 21 at 80 percent, 26 at 90 percent, 33 all in memory. Best MXFP4 file on a 6 GB/s SSD: 7 at 28 percent, 16 at 80, 21 at 90, 31 all in memory. Smallest file on the 256 GB model's 3.2 GB/s SSD: 9 at 51 percent, 18 at 80, 24 at 90. References: Inkling 2 Mini, which fits in memory, 33 tok/s in one M6 run; Ternary Bonsai 2.5 through Ollama, about 10 tok/s estimated.](/assets/images/mistral5-hitrate-speed.svg)

**Measured on bigger Macs first.** With the whole model in memory, DwarfStar decodes the MXFP4 file at **69.5 tok/s** on a 128 GB M5 Max, and 83.3 with MTP. Prompts read at about 1,100 tok/s. Community runs: 58.4 tok/s and 893 tok/s prefill on a 128 GB M4 Max through the MLX pull request, using 51–52 GB; 28 tok/s (34 with MTP) on a 128 GB M3 Max through llama.cpp; about 105 on an M5 Ultra. A 7B-active model is quick wherever it fits.

**The M6's ceiling, if it all fit.** DwarfStar counts 5.53 GB of weights per token with MXFP4 experts: 4.6 GB of shared weights (the 856 MB output matrix alone is a sixth of that) and 0.94 GB of routed experts. At the M6's 170 GB/s, that's about **31 tok/s**, or 33 with the 2-bit experts. For Unsloth's file the shared part is smaller, 3.4 GB per token in all, so about **49 tok/s**. Real runs land at 60–70% of these ceilings, which puts Route B near **30 tok/s** (my estimate).

**With streaming, it depends on the hit rate.** Every expert the router picks that isn't in memory comes off the SSD at about 6 GB/s, 28 times slower than memory. If routing were uniform, the `smallest` file with 51% of its experts cached would cap out at about **14 tok/s**, `compact` at 12, and `best` at 7. On a 256 GB M6, whose SSD reads at about 3.2 GB/s, knock off a third. Real routing is skewed, and DwarfStar reads ahead, so real numbers should land above those dots.

The one measurement that pins it down comes from antirez simulating a smaller Mac on his 128 GB M5 Max. He kept 12,000 MXFP4 experts in memory, 81% of the pool, and streamed the rest:

| Nano, M5 Max, 32K context | Memory | 256-token prefill | Decode | 2,048-token prefill | Decode |
| --- | --- | --- | --- | --- | --- |
| MXFP4, all in memory | 52.96 GiB | 773 tok/s | 55.3 tok/s | 1,250 tok/s | 52.6 tok/s |
| MXFP4, 12,000 experts cached | 44.78 GiB | **82** | **40.4** | **429** | **40.0** |

Decode lost about a quarter. **Prefill lost 90% on a short prompt** and two-thirds on a longer one, because a prompt routes to most of the pool and every miss is a disk read. Later optimisations raised the streamed numbers to 49.4 tok/s decode and 614 tok/s prefill at 2,048 tokens.

The M6 has a third of the M5 Max's bandwidth and, with `compact`, about half the expert pool in memory, against 81% in that test. My estimate: **12–25 tok/s decode** through Route A, depending on the task and how warm the cache is, and **prompt reading in the tens of tok/s for short prompts and the low hundreds for long ones**. A coding agent that sends an 8K-token first prompt would wait about a minute before the first token. Follow-up turns are cheaper, since DwarfStar keeps the cache warm and only new tokens are read.

**Context is cheap, but not free here.** At 8 KiB per token, the KV cache barely registers: 256 MiB at 32K. But on a 32 GB machine, every buffer competes with the expert cache. I'd stay at 16K for interactive use.

**Thinking multiplies everything.** Nano reasons by default at high, and can't be fully switched off. At 15–20 tok/s, 2,000 reasoning tokens is about two minutes before the answer starts. Use `--think-low` (or `reasoning_effort: "low"`) for anything routine, and keep max for problems that need it. Artificial Analysis's scores are at max, so the model you run at low won't score what the card says.

## 8. Caveats

- **It's a preview.** Mistral says improvements are coming, its staff point to the "final release" for fixes, and nothing says the final weights will match these.
- **It doesn't fit a 32 GB Mac.** Every route either streams from the SSD or squeezes experts to 1.5–2 bits and leaves macOS 4 GB.
- **Nobody has measured it on a 32 GB Mac.** My M6 figures are arithmetic, anchored on antirez's M5 Max measurements. I found no 32 or 48 GB run at all.
- **The 2-bit files lose real quality.** Log perplexity on code is 43–52% worse than Mistral's MXFP4, and no benchmark has been run on them.
- **Benchmarks are at max effort.** At low effort, which is what you'd use on a slow machine, expect less.
- **Language mixing, over-refusal and reasoning that won't turn off**, all reported by users and acknowledged by Mistral in part.
- **Runtime fragmentation.** antirez's files work only in DwarfStar, Unsloth's only in a recent llama.cpp, mlx-lm support isn't merged, and Ollama's smallest tag is 53 GB. DwarfStar's server has open security findings.
- **The licence.** Not Apache any more. Fine for personal use; read it if you're a company over $1B in revenue or you'd serve it to others.

## 9. Should you run it?

**On a 32 GB Mac mini M6: as an experiment, yes; as your daily model, not yet.**

On paper, Nano is the strongest model in this series. Its Intelligence Index of 35.7 is 11 points above Qwen4-35B-A3B's and ahead of Inkling 2 Small's, a model six times its size. The agentic scores are where it pulls furthest ahead. And with 6.7B active parameters and a tiny KV cache, it's fast wherever it fits: 55–70 tok/s on a 128 GB M5 Max.

But it doesn't fit here. On the M6 you choose between:

1. **DwarfStar streaming `compact`**: Mistral's full model structure, antirez's best-measured 2-bit recipe, an estimated 12–25 tok/s and slow first prompts. The honest way to try it.
2. **Unsloth's `UD-IQ2_XXS`** fully in memory: maybe 30 tok/s, but with some experts at 1.56 bits, no calibration data, and a machine with nothing to spare.

Neither is clearly better than what already runs well on this machine. Gemma 4 26B-A4B and Nemotron 3.5 Lightning do 45–60 tok/s and read prompts ten times faster. Qwen4-35B-A3B scores lower but fits.

**Where Nano makes sense:**

1. **64 GB Macs.** antirez's `balanced` file (45.66 GiB) fits with room for context, keeps the up projections in MXFP4, and loses little quality. Ollama's 53 GB `q4_K_M` tag fits too, more tightly. This is the machine I'd buy for it. A Mac mini M4 Pro with 64 GB reportedly runs a 2-bit MLX build at about 36 tok/s ([felloai.com](https://felloai.com/mistral-5/), a secondary source that says it measured this itself).
2. **96–128 GB machines**, where `best` fits whole: Mac Studio, M5 Max laptops, DGX Spark, Strix Halo.
3. **Agent work where quality per token matters more than tokens per second.** That's what the benchmarks reward, and what slow decode punishes least.

If you do run it on 32 GB:

- **Start with DwarfStar and `compact`**, built from source at a pinned commit, on the internal SSD. Keep `ds4-server` on localhost and stopped when you aren't using it.
- **Use `--think-low`** unless the task needs more, and cap output tokens.
- **Keep min-p at 0.05**, DwarfStar's default, if you see stray words in other languages.
- **Keep tool commands behind approval**, as for every agent model in this series.
- **Wait for the final release** before building anything on it.

This is also the first real test of the streaming question from the [Magnitude note](/notes/2026-12-13-magnitude-moe-expert-streaming-ssd-32gb-mac). Nano's expert pool at 2 bits is about 1.1 times the memory the M6's GPU gets, roughly where that note expected streaming to work, and DwarfStar is the most carefully measured streaming engine I've seen. It's the run I most want to do once I have the M6 on my desk.

### The series so far, on one machine

| Lab | Model | Memory on M6 | Decode on M6 | Strength |
| --- | --- | --- | --- | --- |
| 1 | Qwen4-35B-A3B | ~23 GB with table on SSD | ~25–40 tok/s (my estimate) | Agentic coding, 1M context |
| 2 | Nemotron 3.5 Lightning | 18.7 GB peak | 45–61 tok/s (community) | Speed, cheap long context |
| 3 | Gemma 4 26B-A4B | 14.3 GB peak | 48–52 tok/s (community) | Balance, vision, licence |
| 3 | Gemma 4 31B | ~20 GB at 32K | ~8 tok/s (community) | Quality, too slow here |
| 4 | Laguna XS 2.1 | ~20 GB at 32K (IQ4_XS) | ~50–65 tok/s (my estimate) | Repo-level coding, few bytes per token |
| 5 | Inkling 2 Mini | ~20 GB at 32K; 22–23 GB measured peaks elsewhere | 33 tok/s (one community run) | Benchmarks, tool use, vision; native 4-bit |
| 6 | Ternary Bonsai 2.5 27B | ~11.6 GB at 32K (11 GiB measured at 50K on my M5) | ~10 tok/s Ollama, 15–20 fork (my estimates); 9–13.5 on my M5 | Smallest 27B; fits 8 GB GPUs and 16 GB Macs; tool calling |
| 7 | **Mistral 5 Nano** | **doesn't fit; ~22 GB with half the experts streamed from SSD, or ~26 GB for Unsloth's IQ2_XXS** | **~12–25 tok/s streamed; ~30 for IQ2_XXS in memory (my estimates)** | **Highest Intelligence Index in the series; agentic work; tiny KV cache** |

## References

- Mistral: [Mistral 5 announcement](https://mistral.ai/news/mistral-5), [model card, `params.json` and licence](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview), [vLLM fork](https://github.com/mistral/Mistral5-NemoChonk-Preview), [Mistral Small 4](https://mistral.ai/news/mistral-small-4/), [Mistral Large 4 open weights](https://mistral.ai/news/mistral-large-4-oss/), [Mistral and NVIDIA partnership](https://mistral.ai/news/mistral-ai-and-nvidia-partner-to-accelerate-open-frontier-models)
- NVIDIA: [Nemotron Coalition launch](https://nvidianews.nvidia.com/news/nvidia-launches-nemotron-coalition-of-leading-global-ai-labs-to-advance-open-frontier-models), 16 March 2026
- antirez: [mistral-5-nano-gguf](https://huggingface.co/antirez/mistral-5-nano-gguf), [DwarfStar (ds4)](https://github.com/antirez/ds4), [`docs/MODELS.md`](https://github.com/antirez/ds4/blob/main/docs/MODELS.md), [`docs/MISTRAL5.md`](https://github.com/antirez/ds4/blob/main/docs/MISTRAL5.md), [`docs/SSD_STREAMING.md`](https://github.com/antirez/ds4/blob/main/docs/SSD_STREAMING.md), [issue #1467, security review](https://github.com/antirez/ds4/issues/1467)
- Artificial Analysis: [Mistral 5 Flash and Nano](https://artificialanalysis.ai/articles/mistral-5-flash-and-nano)
- llama.cpp: [#35028 NemoChonk support](https://github.com/ggml-org/llama.cpp/pull/35028), [#35052 MTP](https://github.com/ggml-org/llama.cpp/pull/35052); mlx-lm: [#2203](https://github.com/ml-explore/mlx-lm/pull/2203)
- [Unsloth NemoChonk-Nano GGUFs](https://huggingface.co/unsloth/NemoChonk-Nano-95B-A7B-Preview-GGUF)
- [Ollama: mistral-5-nano](https://ollama.com/library/mistral-5-nano)
- Community: [Hugging Face discussions](https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview/discussions) (#23, #25, #29, #30, #36, #53, #55, #57, #58), [Hacker News thread](https://news.ycombinator.com/item?id=50940325), [doesitrunlocal.com](https://doesitrunlocal.com/models/mistralai-nemochonk-nano-95b-a7b-preview/), [felloai.com on Mistral 5](https://felloai.com/mistral-5/)
- Related notes: [Magnitude and expert streaming on a 32 GB Mac](/notes/2026-12-13-magnitude-moe-expert-streaming-ssd-32gb-mac), [Is the model you downloaded safe?](/notes/2026-12-17-is-the-model-you-downloaded-safe), [Ternary Bonsai 2.5 lab](/notes/2026-12-18-ternary-bonsai-25-27b-mac-mini-m6), [Inkling 2 Mini lab](/notes/2026-12-07-inkling-2-mini-looped-moe-mac-mini-m6), [Qwen 4 lab](/notes/2026-12-04-qwen4-35b-a3b-features-benchmarks-local-setup), [Dense vs MoE Models](/notes/2026-09-17-dense-vs-moe-local-llms-macos), [Benchmarking Local LLMs on Apple Silicon](/notes/2026-09-18-benchmarking-local-llms-apple-silicon)
