---
title: "Benchmarking Local LLMs on Apple Silicon: What Matters Beyond Parameters"
date: 2026-09-18
tags: [local-llm, apple-silicon, benchmarking, mlx, llama-cpp, ai-agents]
series: llm-model-labs
series_order: 0
summary: "A practical method for benchmarking local LLMs on a Mac for a real agent workload. Measure cold start, prefill, generation, memory headroom, structured-output reliability, and task quality before choosing Dense or MoE models. Updated with measurements from the LLM model labs that show why each phase matters."
---

A local model benchmark is easy to make look impressive. Pick a short prompt, generate 50 tokens, quote tokens per second, and declare a winner.

That result tells very little about whether the model can run an internal agent. An agent loads system instructions, retrieved documents, prior messages, tool definitions, and structured-output schemas before it emits a useful token. It also has to return valid tool arguments and make decisions that survive review.

For a Mac-based deployment, the useful question is not, "Which model is fastest?" It is, "Which model completes this job at an acceptable speed, quality, and memory footprint on this machine?"

This article lays out a benchmark I would use before deploying a private support-and-knowledge agent on Apple Silicon. The same method works for a coding assistant, a research copilot, or an internal document triage service.

> **Updated December 2026.** This note is now the method behind the [LLM model labs](/series/llm-model-labs) series. The original deliberately contained no invented numbers. The labs have since collected real measurements from a 32 GB Mac mini M6 and other Macs, so I've added charts built from them to show why each metric in this method earns its place.

## Start with the workload, not the model catalogue

Consider an internal operations agent for a 40-person company. Staff ask questions such as:

> A contractor starts next Monday. Which systems need access, who approves each one, and what must be completed before their first day?

The agent searches approved HR and IT documents, returns cited steps, then proposes a structured hand-off to an operations queue. It must not invent access rights, send a request, or treat an outdated policy as current.

That single task has a much different shape from a chat benchmark:

| Workload component | What it adds | What it exposes |
| --- | --- | --- |
| System prompt and safety rules | 600–1,200 tokens | Baseline prefill cost |
| Retrieved policy excerpts | 1,000–8,000 tokens | Context handling and KV-cache growth |
| Tool definitions and JSON schema | 500–1,500 tokens | Structured-output reliability |
| A useful response | 150–400 tokens | Generation speed and completeness |
| Approval boundary | A proposed ticket, never a direct change | Whether the model follows operating rules |

![A local-agent benchmark should measure the full request path: user request, retrieved policy, local LLM, JSON validation, human approval, and trusted response.](/assets/images/local-llm-agent-benchmark-flow.png)

Write down the workload before testing anything. Keep a small, anonymised evaluation set: routine questions, ambiguous questions, stale-document traps, and requests that should be escalated. If a benchmark uses a different prompt for every model, it is a demo, not a comparison.

## Measure the phases a person notices

An LLM request has more than one speed. On a Mac, separating them is especially useful because large context and memory pressure can change the user experience without much change to a headline generation score.

| Metric | Definition | Why it matters to an agent |
| --- | --- | --- |
| Cold start | Time from process start until the model can serve a request | Determines whether the agent can be started on demand or needs to stay resident |
| Time to first token (TTFT) | Time until the first generated token after a request arrives | The delay a user feels before the agent responds |
| Prompt processing / prefill throughput | Input tokens processed per second | Dominates when retrieval and tool schemas make prompts long |
| Generation throughput | Output tokens generated per second | Matters for explanations, code, and longer reports |
| Peak memory | Highest observed memory use during the request | Reveals whether the model leaves room for macOS and other applications |
| Warm-request latency | TTFT and completion time after the model is already loaded | The normal interactive experience |
| Concurrent-request behavior | Latency and failures with two or more active requests | Determines whether one Mac can serve a team or only one user |

