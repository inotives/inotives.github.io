---
title: "How to Read an Open-Source LLM Listing and Choose a Local Model"
date: 2026-08-08
series: llm-model-labs
series_order: 0
tags: [llm, local-ai, ollama, hugging-face, beginner-guide]
summary: "Parameter counts, quantization labels, context windows, and model formats can make a local LLM listing look harder than it is. This beginner guide explains what each term means, shows the arithmetic behind memory and speed, and gives a practical process for choosing a model that fits your hardware and job."
---

# How to Read an Open-Source LLM Listing and Choose a Local Model

Open Hugging Face or Ollama for the first time and a model name can look like this:

```text
Example-Model-8B-Instruct-GGUF Q4_K_M, 128K context
```

That one line contains several decisions: what the model was trained to do, how much memory it may need, how much of your prompt it can see, and which local runners can load it.

You do not need to memorize every acronym. You need to know which labels affect your use case and your machine, and you need three pieces of arithmetic:

```text
weight memory  ≈ parameters × bits per weight ÷ 8
context memory ≈ tokens × KV cache bytes per token
max speed      ≈ memory bandwidth ÷ bytes read per token
```

The rest of this guide explains where those formulas come from and how to use them.

## First: what an LLM is

An LLM, or large language model, predicts the next token in a sequence. A token is a small piece of text. It may be a word, part of a word, punctuation, or a code fragment.

![An LLM is a next-token predictor, run in a loop. The prompt 'SELECT name FROM users WHERE' is split into five tokens and fed to the model. The model scores every possible next token; in this illustrative example ' id' scores 0.38, ' email' 0.21, ' created' 0.14, ' name' 0.09, ' age' 0.06, and everything else 0.12. The runner picks one, appends it, and repeats: WHERE id, WHERE id =, WHERE id = 42, until a stop token.](/assets/images/llm-choose-next-token.svg)

The model has learned patterns from a large training corpus. When you ask it to explain SQL, summarize a document, or write Python, it turns your input into tokens, scores every token in its vocabulary, picks one, appends it, and repeats. A 500-token answer is 500 trips through that loop.

That loop explains three things that matter later:

- **Speed** is measured in tokens per second, because each token is one full pass through the model.
- **Memory** has to hold the whole model, because every pass touches the weights.
- **Fluency is not truth.** The model picks a likely continuation, not a verified fact. A confident wrong answer is just a high-probability wrong token.

An LLM is not a database of exact facts, a search engine, or a reliable calculator. It can be very useful for language and pattern work. Give it tools, retrieval, tests, and explicit data when correctness matters.

For local use, think of the model as one component of four:

![Four nested boxes. The outer harness holds tools, file access, tests, policy, retries and the completion contract, for example Claude Code, OpenCode or your own script. Inside it, the context holds the system prompt, history, retrieved docs, tool results and your prompt, measured in tokens. Inside that, the runner loads weights into VRAM or unified memory, tokenizes, schedules and holds the KV cache, for example Ollama, llama.cpp, LM Studio, MLX or vLLM. At the core, the model weights file, such as gemma-4-e4b-it Q4_0 at about 4.5 GB, predicts the next token.](/assets/images/llm-choose-stack.svg)

```text
model:       generates text or structured output
runner:      loads the model and uses your CPU, GPU, or unified memory
context:     the prompt, documents, tool results, and recent messages it sees
harness:     the tools, policy, tests, and workflow around the model
```

Ollama is mainly a local runner and model distribution experience. Hugging Face is a large hub for model weights, model cards, datasets, and libraries. You may find the same model family in both places, packaged for different runtimes.

When a local setup disappoints, it is worth asking which layer is at fault. A model that "forgets" the file you showed it is often a context problem. A model that is slow is often a memory or runner problem. A model that edits the wrong file is usually a harness problem. Only some failures are fixed by downloading a bigger model.

## Read the model name from left to right

Take this example again:

