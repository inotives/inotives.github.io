---
title: "The Local LLM Toolbox: Picking the Right Runner for Your Models"
date: 2026-06-14
series: llm-model-labs
series_order: 0
tags: [local-llm, llama-cpp, ollama, lm-studio, mlx-lm, llm-cli, developer-tools, open-source]
summary: "Five tools dominate the local LLM landscape, and they're not interchangeable. llama.cpp is the engine, Ollama is the one-liner, LM Studio is the GUI, LLM CLI is the Swiss army knife, and mlx-lm is the Apple Silicon specialist. Here's how I think about which one to reach for."
---

## The Local LLM Toolbox: Picking the Right Runner for Your Models

I've been experimenting with running models locally for a few months now — first out of curiosity, then out of necessity as cloud API costs climbed and the repetitiveness of my coding tasks started to feel like a problem worth solving at the infrastructure level.

The good news: the local LLM ecosystem has matured fast. The bad news: there are five major tools, they overlap in confusing ways, and the "just use X" advice you find online usually assumes your use case matches the recommender's.

Here's my take on the landscape — what each tool actually does, where it shines, and when to reach for something else.

> **Updated December 2026.** This post now opens the [LLM model labs](/series/llm-model-labs) series. I've corrected a few claims that aged badly (mlx-lm does ship an API server, and Ollama does do structured output), added the commands I actually use, and added runner speed measurements collected in the labs.

The first thing that helped me was seeing that these five aren't really competitors. They sit at different layers of one stack, and most of them wrap the same engine:

![Layered diagram. Where you work: LM Studio GUI, LLM CLI, Open WebUI, agents and your scripts. API servers: Ollama on port 11434, llama-server on 8080, LM Studio on 1234, mlx_lm.server on 8080. Engines: llama.cpp with ggml, and MLX. Weight formats: GGUF with quantizations such as Q4_K_M, Q8_0 and IQ4_XS, and MLX 4bit or 8bit. Hardware: Metal, CUDA, ROCm, Vulkan and CPU for llama.cpp; Apple Silicon only for MLX. Ollama and LM Studio run on llama.cpp; LM Studio can also load MLX models; mlx-lm is MLX's own runner; the LLM CLI talks to any of the servers.](/assets/images/llm-toolbox-stack.svg)

Two engines do the actual inference: **llama.cpp** (everywhere, GGUF files) and **MLX** (Apple Silicon only, MLX files). Everything above them is packaging: a model manager, a server, a GUI, or a CLI. So "which tool?" is really two questions. Which engine and file format do I want, and how much of the packaging do I want done for me?

### llama.cpp — The Foundation

Everything else builds on this. llama.cpp is a plain C/C++ inference engine — no dependencies, no framework opinions, just raw token generation. It supports basically every hardware backend (Metal, CUDA, HIP, Vulkan, SYCL), every quantization format from 1.5-bit to 8-bit, and 60+ model architectures. GGUF, the model format it pioneered, is now the de facto standard for local model distribution.

If you're building something — an inference server, a custom agent, a specialized tool — llama.cpp is what you build on. The OpenAI-compatible API server (`llama-server`) is production-ready, and the language bindings (Python, Node.js, Rust, Go, C#, Java) mean you can call it from anything.

The tradeoff is friction. No model management, no GUI, no chat templates out of the box. You download GGUF files from HuggingFace, you specify quantization types, you configure GPU layers manually. It's the Linux of local LLMs — maximum control, maximum responsibility.

A typical server launch looks like this:

```bash
llama-server -m ./models/gemma-4-e4b-it-Q4_K_M.gguf -c 16384 -ngl 99 --port 8080
```

`-c` sets the context length in tokens, `-ngl 99` offloads every layer to the GPU (Metal on a Mac), and `--port` picks where the OpenAI-compatible API listens.

Every flag there is a decision Ollama would have made for you. That's the point: when a model misbehaves in Ollama, dropping down to `llama-server` with explicit flags is how you find out whether it's the model or the defaults. The model labs lean on this constantly, because new architectures often land in llama.cpp days or weeks before the wrappers pick them up.

**When I reach for it:** Rarely for day-to-day work. But I'm grateful it exists, because everything I do use is built on top of it, and it's where I go when I need to debug a new model or set a flag the wrappers don't expose.

### Ollama — The Default Choice

Ollama is what I recommend to anyone who just wants to run models locally. One command:

```bash
ollama run gemma4
```

That downloads the model, selects the right quantization, offloads to GPU automatically, and drops you into a chat. The API server starts on `localhost:11434` with OpenAI-compatible endpoints. It's the Docker of local LLMs — it abstracts away everything that isn't the conversation.

The ecosystem integrations are massive. Open WebUI for a chat interface, Continue and Cline for VS Code, LiteLLM for routing, LangChain for chains, OpenLIT for observability. If a tool supports local LLMs, it probably supports Ollama first.

The limitations are real but rarely matter: it's GGUF-first (you can import safetensors for supported architectures through a Modelfile, but most people don't), you have less control over inference parameters than raw llama.cpp, and the curated library lags new releases by days or weeks. For 90% of use cases, that's fine.

