---
title: "Why everything is being rewritten in Rust, and what AI has to do with it"
date: 2026-12-19
tags: [rust, programming-languages, memory-safety, ai-agents, developer-tools, ai-engineering]
summary: "Bun, the GitHub Copilot runtime, OpenAI's storage layer and now Microsoft's Sysmon all moved their core to Rust in 2026, and Rust hit #9 on TIOBE this month, its highest ever. Why the shift is happening: memory bugs make up about 70% of serious security bugs in C and C++ code, Rust is the only mainstream language that removes them without a garbage collector, and AI agents made the rewrite itself cheap. Where Rust's edge is real, where it isn't (TypeScript picked Go), and how I expect the language race to split by layer in 2027."
---

Two things landed on my feed this week. On December 9 Microsoft shipped Sysmon 15.3, the first Sysinternals tool rewritten in Rust, and Mark Russinovich wrote that "agentic AI is doing a lot of the heavy lifting." The same week TIOBE's December index put Rust at #9, its highest position ever. A year ago it was #17.

Then I ran `npm run build` on this blog. It took 1.5 seconds, and when I looked at the native binaries doing the work, three of them were Rust: Rolldown (the bundler inside Vite 8), Lightning CSS, and Tailwind 4's Oxide engine. I never picked Rust for this site. It arrived with a Vite upgrade.

So I wanted to understand the shift properly: why projects are porting their core to Rust, what the language actually has that others don't, and what happens next now that AI agents write most of the code.

Short version:

1. **The main reason is memory bugs.** About 70% of serious security bugs in big C and C++ codebases are memory-safety bugs. Rust's compiler rejects that whole class, and Android's numbers show it works: memory bugs fell below 20% of its vulnerabilities in 2025.
2. **Rust's edge is a combination, not one feature.** It's the only mainstream language that is memory safe *and* has no garbage collector, so it can replace C++ in places where Go or Java can't.
3. **AI made the rewrite cheap.** In 2026 Bun, the Copilot runtime, OpenAI's Habitat and Sysmon all moved to Rust with agents doing most of the typing. GitHub's own framing: "A rewrite this size wasn't affordable before agents."
4. **Rust suits agents unusually well.** A strict compiler is a reviewer that runs in seconds and says exactly what's wrong. That matters more when humans read less of the code.
5. **It doesn't win everywhere.** TypeScript ported its compiler to Go, not Rust, and its reasons are good ones. My 2027 forecast is a split by layer, with Rust taking the layer under Python and TypeScript.

## The bug class that dominates

Start with the numbers that got governments involved. Chromium's security team analysed 912 high and critical severity bugs since 2015 and found "around 70% of our high severity security bugs are memory unsafety problems." Half of those are use-after-free. Microsoft reported the same ~70% for its CVEs back in 2019. These are two of the best-funded C++ codebases on earth, with fuzzing, sanitizers and code review, and the same bug class still makes up most of what goes wrong.

![Left panel: share of security bugs that are memory bugs. Chromium about 70% of high-severity bugs since 2015; Microsoft about 70% of CVEs in its 2019 report; Android in 2025 below 20%, after years of writing most new code in Rust. Right panel, log scale: Android memory-safety vulnerability density is close to 1,000 per million lines of C and C++, against 0.2 per million lines of Rust, one CVE in about 5 million lines.](/assets/images/rst-memory-safety.svg)

Android is the experiment that convinced me. Google didn't rewrite Android. It wrote most *new* code in Rust and left the old C++ alone, on the theory that bugs live mostly in young code. In November 2025 it reported that memory-safety bugs had fallen below 20% of Android's vulnerabilities for the first time. The density gap is the striking part: Android's Rust code had about 0.2 memory-safety vulnerabilities per million lines (one CVE in roughly 5 million lines), against something closer to 1,000 per million lines for its C and C++.

The same post has the numbers engineering managers care about. Rust changes had a ~4x lower rollback rate than C++ for medium and large changes, needed about 20% fewer revisions, and spent about 25% less time in code review. That kills the old assumption that safety costs speed.

