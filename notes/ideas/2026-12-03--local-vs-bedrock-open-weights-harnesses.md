---
title: "Idea: local vs Bedrock for open-weights models, driven by coding harnesses"
date: 2026-12-03
series: ai-engineer-with-claude
status: idea
---

# Local vs Bedrock for open-weights models, through a coding harness

Compare hosting an open-weights model **locally** with hosting it on **AWS Bedrock**, then
driving each through an agent harness (OpenCode, Claude Code, pi-agent). Cover cost,
performance and efficiency, measured on the same tasks rather than taken from pricing pages.

Models, one per type:

- **Amazon Ergo**: frontier-size MoE, newly released, cloud-only in practice.
- **A Qwen MoE**: mid-size, can go either way.
- **A quantized Gemma 4**: small, clearly local.

## Why it's worth writing

- **No existing post covers it.** Neighbouring posts cover local runners, choosing a local
  model, Apple Silicon benchmarks, dense vs MoE, and the June post arguing local inference is
  the only escape hatch. None runs the same agentic task through different hosting and
  different harnesses and measures it.
- **Ergo makes the point by itself.** Being open-weights doesn't make it runnable locally.
- **Harness overhead is the hidden cost.** The memory post measured Claude Code's median
  opening context at 62,383 tokens before any work starts. On Bedrock, caching makes that
  cheap: Ergo charges $0.03 per million cached input tokens. On a local Mac, a cold 62K-token
  prompt can take tens of seconds to minutes to process each time the cache is lost. That
  could decide the whole comparison.

## Amazon Ergo facts (checked 2026-12-03)

Sources: Hugging Face `Amazon-FMR/Ergo` model card and config, the vLLM recipe, and the Amazon
announcement (dated 1 Dec 2026, which has no hardware details).

- **Architecture:** 1.1T-parameter MoE, 55B active per token. 64 layers, 256 routed experts
  (8 active per token) plus 1 shared expert. GQA attention with 8 KV heads, and a sliding
  window on 3 of every 4 layers.
- **Context:** 1M tokens; recommended `max_tokens` is up to 128K.
- **Official weights:** MXFP4 626 GB, MXFP8 1.17 TB, BF16 2.22 TB. The license is "other";
  read it before testing.
- **`Ergo-dspark` (6 GB):** a speculative-decoding draft model only, not usable on its own.
- **Serving:** vLLM and SGLang supported from day one. The vLLM recipe presets are 8× H200,
  8× B300, or 2–4 GB300/GB200 NVL4 trays.
- **Bedrock:** $1 per million input tokens, $0.03 per million cached input, $3 per million
  output. Amazon claims 400+ output tok/s and zero data retention.
- **Amazon's own task numbers:** 14.3 minutes and $1.41 per task on its internal AI SWE
  benchmark.
- **Community GGUFs:**
  - `ggml-org/Ergo-GGUF`, MXFP4, 622 GB. Needs llama.cpp PR #33485.
  - `Firworks/Ergo-IQ2_S-GGUF`, 361 GB. Not yet runtime-tested.
  - `antirez/ergo-gguf`, IQ2_XXS/Q2_K, 368 GB, for the DwarfStar backend.
  - `magnitudedev/Ergo-GGUF`, 599 GB. Does not run in llama.cpp.
- **Lowest local spec (my estimate):** about 512 GB of unified memory or RAM, running a 2-bit
  build, at roughly 5–15 tok/s. Running MXFP4 needs 768 GB to 1 TB.
- **KV cache (rough estimate):** about 8 GB at 128K context and about 64 GB at 1M.

## Proposed shape

- **Tasks:** a fixed suite of 5–10 small coding tasks, each with tests to verify the result.
- **Combinations:** only the ones people would actually use, not the full 3 × 3 × 3 grid.
- **Measured per combination:**
  - cost per finished task;
  - time to first token, output tok/s and total time;
  - pass rate;
  - tokens per task;
  - share of each request that is harness overhead (system prompt, tools, skills);
  - how much prompt caching saves on each side.
- **Closing chart:** at how many tasks per day local hardware pays for itself compared with
  Bedrock.

## Risks

- **Scope creep** into a spreadsheet; keep the number of combinations small.
- **Pricing pages are not data.** Cost per finished task is the number that matters.
- **Claude Code expects Claude models.** Running Qwen, Gemma or Ergo through it needs a
  gateway such as LiteLLM, and tool calls may break. That's a finding worth reporting.
  OpenCode and pi-agent take other models more natively.

## Open questions before starting

1. What local hardware is available (chip and RAM)? That decides whether the local side is
   Gemma 4 only or includes a Qwen MoE.
2. Is there a **personal** AWS account with Bedrock enabled? Don't use the company account
   for a personal blog test.
3. Which of these models does Bedrock actually host, in which region? Qwen and Gemma 4
   availability is unverified.
4. Which Qwen MoE and which Gemma 4 size and quantization?