The commands I use most, beyond `ollama run`:

```bash
ollama pull qwen3:8b               # download without starting a chat
ollama ps                          # what's loaded, its memory size, and the CPU/GPU split
OLLAMA_CONTEXT_LENGTH=16384 ollama serve   # raise the server's default context
ollama create mymodel -f Modelfile # import your own GGUF (see the fine-tuning loop below)
```

`ollama ps` is the one I'd tell a beginner about first. If it says anything other than `100% GPU` on a machine with a GPU, the model or its context is too big, and it will be slow. Ollama also supports structured output: pass a JSON schema in the `format` field and the reply is constrained to it, which matters a lot for agent tool calls.

**When I reach for it:** Quick experiments, prototyping, any time I need a local model *now* without thinking about configuration. Also for agent work — the OpenAI-compatible API means any tool that speaks OpenAI can talk to Ollama.

### LM Studio — The GUI

LM Studio is for people who want to browse, download, and chat with models without touching a terminal. The model browser shows VRAM requirements, quantization options, and community ratings. One click to download, one click to load, type in the chat box.

On a Mac it ships two engines: llama.cpp for GGUF files and MLX for MLX files, and you pick per model. That makes it the easiest way to compare the two engines on the same model without touching a terminal.

It's proprietary but free for personal use, and the recent addition of `llmster` (headless server mode) makes it viable for deployment. The JavaScript and Python SDKs mean you can integrate it into applications. MCP client support means it can use tools.

The honest assessment: the GUI is polished, the headless mode is new and less battle-tested, and the proprietary core means you're trusting a company to maintain it. For personal use, it's excellent. For infrastructure I'm building on, I want the open-source guarantees of Ollama or llama.cpp.

**When I reach for it:** Showing someone how local LLMs work. Quick visual testing of different models. The headless mode is interesting for lightweight deployment but I haven't pushed it yet.

### LLM CLI — The Unified Interface

Simon Willison's `llm` tool is the most underrated tool in this space. It's a Python CLI that talks to *every* provider — OpenAI, Anthropic, Gemini, Ollama, LM Studio — through a plugin system. One command for everything:

```bash
# Cloud
llm "what is the capital of France" -m gpt-4o

# Local via Ollama
llm "what is the capital of France" -m llama3.2

# Local via LM Studio
llm "what is the capital of France" -m lmstudio/local-model
```

What makes it special: SQLite logging of every prompt and response, built-in embeddings (generate, store, search), structured data extraction via JSON schemas, tool use support, and a template system for reusable prompts. It's not an inference engine — it's a *workflow tool* that happens to talk to inference engines.

The plugin ecosystem is 50+ deep. `llm-ollama` for local models, `llm-gemini` for Google, `llm-anthropic` for Claude, embedding plugins, fragment loaders for long contexts. If you work across multiple providers — which most people do — this is the unified interface you didn't know you needed.

**When I reach for it:** Scripting, data pipelines, anywhere I need to call LLMs programmatically and want a clean API with logging. The embeddings support is surprisingly good for quick RAG prototypes.

### mlx-lm — The Apple Specialist

mlx-lm is Apple's own tool for running and fine-tuning models on Apple Silicon. It uses the MLX framework, which is optimized for the unified memory architecture of M-series chips. If you have an M2/M3/M4 Mac, this is the fastest path to local inference.

The killer feature: **fine-tuning**. mlx-lm supports LoRA, DoRA, QLoRA, full fine-tuning, and distributed training. No other tool in this list does that out of the box. I wrote about this in detail in my fine-tuning post — it's how I'm planning to train a specialized coding assistant on my own patterns.