```text
Example-Model-8B-Instruct-GGUF Q4_K_M, 128K context
```

![The listing Example-Model-8B-Instruct-GGUF Q4_K_M, 128K context split into six coloured parts, each linked to a card. Family: who made it; read its card and licence; can I use it? Parameters: about 8 billion weights; drives memory use and capability; will it fit? Tuning: Instruct means trained to follow requests; will it chat? File format: GGUF must match your runner; will it load? Quantization: Q4_K_M is about 4-bit, about a third of 16-bit size; how much quality? Context window: maximum tokens per call, a ceiling where every token costs memory; how much to send?](/assets/images/llm-choose-name-anatomy.svg)

| Label | Plain meaning | Why you care |
|---|---|---|
| `Example-Model` | The model family and release | Check its model card, license, language support, and intended use. |
| `8B` | Roughly eight billion parameters | Larger models usually need more memory and may handle harder work better. |
| `Instruct` | Tuned to follow requests and chat | Choose this for a local assistant, coding helper, or agent role. |
| `GGUF` | A file format used by local inference tooling | Choose a format your runner supports. |
| `Q4_K_M` | A particular low-precision quantized copy | It trades some quality for far lower memory use. |
| `128K context` | Maximum tokens the model can consider at once | It sets an upper bound on prompt, retrieved text, tool output, and generated reply together. |

The exact suffixes vary by publisher. Treat the model card and the runner's download page as the source of truth, especially for supported context length and hardware requirements.

Ollama hides much of the name behind a tag. `ollama pull gemma4:e4b` picks a default quantization for you, usually a 4-bit one. The tag page on ollama.com lists the other variants, such as `-q8_0` or `-fp16`, with their download sizes. On Hugging Face, the quantization usually sits in the filename, for example `model-Q4_K_M.gguf`, and one repository often holds a dozen variants side by side. You download one file, not the repository.

## Parameters: the model's learned capacity

Parameters are the learned numerical weights inside the model. They are not settings you can edit one at a time. A model with `8B` in its name has roughly eight billion of them.

More parameters often help a model handle harder instructions, code, reasoning, languages, and edge cases. They also increase memory use and slow generation.

Do not treat parameter count as a quality score. A newer 8B instruct model can be more useful than an older 13B model for your task. Training data, architecture, instruction tuning, language coverage, and the prompt format all matter.

A useful local rule of thumb:

```text
Small models  (1B–4B):    quick classification, extraction, short summaries, simple chat
Medium models (7B–14B):   general assistant work, code help, document questions
Large models  (24B–70B):  harder coding, longer reasoning, more demanding agent roles
```

Start with the smallest model that passes your own tasks. A local model that answers in a few seconds is often more useful than a larger one that barely fits and makes every iteration painful.

### Dense models and mixture of experts

Some names carry two numbers, such as `26B-A4B` or `35B-A3B`. These are mixture-of-experts (MoE) models.

![Two panels. Left, a dense model such as a 31B: every token passes through every weight, so memory is about 31B times bits and speed is set by reading 31B parameters per token. Right, a mixture-of-experts model such as 26B-A4B: a router sends each token to a few experts, highlighted in green, while the rest stay idle. Memory is about 26B times bits, but only about 4B parameters are read per token.](/assets/images/llm-choose-moe.svg)

A dense model sends every token through every weight. An MoE model splits most of its layers into many "experts" and uses a small router to send each token to just a few of them. The first number is how many parameters you have to store. The `A` number is how many are active, that is, read for each token.

That split matters because memory and speed follow different numbers:

```text
Memory:  follows total parameters   (26B-A4B needs about as much RAM as a 26B dense model)
Speed:   follows active parameters  (26B-A4B generates at roughly the pace of a 4B model)
```