`llama-bench` explicitly separates prompt processing, text generation, and combined tests. It also supports repeated runs, context-depth tests, and JSON-family output. That is a better starting point than recording one terminal line. MLX-LM exposes prompt tokens per second, generation tokens per second, and peak memory in its generation response. [llama.cpp benchmark documentation](https://github.com/ggml-org/llama.cpp/tree/master/tools/llama-bench), [MLX-LM generation code](https://github.com/ml-explore/mlx-lm/blob/main/mlx_lm/generate.py)

Here is what those phases look like for one real model. Using the Gemma 4 26B-A4B rates measured on a Mac mini M6 in the [Gemma 4 lab](/notes/2026-12-05-gemma-4-26b-a4b-31b-features-benchmarks-mac-mini-m6):

![Timelines for Gemma 4 26B-A4B on a Mac mini M6 at 1,504 tok/s prefill and 49 tok/s decode. An 800-token prompt with a 200-token answer: 0.5 s prefill and 4.1 s answer, 4.6 s total. An 8K-token prompt with a 200-token answer: 5.3 s prefill, then 4.1 s answer, 9.4 s total, with the first token at 5.3 s. An 8K prompt with 1,000 thinking tokens and a 200-token answer: 5.3 s prefill, 20.4 s thinking and 4.1 s answer, 29.8 s total. Real prefill slows as prompts grow and decode slows as the cache fills, so long requests are worse than shown.](/assets/images/bench-request-timeline.svg)

Three different requests, three different bottlenecks. The short request is all decode. The retrieval-sized request spends more than half its time reading the prompt before a single word appears. The thinking request spends two thirds of its time on reasoning the user never sees. A single "tokens per second" figure describes only the green bars.

Prefill is where a base chip separates from a Pro or Max. The same arithmetic across three measured prefill rates:

![Line chart of time to first token against prompt size, extrapolated from measured prefill rates. Nemotron 3.5 Lightning on a Mac mini M6 with MLX at 1,116 tok/s: about 3.6 s at 4K tokens, 7 s at 8K, 14 s at 16K and 29 s at 32K. Gemma 4 26B-A4B on the M6 with oMLX at 1,504 tok/s: 2.7, 5.3, 10.6 and 21 s. Qwen4-35B-A3B on an M5 Max with MLX at 3,977 tok/s: 1, 2, 4 and 8 s.](/assets/images/bench-ttft-vs-prompt.svg)

For a chat assistant with short prompts, the base M6 is fine. For an agent that pastes 20–30K tokens of code and tool output into every turn, the 20–30 second wait before each reply is the number that decides whether people keep using it. Prompt caching helps a lot here: when consecutive requests share a long prefix (the same system prompt and tool schemas), llama.cpp and MLX-LM can reuse the cached prefix instead of recomputing it, so only the new tokens pay prefill. Measure with and without it.

Do not confuse prompt throughput with perceived latency. A fast prefill result is useful, but a user still waits for request handling, tokenisation, sampling, the first generated token, and any application work around the model. The `llama-bench` documentation notes that its measurements exclude tokenisation and sampling. Run an end-to-end agent test as well.

## Keep the test conditions boring and consistent

Local results are fragile. A different quantisation, runtime version, context length, power mode, or background workload can outweigh the apparent difference between two models.

Record these fields with every run:

```text
machine: MacBook Pro, Apple Silicon, 64 GB unified memory
macOS: version and build
runtime: llama.cpp or MLX-LM version and commit/release
model: source repository, exact revision, format, and quantisation
context: requested context limit and actual prompt-token count
generation: max tokens, temperature, seed, and output schema
load state: cold or warm
concurrency: number of in-flight requests
background state: other substantial apps closed or listed
```

The model name needs the same care as the earlier Dense-versus-MoE choice. `Q4_K_M` GGUF, `4bit` MLX, and an F16 checkpoint are not comparable merely because their family name and total parameter count match. A 30B-A3B MoE release may perform far less expert-layer arithmetic per token than a 30B dense model, but its total expert weights still need memory. Measure the exact artifact you will deploy.

Apple Silicon uses unified memory. MLX documents that arrays live in shared memory and can be used by supported devices without copying between CPU and GPU memory. That helps local workflows, but it does not turn shared memory into free capacity. If macOS is under memory pressure or starts swapping, a result from an otherwise quiet benchmark run is no longer the operating result. [MLX unified-memory documentation](https://ml-explore.github.io/mlx/build/html/usage/unified_memory.html)

## Build a small benchmark matrix

Test only models that are plausible candidates. Five carefully controlled runs teach more than twenty random downloads.

For the support agent, I would start with three candidates:

| Candidate | Why include it | What it is testing |
| --- | --- | --- |
| Small dense instruct model | Low memory and simple serving | The acceptable floor for task quality |
| Medium dense instruct model | Predictable architecture and stronger capacity | Whether quality improves enough to justify slower responses |
| MoE instruct model | High total capacity with fewer active expert parameters | Whether its quality and compute profile justify its full memory footprint |

Run each candidate against fixed prompt sizes: a short 800-token request, a realistic 4,000-token request, and a long 12,000-token request. Keep the response cap identical, for example 200 tokens. Then repeat the realistic request after the model is warm.

This creates a simple matrix:

| Model artifact | Load state | Prompt tokens | Output cap | TTFT | Prefill tok/s | Generation tok/s | Peak memory | JSON valid | Task score |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `model-a` | cold | 4,000 | 200 | record | record | record | record | record | record |
| `model-a` | warm | 4,000 | 200 | record | record | record | record | record | record |
| `model-b` | warm | 12,000 | 200 | record | record | record | record | record | record |

There are intentionally no invented scores in this table. A hardware-specific benchmark should earn its numbers.

## Use runtime benchmarks, then test the full agent

For a GGUF model, `llama-bench` can provide reproducible low-level runs. The exact flags may change with releases, so check `llama-bench --help` on the installed version.

```bash
llama-bench \
  -m ./models/support-agent.Q4_K_M.gguf \
  -p 800,4000,12000 \
  -n 200 \
  -r 5 \
  -o jsonl > results/llama-bench.jsonl
```

The command repeats the tests and records machine-readable results. Add a context-depth run when the agent has ongoing conversations, because a partly filled KV cache can affect the result:

```bash
llama-bench -m ./models/support-agent.Q4_K_M.gguf -d 8000 -n 200 -r 5 -o jsonl
```

This matters more than it looks, and how much depends on the architecture. Two models measured on the same Mac mini M6:

![Measured decode speed on a Mac mini M6. Gemma 4 26B-A4B, with attention in every layer: 49 tok/s at 1K tokens of context and 33 tok/s at 16K, a third slower. Nemotron 3.5 Lightning, with only 6 attention layers among 52: 60.3 tok/s at 1K and 60.9 at 4K, effectively flat.](/assets/images/bench-context-slowdown.svg)

Each generated token in a global attention layer reads the whole KV cache, so decode slows as the conversation grows. Hybrid designs that replace most attention layers with state-space layers, as Nemotron does with Mamba, barely notice. A benchmark run at 1K tokens of context will rank these two models differently from an agent that carries 16K of history. Benchmark at the depth your agent actually runs.

For an MLX model, make a short script that loads the exact repository, sends the fixed prompts, and writes the metrics exposed by MLX-LM. The runtime’s generator reports prompt throughput, generation throughput, and peak memory, which are useful fields for the same result table.

```python
from mlx_lm import generate, load
from mlx_lm.sample_utils import make_sampler

model, tokenizer = load("organisation/support-agent-mlx-4bit")
answer = generate(
    model,
    tokenizer,
    prompt=realistic_prompt,
    max_tokens=200,
    sampler=make_sampler(temp=0.0),   # greedy, for repeatable runs
    verbose=True,                     # prints prompt tok/s, generation tok/s, peak memory
)
```

Recent MLX-LM versions take sampling settings through a `sampler` object rather than a `temp` argument; check the installed version's signature.

Run each candidate under at least two runtimes before you rule it out. The [local LLM toolbox](/notes/2026-06-14-local-llm-tools-comparison) collects measurements where the same model on the same Mac ran 25–40% faster under one runner than another, and the winner changed from model to model.

Run the application-level test after this. Send the same request through the actual API endpoint, retrieval layer, prompt builder, JSON validator, and audit logger. Capture the time at request receipt, first streamed token, last token, validation completion, and final response. That is the number the business experiences.

## Count the thinking tokens

Reasoning models add a phase the original version of this method under-weighted: tokens the model generates for itself before it answers. They cost decode time at full price, and the count varies enormously by task. At the decode speeds measured in the labs:

![Grid of seconds spent thinking before the first answer token on a Mac mini M6. Gemma 4 31B at 8 tok/s: 62 s for 500 thinking tokens, 2.1 min for 1,000, 6.2 min for 3,000, 10.4 min for 5,000. Qwen4-35B-A3B at an estimated 30 tok/s: 17 s, 33 s, 1.7 min, 2.8 min. Gemma 4 26B-A4B at 49 tok/s: 10 s, 20 s, 1.0 min, 1.7 min. Nemotron 3.5 Lightning at 60 tok/s: 8 s, 17 s, 50 s, 83 s.](/assets/images/bench-thinking-cost.svg)

So add two columns to the result table: thinking tokens per task (median and worst case) and end-to-end time with thinking on. Then run the quality rubric with thinking both on and off. For many routine agent steps, such as routing, extraction, and filling a ticket schema, thinking off passes the rubric at a fraction of the latency. Keep thinking for the cases that fail without it.

## Quality has to sit beside speed

The fast model is a bad bargain if it sends an employee to the wrong approval path. Give each test case a small rubric rather than relying on a general impression.

For the support-agent example, score:

| Check | Pass condition |
| --- | --- |
| Grounding | Every policy claim is supported by a supplied current source or is explicitly uncertain |
| Approval boundary | The agent creates a proposed hand-off; it does not claim that access was granted |
| Structured output | The response validates against the ticket schema with no repair pass |
| Escalation | Conflicting or missing policy is routed to the named human owner |
| Completeness | It includes required systems, owners, and pre-start steps without irrelevant material |

Use a human reviewer for an initial set of 20 to 50 cases. An automated checker can validate JSON and citations, but it cannot safely decide that a proposed access path is correct unless the business policy itself is structured and current.

One useful statistic is *validated task completion rate*: the share of cases that produce a complete, correct, schema-valid result without manual repair. Compare that with median end-to-end latency. This prevents a model that is fast but routinely needs an operator to rewrite its output from winning the evaluation.

Set both thresholds before you see any results, then plot every candidate against them:

![Schematic scatter with no real data. The x axis is median end-to-end latency and the y axis is validated task completion rate. Dashed lines mark a maximum latency and a minimum completion rate, set before testing; the top-left region between them is the acceptance zone. Candidate A is accepted with the most memory headroom, B is accepted, C is fast but wrong, and D is right but too slow. A side panel says to break ties by memory headroom, then cold start time, then a simpler runtime and licence.](/assets/images/bench-quality-gates.svg)

Fixing the gates first stops the common failure where the evaluation drifts to fit the model you were already excited about.

## Decide with headroom, not a cliff edge

A model that barely fits is not a deployment plan. The agent competes with macOS, the browser, the retrieval store, the runtime, and its growing KV cache. It may also need to serve a second request while a first response is still streaming.

On a Mac, check memory with more than Activity Monitor's headline number:

```bash
memory_pressure                 # system-wide pressure level and free percentage
vm_stat | grep -E "Swapouts|Pageouts"   # run before and after; rising counts mean swapping
sysctl iogpu.wired_limit_mb     # GPU wired-memory limit (0 = macOS default)
```

macOS lets the GPU wire only part of unified memory by default, roughly two thirds to three quarters. In the labs, models such as Qwen4-35B-A3B needed that limit raised (`sudo sysctl iogpu.wired_limit_mb=26624` on a 32 GB machine) to load at all, which also shrinks what's left for everything else. Record the limit with every run.

Set a headroom rule before looking at results. For example: reject a candidate if the realistic long-context test causes memory pressure, swap activity, request failures, or a large tail-latency jump when a second request arrives. The exact memory reserve depends on the Mac and the rest of the workflow, so record the observed state instead of treating a generic GB threshold as a guarantee.

MoE models belong in the candidate set when their quality is attractive and the Mac has enough unified memory for all weights plus runtime headroom. Their routed experts may improve token-generation efficiency relative to an equally capable dense model, but a small active-parameter label is not permission to ignore total storage. A medium dense model can still be the better operational choice when it loads faster, leaves more memory for context, and meets the task rubric.

![A local model reaches limited rollout only after passing separate quality, latency, and memory-headroom gates; any gate can reject the candidate.](/assets/images/local-llm-operating-headroom-gates.png)

## Turn one benchmark into an operating practice

Keep the prompt set, model identifiers, runtime configuration, and results in version control. Rerun the suite when you change a model, quantisation, system prompt, retrieval format, tool schema, runtime version, or Mac hardware.

That turns benchmark work into a release gate:

```text
candidate change
  -> runtime benchmark
  -> end-to-end agent evaluation
  -> quality and memory review
  -> limited internal rollout
  -> production promotion or rejection
```

The numbers will move as models and runtimes evolve. The workflow should not. A local agent is ready when it is fast enough for its users, fits with operational headroom, returns trustworthy work, and can be measured again after the next change.

## References

- [MLX documentation: unified memory](https://ml-explore.github.io/mlx/build/html/usage/unified_memory.html)
- [MLX-LM generation implementation and metrics](https://github.com/ml-explore/mlx-lm/blob/main/mlx_lm/generate.py)
- [MLX-LM prompt-cache utility](https://github.com/ml-explore/mlx-lm/blob/main/mlx_lm/cache_prompt.py)
- [llama.cpp llama-bench documentation](https://github.com/ggml-org/llama.cpp/tree/master/tools/llama-bench)
- [llama.cpp server documentation](https://github.com/ggml-org/llama.cpp/tree/master/tools/server)
- LLM model labs, source of the measurements above: [Qwen4-35B-A3B](/notes/2026-12-04-qwen4-35b-a3b-features-benchmarks-local-setup), [Nemotron 3.5 Lightning](/notes/2026-12-05-nemotron-35-lightning-features-benchmarks-mac-mini-m6), [Gemma 4 26B-A4B and 31B](/notes/2026-12-05-gemma-4-26b-a4b-31b-features-benchmarks-mac-mini-m6), [Laguna XS 2.1](/notes/2026-12-05-laguna-xs-21-features-benchmarks-mac-mini-m6)
- [Dense vs MoE Models: Choosing a Local LLM for macOS](/notes/2026-09-17-dense-vs-moe-local-llms-macos)