The tradeoff is strict: Apple Silicon only, no GUI, smaller ecosystem. I originally wrote that it had no REST API; that was wrong. `mlx_lm.server` exposes an OpenAI-compatible endpoint, though it's simpler than Ollama's and built for one user rather than many.

```bash
mlx_lm.generate --model mlx-community/gemma-4-e4b-it-4bit --prompt "Explain GGUF in one line"
mlx_lm.server   --model mlx-community/gemma-4-e4b-it-4bit --port 8080
mlx_lm.lora     --model <base> --train --data ./data   # LoRA / QLoRA fine-tune
```

Model names on Hugging Face's `mlx-community` organisation follow the pattern `<model>-4bit` or `-8bit`. Those are MLX's own quantizations, not GGUF's `Q4_K_M`, so don't compare file sizes across the two formats too literally.

**When I reach for it:** Fine-tuning experiments. Running models when I want maximum Apple Silicon performance. Building custom Python applications that need local inference.

### One API, Many Runners

The most useful property these tools share is that four of them serve the same OpenAI-compatible API. Code written against one runs against the others with a one-line change:

![A Python OpenAI client with base_url set to localhost:11434/v1 and model gemma4:e4b, with arrows to four servers: Ollama at localhost:11434/v1, llama-server at localhost:8080/v1, LM Studio at localhost:1234/v1, and mlx_lm.server at localhost:8080/v1. Only base_url and the model name change between them.](/assets/images/llm-toolbox-api.svg)

That's why I don't worry much about picking the "wrong" runner. My agents and scripts take a base URL from config. If a model runs faster under MLX than under Ollama, I change the URL and nothing else.

### The Runner Is a Performance Lever

When I wrote the first version of this post I assumed runners were roughly equal in speed, since most share an engine. The [model labs](/series/llm-model-labs) proved otherwise. Same model, same machine, same 4-bit weights, different runner:

![Bar chart of decode speed. Nemotron 3.5 Lightning on a Mac mini M6 32 GB: llama.cpp Q4_K_M 45 tok/s, oMLX with MLX 4-bit 60.3, a 34 percent gain. On an M5 Pro 48 GB: LM Studio 72, MLX 94, plus 31 percent. On an M5 Max 128 GB: llama.cpp 117, oMLX 165, plus 41 percent. Qwen4-35B-A3B on an M5 Max: MLX 69 to 75, llama.cpp 91, plus 26 percent. Sources: community and Unsloth measurements collected in the labs.](/assets/images/llm-toolbox-runner-speed.svg)

Three lessons from those numbers:

- **The gap is 25–40%**, which is bigger than the difference between two neighbouring quantizations of the same model.
- **No runner always wins.** MLX-based runners (including oMLX, a third-party MLX server that showed up repeatedly in the labs) led on Nemotron; llama.cpp led on Qwen 4. New architectures get optimised in different engines at different speeds.
- **Results can be wildly off on a new model.** In the [Gemma 4 lab](/notes/2026-12-05-gemma-4-26b-a4b-31b-features-benchmarks-mac-mini-m6), one M1 Max owner got 5–13 tok/s from an MLX server and about 40 from llama.cpp. If your numbers look far below what others report, try another runner before blaming the hardware.

So when a model matters, benchmark it under two runners. The [Apple Silicon benchmarking note](/notes/2026-09-18-benchmarking-local-llms-apple-silicon) has the method.

### How They Stack Up

| | llama.cpp | Ollama | LM Studio | LLM CLI | mlx-lm |
|---|---|---|---|---|---|
| **Ease of setup** | Medium | Very Easy | Very Easy | Easy | Easy (Mac only) |
| **GUI** | No | No | Yes | No | No |
| **API server** | Yes (`llama-server`) | Yes (:11434) | Yes (:1234) | No (client) | Yes (`mlx_lm.server`) |
| **Model formats** | GGUF | GGUF (+ imports) | GGUF + MLX | Any, via backends | MLX |
| **Model management** | Manual | Built-in | Built-in | Via plugins | HuggingFace Hub |
| **Hardware support** | All | All | All | Via backends | Apple Silicon only |
| **Fine-tuning** | No | No | No | No | Yes |
| **Structured output** | GBNF grammars, JSON schema | JSON schema (`format`) | JSON schema | Schemas | Limited |
| **Best for** | Engine/infra | General use | GUI users | Multi-provider CLI | Apple perf + training |