In my [Gemma 4 lab on a 32 GB Mac mini M6](/notes/2026-12-05-gemma-4-26b-a4b-31b-features-benchmarks-mac-mini-m6), the 26B-A4B MoE ran at about 49 tokens per second in 14 GB, while the dense 31B was stronger but managed about 8 tokens per second. If you have enough memory but your machine feels slow, an MoE model is often the best trade. [Dense vs MoE Models: Choosing a Local LLM for macOS](/notes/2026-09-17-dense-vs-moe-local-llms-macos) covers the architecture and the measurements in depth.

The `E` in names such as Gemma 4 `E4B` is a different idea: "effective" parameters. Part of those models' parameters are per-layer embeddings: cheap table lookups rather than full layers. The model computes like a 4B-class model, while the file counts closer to 8B. Read the model card when you see an unfamiliar letter.

### Why bigger models type slower

Every generated token requires the runner to read every active weight from memory once. On most local hardware, that read, not the arithmetic, is the bottleneck. So the ceiling on generation speed is easy to estimate:

![Formula: max tokens per second is approximately memory bandwidth in GB/s divided by bytes read per token, roughly the model size in GB. Bars for four machines. M4 Mac mini at 120 GB/s: 24 tok/s for an 8B Q4_K_M model of 4.9 GB, 6 tok/s for a 32B Q4_K_M model of 19.6 GB. M4 Pro at 273 GB/s: 56 and 14. M4 Max at 546 GB/s: 111 and 28. RTX 4090 at 1008 GB/s: 206 and 51. These are theoretical ceilings for dense models; real speed usually lands at 50 to 80 percent.](/assets/images/llm-choose-speed.svg)

Two consequences follow:

- **Quantization speeds models up**, not only shrinks them. A 4-bit file has fewer bytes to read per token than an 8-bit file.
- **Memory bandwidth matters more than core count** for chat speed. That is why Apple's Pro and Max chips, and discrete GPUs, feel much faster with the same model.

There is a second phase: before the first token appears, the runner processes your whole prompt ("prompt processing" or "prefill"). That phase is compute-bound rather than bandwidth-bound, and it is why a long pasted document can take several seconds before anything appears, even on a machine that then generates quickly. Runners report the two speeds separately; `ollama run --verbose` prints both.

As a rough feel for reading speed: around 10 tokens per second feels slow but usable for chat, 20 to 30 feels comfortable, and agent loops that generate and re-read many times benefit from much more.

## Quantization: making the model smaller

Models store their weights as numbers. Full precision uses many bits for each number. Quantization stores those numbers with fewer bits, by rounding each weight to the nearest of a small set of allowed values.

![Left panel, one weight at three precisions. The true value 0.7823 is stored as 0.7822 at 16-bit with 65,536 levels, as 0.7804 at 8-bit with 256 levels, and as 0.8000 at 4-bit with only 16 levels, shown as a coarse number line. Right panel, weight file size for an 8B model by llama.cpp quantization type: F16 16.0 GB, Q8_0 8.5 GB, Q6_K 6.6 GB, Q5_K_M 5.7 GB, Q4_K_M 4.9 GB, Q4_0 4.5 GB, Q3_K_M 3.9 GB and Q2_K 3.0 GB. Q5 to Q4_K_M is the usual sweet spot; below Q4, code and JSON break first.](/assets/images/llm-choose-quantization.svg)

The practical result is lower memory use:

```text
fp16 or bf16: higher precision, roughly 2 bytes per parameter for the weights
8-bit:        about half that weight memory
4-bit:        about one quarter of fp16 weight memory, plus small per-block overhead
```

For an 8B model, fp16 weights alone are roughly 16 GB before runtime overhead. A 4-bit copy is roughly 4.5 to 5 GB before context memory and the runner's own needs.

### How a 4-bit model still works

Sixteen levels per weight sounds far too coarse, so why does a 4-bit model still write sensible text? Two reasons.