Regulators noticed. CISA's product security guidance asks software makers to publish a memory-safety roadmap for existing products by the end of 2025. In December 2025 the Linux kernel maintainers declared the Rust experiment over, and Miguel Ojeda's patch removing the "experimental" label says Rust is here to stay.

## What Rust has that others don't

Every popular language makes a trade between two things: how much the runtime costs you, and who is responsible for memory being used correctly.

![Illustrative positioning map. Horizontal axis: runtime cost, from heavy interpreter or JIT plus garbage collector on the left to no runtime cost on the right. Vertical axis: who keeps memory safe, from the programmer at the bottom to the compiler or runtime at the top. Python and JavaScript/TypeScript sit top left. Java, C# and Go sit top middle. C and C++ sit bottom right; Zig slightly above them, with checks in debug builds but manual freeing. Rust sits alone in the top right: no garbage collector, with ownership and borrowing checked at compile time. Positions are a judgement, not measurements.](/assets/images/rst-tradeoff-map.svg)

Python, TypeScript, Java and Go are memory safe because a runtime and a garbage collector do the work. That costs CPU, memory and, in latency-sensitive services, pause spikes. Discord's 2020 post on moving a service from Go to Rust is the classic case: the Go version had latency spikes every two minutes from the garbage collector, and the Rust version didn't, because there was nothing to collect.

C, C++ and Zig have no runtime cost, and the programmer is responsible for every allocation and every free. Zig adds safety checks in debug builds, which helps, but freeing memory is still your job.

Rust gets both. Each value has one owner, references are checked against how long the value lives, and the compiler refuses code where a reference could outlive its data or two pieces of code could mutate the same thing at once. Memory is freed when the owner goes out of scope, so there's no collector. The cost moves from run time to compile time, and onto the programmer's learning curve.

That one property explains most of the ports, but three practical things make Rust easy to adopt in pieces:

- **It embeds anywhere.** A Rust library can expose a C ABI, so one core can be called from Python, Node, Go or C#. GitHub listed this as a reason for porting the Copilot runtime: it had to load in-process, start fast, use little memory, and expose a C ABI for six SDK languages.
- **The bindings are good.** PyO3 for Python and napi-rs for Node make a Rust core feel like a native package. Users install with `pip` or `npm` and never see Rust.
- **One toolchain.** `cargo` builds, tests, formats, lints and publishes. Compared to CMake and a vendored dependency folder, that alone wins C++ teams over.

## The pattern: keep the shell, swap the core

Most of the Rust I run every day, I didn't choose. It shows up inside tools I already used.

![Diagram. Users keep their language and install the same way: pip or uv for Python, npm for JavaScript, a CLI or SDK for agent tools. Underneath runs Rust. Python: uv, Ruff, Polars, pydantic-core, Hugging Face tokenizers and safetensors. JavaScript: Rolldown in Vite 8, Oxc, Lightning CSS, Tailwind v4 Oxide, SWC, Biome. Agent tools: Codex CLI rewritten in 2025, the Copilot runtime in 2026 with one C ABI for six SDK languages, Bun 1.4 moved from Zig in 2026, Sysmon 15.3 in December 2026. Three of the native binaries that build this blog are Rust.](/assets/images/rst-core-shell.svg)

Python is where this went furthest. My Python work goes through `uv` now, and Stack Overflow's 2025 survey had uv as the most admired technology in its tag list. Hugging Face's tokenizers and safetensors are Rust underneath, so almost every Python LLM stack runs some Rust without knowing it. In JavaScript the bundler, the CSS engine and the linter all moved. The surface stays in the language people know; the hot loop moves to Rust.

Agent tooling followed the same path. OpenAI rewrote the Codex CLI from TypeScript to Rust in mid-2025 to drop the Node.js dependency, cut memory use and get native sandboxing on macOS and Linux. The npm package is still there, as a thin installer around a Rust binary.

## What AI changed: the rewrite got cheap

Before 2026 the standard advice was don't rewrite. Rewrites take years, freeze features and ship regressions. Bun's own post opens with "Historically, rewrites are a terrible idea." Then this year four large systems did it anyway, with agents writing most of the code.

![Comparison of four 2026 rewrites into Rust. Bun: Zig to Rust, 535,496 lines of Zig, Jarred Sumner with about 50 Claude Code workflows, 11 days to merge in May and stable in Bun 1.4 on August 20, full test suite passing and Linux startup from 10.9 to 5.1 ms. GitHub Copilot runtime: TypeScript to Rust, about 430,000 lines of TypeScript ported into 832,378 lines of production Rust, mostly one developer with Copilot over 128 PRs, about 14.5 weeks from May to August 21, in-process startup from 5.25 s to 292 ms per InfoQ. OpenAI Habitat: Python to Rust, the whole storage service at 70M+ requests per second, 2 engineers with Codex and GPT-5.5 in Q2 2026, 6x CPU and 15x memory efficiency and 95% of production requests. Microsoft Sysmon: C/C++ to Rust, a security service with a kernel-mode driver, agentic AI led by Mark Russinovich, shipped as 15.3 in December 2026 with more Sysinternals tools to follow. Figures are self-reported.](/assets/images/rst-ai-rewrites.svg)

A few details stood out when I read the primary posts.

**Bun's reason was memory bugs, in Zig.** Jarred Sumner went through Bun's crash list and found that "a large percentage" were use-after-free, double-free and forgot-to-free on an error path. In safe Rust those are compiler errors. He ran about 50 Claude Code workflows over 11 days across all 1,448 `.zig` files, and two days after the first CI run the failing list was down from 972 test files to 23. Bun 1.4 shipped in August as the first release written in Rust, with Linux startup down from 10.9 ms to 5.1 ms.

**GitHub never stopped shipping.** The Copilot runtime moved one component at a time, each one flipped from TypeScript to Rust in a single PR, with the TypeScript end-to-end tests (174,675 lines of them) kept as the referee. GitHub says a job that would have taken a team a year or two was done "primarily by a single developer, in only a few months."

**OpenAI did it for cost at scale.** Habitat serves over 70 million requests a second for more than a billion weekly users. The Python version topped out above 20 million requests a second, and OpenAI wrote that its inefficiencies "would not be acceptable at 100x scale." Two engineers with Codex and GPT-5.5 rewrote the service in Q2. It now handles 95% of production requests and is 6x more CPU efficient and 15x more memory efficient.

**Microsoft started where memory safety matters most.** Russinovich picked Sysmon first because "it runs as a security service and includes a kernel mode driver."

The common thread is that each team already had a large test suite and an old implementation to compare against. The agents typed; the tests decided whether the typing was right. A rewrite used to be a staffing problem. Now it's a verification problem, and teams with good tests can afford it.

## Why Rust and agents get along

There's a second reason AI pushes toward Rust, and I think it's the bigger one for 2027.

![Top: an agent loop. The agent writes a change, cargo check runs types, ownership and lifetimes, clippy runs lints, cargo test runs tests, then done. Each failure returns an error with file, line and often a suggested fix straight back to the agent. Bottom: when a use-after-free is found. In C or C++ it compiles, may pass tests, and surfaces months later as a CVE. In Python or TypeScript the memory bug can't happen, but type and None errors surface only when a test reaches that line. In Rust it's a compile error before the code ever runs. Timings are illustrative.](/assets/images/rst-agent-loop.svg)

I wrote last week about [reading the summary instead of the code](/notes/2026-12-08-reading-summaries-not-code). If humans read less of what agents write, more of the checking has to be done by machines. A strict compiler is the cheapest machine check there is. It runs in seconds, it catches a whole class of bugs without anyone writing a test, and rustc's errors are unusually good: a code, a file and line, and often a `help:` line with the fix. An agent can loop on that until it compiles.

Research backs the shape of this. The PROBE study across languages found Rust had the highest share of LLM outputs that don't compile at all, and also gained the most from feeding compiler errors back, because the diagnostics are so detailed. So Rust is harder for a model on the first try and easier on the fifth. For agents, which loop until checks pass, that's a good trade.

In Python the same mistake compiles and runs until something reaches that line. In C++ it compiles, runs, and may pass every test. For code nobody reads, I'd rather the language refused it.

## Where Rust's edge isn't real

I don't want this to read like a fan post, so here's the case against.

**TypeScript picked Go.** TypeScript 7 shipped in July as a native port, 8x to 12x faster on full builds (the VS Code codebase went from 125.7 s to 10.6 s). It's written in Go. Ryan Cavanaugh's explanation is that they were porting, not rewriting: "By far the most important aspect is that we need to keep the new codebase as compatible as possible, both in terms of semantics and in terms of code structure." The compiler is a big cyclic graph of objects that a garbage collector handles easily and Rust's ownership rules fight. Go let them port file by file and keep the structure. If your code is graph-shaped and you want a line-for-line port, Rust is the wrong pick.

**Unsafe is still unsafe.** Rust's guarantees stop at the `unsafe` keyword, and a fast port from Zig or C++ needs a lot of it. Bun's port drew pushback from the Zig side, and secondary write-ups report that a Miri run found undefined behaviour in its Rust code days after the merge (I haven't checked that report myself). Coverage of Sysmon 15.3 tells admins to test the new build like any other new code.

**Compile times and the learning curve.** Both are real. Agents soften the learning curve for writing Rust; they don't soften it for the human who has to approve the design.

**Usage is still small.** Stack Overflow's 2025 survey had 72% of Rust users wanting to keep using it, the highest of any language, but only 14.8% of all respondents used it. TIOBE's #9 is a 1.69% rating against Python's 22.49%.

## The 2027 language race

![Bar chart of the TIOBE index for December 2026: Python 22.49%, C 12.13%, Java 9.39%, C++ 8.04%, C# 2.99%, JavaScript 2.72%, R 2.08%, SQL 1.77%, Rust 1.69% at ninth place, up 0.39 points and up from 17th a year ago, PHP 1.65%, Visual Basic 1.57%, Scratch 1.45%, Go 1.40%, MATLAB 1.37%, Perl 1.14%. Side panel: in Stack Overflow's 2025 survey 72% of Rust users want to keep using it, the highest of any language, while 14.8% of all developers used it, against Python 57.9%, TypeScript 43.6% and Go 16.4%.](/assets/images/rst-tiobe.svg)

TIOBE ratings count search-engine hits, so I read them as a trend, not a market share. The trend is clear enough: Rust gained 8 places in a year while C# fell below 3% for the first time since 2019.

I don't think 2027 has a single winner. I think it splits by layer.

![Forecast, not data. Research, notebooks and training scripts: Python, holds. Apps, agent glue and MCP servers: TypeScript and Python, hold. Agent runtimes, CLIs and dev tooling: Rust, becomes the default for new work. Backend services and infrastructure: Go, Java and Rust, with Rust gaining in hot paths. Model runtimes and inference engines: C++ and Rust, with Rust gaining at the edges. GPU kernels: CUDA C++ and Triton, hold. Rust takes the layer under Python and TypeScript.](/assets/images/rst-stack-2027.svg)

What I expect over the next twelve months:

- **Python and TypeScript stay where people type.** Stack Overflow's 2026 survey had Python (39%) and JavaScript (38%) as the top languages developers use for AI work. Model research, notebooks, agent glue and MCP servers stay there.
- **Rust becomes the default for what runs underneath.** Agent harnesses, CLIs, package managers, bundlers, sandboxes and the services that have to be cheap at scale. Codex CLI, the Copilot runtime and Bun were all in this layer, and Russinovich says more Sysinternals tools are coming.
- **More "rewrite with agents" posts, all with the same caveat.** The teams that pull it off will be the ones with a test suite good enough to act as the referee. The ones without will learn why rewrites had a bad reputation.
- **Strict languages gain when humans read less.** If agents write the code and summaries replace review, the language that refuses more mistakes at compile time becomes the safer place to put code nobody reads. That favours Rust, and probably TypeScript with strict mode over plain JavaScript.
- **GPU kernels don't move.** CUDA C++ and Python DSLs like Triton keep that layer; I've seen nothing in Rust that threatens it in 2027.

What would prove me wrong: a well-publicised outage or CVE traced to an AI-written Rust port, which would bring the "don't rewrite" advice back fast. Or Go closing the gap for agent tooling, since TypeScript showed a port to Go is quicker when the code is shaped for a garbage collector.

My own takeaway is small. I'm not going to rewrite anything in Rust this week. But the next time I start a CLI or a long-running agent tool, I'll start it in Rust and let the agent fight the borrow checker for me.

## References

- [Rust in Android: move fast and fix things](https://blog.google/security/rust-in-android-move-fast-fix-things/), Google, November 2025
- [Memory safety](https://www.chromium.org/Home/chromium-security/memory-safety/), Chromium project
- [A proactive approach to more secure code](https://msrc.microsoft.com/blog/2019/07/a-proactive-approach-to-more-secure-code/), Microsoft Security Response Center, July 2019
- [Product Security Bad Practices](https://www.cisa.gov/resources-tools/resources/product-security-bad-practices), CISA
- [LWN's report](https://lwn.net/Articles/1050174/) on the Rust session at the 2025 Maintainers Summit, and [rust: conclude the Rust experiment](https://lkml.iu.edu/hypermail/linux/kernel/2512.1/06411.html), Miguel Ojeda's patch
- [Why Discord is switching from Go to Rust](https://discord.com/blog/why-discord-is-switching-from-go-to-rust), Discord, 2020
- [I rewrote Bun in Rust](https://bun.sh/blog/bun-in-rust) and [Bun v1.4](https://bun.sh/blog/bun-v1.4), Bun blog, and [PR #30412](https://github.com/oven-sh/bun/pull/30412)
- [Migrating the GitHub Copilot runtime to Rust, using Copilot](https://github.blog/ai-and-ml/generative-ai/migrating-the-github-copilot-runtime-to-rust-using-copilot/), GitHub, September 2026, and [InfoQ's coverage](https://www.infoq.com/news/2026/10/github-copilot-rust-migration/)
- [Rapidly scaling online storage to serve over 1 billion ChatGPT users](https://openai.com/index/scaling-storage-one-billion-users-part-one/), OpenAI, September 2026, and [Part II](https://openai.com/index/scaling-storage-one-billion-users-part-two/)
- [Now Microsoft is rewriting Sysinternals in Rust](https://www.thurrott.com/windows/windows-11/345039/now-microsoft-is-rewriting-sysinternals-in-rust), Thurrott, quoting Mark Russinovich's LinkedIn post
- [OpenAI rewrites Codex CLI in Rust](https://www.infoq.com/news/2025/06/codex-cli-rust-native-rewrite), InfoQ, June 2025, and the [openai/codex](https://github.com/openai/codex) repository
- [Announcing TypeScript 7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/), Microsoft, July 2026, and [Why Go?](https://github.com/microsoft/typescript-go/discussions/411), Ryan Cavanaugh
- [PROBE: Benchmarking code generation in large language models](https://link.springer.com/article/10.1007/s10664-026-10904-5), Empirical Software Engineering
- [TIOBE Index](https://www.tiobe.com/tiobe-index/), December 2026
- [Stack Overflow Developer Survey 2025: Technology](https://survey.stackoverflow.co/2025/technology/) and the [2026 survey](https://survey.stackoverflow.co/2026)
- [I read the summary, then I run it](/notes/2026-12-08-reading-summaries-not-code), on how AI labs check code nobody reads line by line