### My Actual Stack: Ollama + mlx-lm

I don't use just one tool. My stack has two layers, and they serve different purposes:

**Ollama** is the inference runtime. It's always running, the API server is on `localhost:11434`, and every tool I build talks to it. I pull models from Ollama's library for quick experiments:

```bash
ollama run gemma4
```

That's the starting point. Zero friction, one command, done.

**mlx-lm** is the training layer. This is where the real value lives for specialized work. The workflow looks like this:

![Five steps in a loop. Base model from Hugging Face as safetensors. Dataset of your code, docs and conventions as JSONL. mlx_lm.lora runs QLoRA on a 4-bit copy and produces an adapter. Fuse the adapter and convert to GGUF. Import into Ollama with ollama create and a Modelfile. A dashed arrow loops back: evaluate on your own tasks, fix the dataset, train again.](/assets/images/llm-toolbox-finetune-loop.svg)

The GGUF file is the hand-off. mlx-lm writes a small adapter during training; `mlx_lm.fuse` merges it into the base weights, and from there it's converted to GGUF (mlx-lm can export some architectures directly; otherwise llama.cpp's `convert_hf_to_gguf.py` does it). A two-line Modelfile then brings it into Ollama:

```text
FROM ./my-coder-Q4_K_M.gguf
PARAMETER num_ctx 16384
```

This is the pipeline I'm building toward. The base model gives you general capability. Fine-tuning gives you *your* patterns — your error handling, your naming conventions, your project structure. Ollama gives you the infrastructure to serve it.

The first phase was simple: download a model from Ollama's library and connect a harness to it. That worked, but the model doesn't know my code. The second phase — which I'm exploring now — is downloading the raw base model from HuggingFace, fine-tuning it on my actual work, and then running the specialized version through Ollama. Same API, same tooling, but a model that knows *me*.

**Why this combination works:**

- Ollama handles everything I don't want to think about: model loading, GPU offloading, API serving, multi-user support
- mlx-lm handles everything Ollama can't: training, fine-tuning, adapter management
- Together they form a complete loop: train locally, serve locally, iterate locally

**LLM CLI** I also keep around for scripting and data work — calling LLMs from shell scripts, extracting structured data, logging interactions. It plugs into Ollama's API, so it's part of the same stack.

**llama.cpp** is underneath everything. I don't call it directly, but it's there — handling inference for Ollama, powering the GGUF format I use everywhere.

LM Studio I keep installed for demos and quick visual tests, but it's not part of my daily workflow.

### The Takeaway

![Decision flow. Want a GUI to browse, download and chat? Yes: LM Studio. No: fine-tuning on a Mac? Yes: mlx-lm. No: scripting across cloud and local models? Yes: LLM CLI. No: need exact flags, builds or a custom server? Yes: llama.cpp. No: Ollama, the default runner. A side note says they combine: Ollama serves the model, mlx-lm trains an adapter, LLM CLI logs and scripts, and llama.cpp runs underneath all of it.](/assets/images/llm-toolbox-picker.svg)

There's no single "best" local LLM tool. There's the right tool for what you're doing right now. If you're starting from zero, install Ollama and start running models. If you're on Apple Silicon and want to fine-tune, add mlx-lm. If you're building workflows across providers, add LLM CLI. And if you need maximum control or are building infrastructure, go straight to llama.cpp.

The local LLM ecosystem isn't a competition — it's a stack. Use the layers that make sense for your work.

Once you've picked a runner, the next question is which model to put in it. [How to Read an Open-Source LLM Listing and Choose a Local Model](/notes/2026-08-08-how-to-choose-local-llm) is the next entry in this series.

### References

- [llama.cpp repository](https://github.com/ggml-org/llama.cpp) and [llama-server documentation](https://github.com/ggml-org/llama.cpp/tree/master/tools/server)
- [Ollama documentation](https://docs.ollama.com/) and [structured outputs](https://docs.ollama.com/capabilities/structured-outputs)
- [LM Studio documentation](https://lmstudio.ai/docs)
- [LLM CLI documentation](https://llm.datasette.io/)
- [MLX-LM repository](https://github.com/ml-explore/mlx-lm)