First, quantization works in small blocks, typically 32 or 256 weights. Each block stores its own scale (and sometimes an offset) at higher precision, so the 16 levels are spread across the range that block actually uses, not across all possible values. That is why a "4-bit" file uses about 4.5 to 4.9 bits per weight once the scales are counted.

Second, models have a lot of redundancy. Small rounding errors in individual weights mostly average out across billions of them. The damage shows up at the edges: exact syntax, long chains of reasoning, rare languages, and strict output formats such as JSON or tool calls.

### Reading quantization labels

You will mostly see llama.cpp's GGUF labels:

| Label | Bits per weight | Notes |
|---|---:|---|
| `F16` / `BF16` | 16 | Original precision. Reference quality, largest file. |
| `Q8_0` | ~8.5 | Close to the original for most tasks. Good if it fits. |
| `Q6_K` | ~6.6 | Very small quality loss. |
| `Q5_K_M` | ~5.7 | A strong balance when you have some spare memory. |
| `Q4_K_M` | ~4.9 | The most common default. Good balance for most machines. |
| `Q4_0` | ~4.5 | Older, simpler 4-bit recipe. Fast on many backends. |
| `Q3_K_M` | ~3.9 | Noticeable degradation, especially for code. |
| `Q2_K` | ~3.0 | Last resort to make a large model fit at all. |

The number usually signals the approximate bits per weight. The `K` means a "k-quant", llama.cpp's block-wise recipe with nested scales. The trailing `S`, `M`, or `L` means small, medium, or large: how many of the most sensitive tensors are kept at higher precision. `_M` is the usual default. You may also see `IQ` labels (importance-matrix quants, tuned with sample data) and, for Apple's MLX runner, folders named `4bit` or `8bit`.

Some publishers also ship **QAT** (quantization-aware training) checkpoints. These are trained knowing they will be quantized, so a QAT 4-bit file usually loses less quality than rounding a finished model to 4-bit. Google released QAT checkpoints for Gemma 4; if a publisher offers one at the size you need, prefer it.

Do not assume every `Q4` file behaves identically. Compare variants from the same publisher first, then test the one that fits. Hugging Face describes quantization as lowering weight precision to reduce memory requirements while trying to preserve accuracy. That is the right mental model: quantization is a resource trade-off, not a free upgrade.

A practical rule: **a larger model at Q4 usually beats a smaller model at Q8 of the same file size**. If you can fit either a 14B at Q4_K_M or an 8B at Q8_0 (both around 8.5 GB), try the 14B first. Below Q4 that rule starts to break.

### Will it fit? A quick lookup

Apply the formula `parameters × bits per weight ÷ 8` and you get this grid:

![Grid of approximate weight sizes, weights only, by parameter count and quantization. At Q4_K_M: 1B 0.6 GB, 3B 1.8, 4B 2.4, 8B 4.9, 14B 8.6, 27B 16.5, 32B 19.6, 70B 42.8. At Q5_K_M: 0.7, 2.1, 2.8, 5.7, 10.0, 19.2, 22.8, 49.8. At Q8_0: 1.1, 3.2, 4.2, 8.5, 14.9, 28.7, 34.0, 74.4. At F16: 2.0, 6.0, 8.0, 16.0, 28.0, 54.0, 64.0, 140.0. Green cells up to 6 GB suit a 16 GB machine, yellow up to 14 GB need 24 to 32 GB, orange up to 40 GB need 48 to 64 GB, red needs 96 GB or more.](/assets/images/llm-choose-size-grid.svg)

Remember that this is the file, not the whole job. The next section shows what else competes for the same memory.

## Worked example: Gemma 4 E4B on a 16 GB laptop

Here is how those labels turn into a local-machine decision.

Gemma 4 E4B is a small, efficient member of Google's Gemma 4 family. Its model card describes 4.5 billion effective parameters, or about 8 billion when its per-layer embeddings are counted. It supports text, image, and audio input, with a maximum 128K-token context window.

Google lists these approximate memory requirements for the model at three precisions:

| Gemma 4 E4B copy | Approximate model memory | What it means on a laptop |
|---|---:|---|
| BF16 / 16-bit | 17.9 GB | The weights alone exceed a 16 GB machine. |
| SFP8 / 8-bit | 8.9 GB | May load on a 16 GB unified-memory machine, but leaves little room for normal work. |
| Q4_0 / 4-bit | 4.5 GB | A practical starting point for a 16 GB machine. |

Those figures are for the model copy, not the full local setup. A laptop also needs memory for the operating system, Ollama or another runner, the context cache, your editor, browser tabs, terminal, and any tools the agent calls.

![Stacked bars of unified memory for Gemma 4 E4B. 16 GB machine with Q4_0 and 8K to 16K context: OS and apps 6 GB, weights 4.5, runner and KV cache 2.5, about 3 GB free; works, tight but realistic. 24 GB with Q4_0 and 32K context: 6, 4.5, 4, and 9.5 free; comfortable for coding tools. 32 GB with SFP8 and 32K context: 6, 8.9, 4, and 13.1 free; room for 8-bit quality. 16 GB with BF16: OS and apps 6 plus weights 17.9 run past the 16 GB line by 7.9 GB before any context; weights alone exceed RAM.](/assets/images/llm-choose-memory-budget.svg)

The numbers are estimates, not a reservation guarantee. They vary with the operating system, runner, context setting, image or audio input, and what else is open. The picture still gives the right conclusion: 16 GB is a realistic minimum for Gemma 4 E4B at a 4-bit quantization with a modest context. It is a tight working setup, not a reason to load the largest variant and open a 128K-token prompt.

With 24 GB or 32 GB of unified memory, the same Q4 model has room for more context and normal developer tools. An 8-bit copy needs more care. The 16-bit copy does not fit on a 16 GB machine because the weights alone use more memory than the machine has.

Two hardware notes:

- **Apple Silicon** shares one pool of unified memory between CPU and GPU, which is why a 32 GB Mac can run models that would need an expensive GPU on a PC. macOS does not let the GPU use all of it by default; plan on roughly two thirds to three quarters of total memory being available to the model.
- **Discrete GPUs** have their own VRAM. Make the calculation with VRAM first. System RAM can hold other applications, but a model that spills substantially out of VRAM onto the CPU may run several times more slowly. A Q4 copy can fit inside an 8 GB GPU budget, yet long context still consumes VRAM. Leave headroom instead of treating the file size as the whole requirement.

After loading a model, check what actually happened. `ollama ps` lists each loaded model with its size in memory and where it runs, for example `100% GPU` or a split such as `30%/70% CPU/GPU`. Any CPU share on a GPU machine is a sign to pick a smaller quantization or shorter context.

## Context window: the model's working desk

The context window is the maximum number of tokens the model can access in one request. It includes more than your latest question:

![A single bar representing an illustrative 32K-token window in an agent turn. System prompt 1.5K, tool definitions 3K, chat history 8K, retrieved docs 9K, tool results 5K, your prompt 0.5K, and 5K reserved for the answer. Your prompt is the smallest slice. When the window is full, the harness trims or summarises old history, or the runner truncates, and the model silently loses information.](/assets/images/llm-choose-context-window.svg)

```text
system instructions
+ tool definitions
+ chat history
+ retrieved documents
+ tool results
+ your prompt
+ the model's generated answer
= total context
```

In chat, your prompt is most of the window. In agent work it is the smallest part: tool schemas, file contents, and command output fill the rest. That is why agents need far more context than chat, and why an agent harness built for cloud models may not fit a local model's comfortable context size.

### Why long context costs memory: the KV cache

An advertised 128K context does not mean every local setup should use 128K. To avoid recomputing the whole prompt for every new token, the runner keeps a key and a value vector for every token, in every layer. That store is the **KV cache**, and it grows linearly with the number of tokens.

![Formula: 2 for keys and values, times 32 layers, times 8 KV heads, times 128 dimensions, times 2 bytes, equals 128 KiB per token for a Llama 3.1 8B style model with a 16-bit cache. Bars: 4K tokens 0.5 GiB, 8K 1 GiB, 16K 2 GiB, 32K 4 GiB, 64K 8 GiB, 128K 16 GiB. A dashed line marks the Q4_K_M weights at about 4.9 GB: from about 40K tokens the cache is bigger than the model itself.](/assets/images/llm-choose-kv-cache.svg)

For a classic 8B architecture, a full 128K window needs about 16 GiB of cache: more than three times the size of the 4-bit weights. A model can fit on your machine at a short context and fail, slow down, or spill onto the CPU at a much larger one.

Newer architectures reduce this. Gemma models mix sliding-window layers, which only keep the last few thousand tokens, with occasional global layers, and Gemma 4 shrinks the global layers' cache further. Other families use different tricks. The model card or the runner's memory estimate tells you what a given model really needs. You can also quantize the cache itself: with flash attention enabled, Ollama's `OLLAMA_KV_CACHE_TYPE=q8_0` roughly halves cache memory with little quality loss.

Ollama's documentation makes the core point explicit: increasing context length increases the memory required to run a model, and its default context depends on available VRAM. Treat the model's maximum context as a ceiling, then set the context your workload and memory budget actually need. In Ollama that is the `num_ctx` parameter: `/set parameter num_ctx 16384` inside `ollama run`, a `PARAMETER num_ctx` line in a Modelfile, or the `OLLAMA_CONTEXT_LENGTH` environment variable for the server.

For the 16 GB Gemma 4 E4B example, start with 8K or 16K context. That is enough for a short chat, several tool results, or a focused coding task. Increase it only after watching memory use and response speed.

For a beginner, choose context by task:

```text
Short chat or extraction:        4K to 8K may be enough
Coding on a few files:           16K to 32K is often more comfortable
Agent work with tools and docs:  start around 32K, then measure
Long document analysis:          use more only after checking memory and speed
```

Two more cautions. First, a model that accepts 128K tokens does not use all of them equally well; recall of details in the middle of a very long prompt is often weaker than at the start or end. Retrieval that sends the right 5K tokens usually beats pasting 100K. Second, when a conversation outgrows the window, something has to go. Some runners silently drop the oldest messages, and the model then "forgets" instructions you gave earlier. If a long session suddenly ignores your rules, check the context length before blaming the model.

Tokens are not words. English prose often runs at roughly three quarters of a word per token, while code, tables, URLs, and non-English text can tokenize less efficiently. Watch the runner's actual token counts instead of estimating too precisely.

## Instruct, base, and reasoning labels

Model-family pages often offer several variants.

```text
Base model:      trained to continue text; useful for research and fine-tuning
Instruct model:  tuned to follow requests; the normal choice for local chat
Code model:      tuned more heavily for programming tasks
Vision model:    accepts images as well as text
Embedding model: turns text into vectors for search; it does not chat
```

The difference between base and instruct is easy to see. Give a base model `What is the capital of France?` and it may continue with more quiz questions, because that is what such text looks like on the web. An instruct model has been trained to treat it as a request and answer.

For a local assistant or an agent worker, choose an instruct model unless you have a specific reason not to. Use the model's required chat template too. Under the hood, a chat is flattened into one string with special role markers. A ChatML-style template, used by Qwen and others, looks like this:

```text
<|im_start|>system
You are a careful SQL reviewer.<|im_end|>
<|im_start|>user
Review this query: SELECT * FROM trades<|im_end|>
<|im_start|>assistant
```

Other families use different markers. The runner normally applies the right template for you from the model's metadata. Problems appear when you call a raw completion endpoint, convert a model yourself, or use a GGUF with a missing or wrong template: the model sees unfamiliar formatting and produces weak, rambling, or never-ending answers even though the weights are fine.

Some listings use labels such as "reasoning" or "thinking." These variants write out intermediate reasoning before answering. That can improve maths, planning, and tricky code, but it spends tokens: a 50-token answer can arrive after 1,000 tokens of thinking, which at 20 tokens per second is nearly a minute, and it all occupies context. Many current models, including Gemma 4 and Qwen, let you switch thinking on or off per request. Leave it off for quick extraction and classification; turn it on when you would want a person to think before answering.

## Other labels worth noticing

You will see many more terms. These are the ones that change a local decision most often:

| Term | What it means | Local choice |
|---|---|---|
| Tokens per second | How fast text appears | Test it on your own machine, not a benchmark chart. |
| Prompt processing / prefill | Speed of reading your prompt before the first token | Matters for long documents and agent tool output. |
| Chat template | Required role/message format | Use the runner's supported template for that model. |
| GGUF / safetensors / MLX | Weight-file formats | GGUF for llama.cpp, Ollama, LM Studio; MLX for Apple's runner; safetensors for Transformers and vLLM. |
| GPU offload / layers | Loading some layers onto a GPU | More offload is usually faster when memory allows. |
| Tool calling / function calling | Trained to emit structured tool requests | Required for agent use; check the model card and test it. |
| License | Rules for commercial use, redistribution, or research | Read it before putting a model in a product. |
| Model card | Publisher's intended use, limits, training, and evaluation notes | Read this before trusting a download count. |

## Choose a local model in five steps

Avoid starting with a model name. Start with the job.

![Flowchart of five steps. 1 Pick one job: code review, summaries, classification. 2 Measure RAM: VRAM or unified memory minus OS and apps. 3 Shortlist two or three instruct models that fit at Q4_K_M to Q5. 4 Small context: 8K to 16K first, raise only when needed. 5 Test your jobs: correct, fast, valid JSON, memory. If the tests pass, ship it: the smallest model that does the job wins. If they fail, change one thing and re-test: better prompt or tools first, then Q5 or Q8, then more parameters, then more context.](/assets/images/llm-choose-flow.svg)

1. **Define one job**: code review, private document summaries, a local coding assistant, or a small classification task.
2. **Check your available memory**: GPU VRAM on a discrete GPU, or unified memory on many Macs. Subtract what your operating system and everyday apps already use (Activity Monitor or Task Manager will tell you). What is left is your model budget.
3. **Shortlist two or three instruct models** whose weights take no more than about half to two thirds of that budget at Q4_K_M or Q5_K_M. Use the grid above. Prefer recent releases, and consider an MoE model if speed matters.
4. **Set a modest context length** and confirm the model answers quickly enough. Increase it only when the task needs more files, history, or retrieved material.
5. **Test the same small task set across the candidates.** Record correctness, response time, memory use, and whether structured output stays valid.

A first pass with Ollama looks like this:

```bash
ollama pull gemma4:e4b                # download a default 4-bit variant
ollama run gemma4:e4b --verbose       # chat; prints prompt and generation tokens/s
>>> /set parameter num_ctx 16384      # raise context inside the session
ollama ps                             # memory used and CPU/GPU split
```

Keep the results in a small table so the decision is based on your evidence, not on memory of which one "felt" better:

| Model and quant | Task 1 correct | Task 2 correct | Valid JSON | Gen tok/s | Memory | Notes |
|---|---|---|---|---:|---:|---|
| candidate A Q4_K_M | | | | | | |
| candidate B Q4_K_M | | | | | | |
| candidate A Q5_K_M | | | | | | |

The test set matters more than a generic leaderboard. If you want a local model for crypto pipeline work, give it examples of provider schema drift, SQL review, a short mart description, and an instruction to refuse a raw-table write. If you want a coding helper, use a small repository bug, a focused test command, and a reviewer-style return. Run each task more than once: sampling means a model that passes once can fail the next time.

When a candidate fails, change one thing at a time, in roughly this order: a clearer prompt or better tools, then a higher quantization of the same model, then a larger model, then more context. The cheap fixes are often enough.

## Common mistakes

- **Downloading the biggest model that "fits".** If the weights take all your memory, there is nothing left for context, and the model will swap or spill onto the CPU.
- **Setting context to the advertised maximum.** It reserves or grows a huge KV cache. Start small.
- **Comparing models at different quantizations** and concluding one family is better. Compare like with like.
- **Trusting a leaderboard over your own tasks.** Benchmarks measure someone else's job, often with thinking on and at full precision.
- **Using a base model for chat**, or a GGUF with a broken chat template, and blaming the model's quality.
- **Ignoring the licence.** Some open-weight models restrict commercial use or require attribution.

## Example: choose models by agent role

One large model does not need to run every part of an agent workflow.

```text
Planner:     use the strongest model you can justify; planning errors spread
Worker:      use a capable coding instruct model with enough context for the task
Reviewer:    use a model that handles diffs and evidence carefully, then run tests
Classifier:  use a small local model for routing, tagging, or simple extraction
```

A common split is a cloud model for planning and review, with local models for workers and classifiers, where privacy, cost, or volume matter most. The labels in this guide decide which local roles your machine can cover: a 16 GB laptop can run a fast 4B-class classifier comfortably, while a 32 GB machine can host a capable MoE worker.

The harness still matters more than the label. A smaller worker with narrow tools, clear task state, required verification, and review can be safer and more useful than a larger model with broad shell access and no completion contract.

## A simple first local setup

If you are new to local models, do not chase the largest parameter count or longest context window.

Choose an instruct model that fits your machine at a common 4-bit quantization, with its weights using no more than about half of your free memory. Run it through Ollama or another runner you can inspect easily. Use 8K to 16K of context first. Give it three tasks you actually perform. Check `ollama ps` and the tokens-per-second figure. Then decide whether you need more parameters, more context, or better tools around the model.

This guide is one of four primers in the **LLM model labs** series, alongside [the runner toolbox](/notes/2026-06-14-local-llm-tools-comparison), [Dense vs MoE](/notes/2026-09-17-dense-vs-moe-local-llms-macos) and [how to benchmark on Apple Silicon](/notes/2026-09-18-benchmarking-local-llms-apple-silicon). Each lab then takes one open-weight model and applies these labels to a real 32 GB Mac mini M6: memory, quants, speed, context, and the cost of thinking.

Local LLM selection is less about finding the best model in the abstract. It is about finding the smallest model, quantization, context setting, and harness that does your real job reliably.

## References

- [Hugging Face: quantization overview](https://huggingface.co/docs/transformers/main/en/quantization/overview)
- [Hugging Face: text generation guide](https://huggingface.co/docs/transformers/main/en/llm_tutorial)
- [Hugging Face: GGUF and llama.cpp quantization types](https://huggingface.co/docs/hub/en/gguf)
- [Ollama: context length](https://docs.ollama.com/context-length)
- [Ollama: FAQ, including KV cache quantization](https://docs.ollama.com/faq)
- [Google: Gemma 4 model overview](https://ai.google.dev/gemma/docs/core)
- [The Local LLM Toolbox: Picking the Right Runner for Your Models](/notes/2026-06-14-local-llm-tools-comparison)
- [Training My Own Local SLM: Fine-Tuning Gemma 4 with mlx-lm for a Coding Agent](/notes/2026-06-14-fine-tune-local-slm-mlx-lm)
- [LLM model labs: Gemma 4 26B-A4B and 31B on a Mac mini M6](/notes/2026-12-05-gemma-4-26b-a4b-31b-features-benchmarks-mac-mini-m6)
- [Stop Chasing Models, Start Building Harnesses](/notes/2026-06-19-stop-chasing-models-start-building-harnesses)
