---
title: "Rattle: a language where AI-written code carries its own proof"
date: 2026-12-20
tags: [formal-verification, anthropic, rust, ai-agents, ai-engineering, programming-languages]
summary: "On 17 December Anthropic open-sourced Rattle, a Rust-like, dependently typed language whose functions carry requires/ensures contracts with machine-checked proofs, carried down to the bytes of an x86-64 executable. The repo labels it an unmaintained, unaudited research preview, and its threat model is the most useful document in it. What a contract looks like, what proof down to the executable buys, the caveats Anthropic lists itself, how proof-carrying code fits an agent harness next to FlashProve's proof-carrying inference, and what would have to change before I'd use it for real work."
series: building-ai-systems
---

On December 17 Anthropic pushed a single commit called "Initial release" to [anthropics/rattle](https://github.com/anthropics/rattle). By the 19th it was all over my feed, and this morning the repo had 23,421 stars. The first line of the README sets expectations: "Research preview. Not maintained and not accepting contributions." Right below it is a warning that Rattle "is not security audited, so it should not be used for deployment or verification of untrusted or malicious code."

Rattle is a Rust-like language with dependent types. Every function can carry a contract, the compiler turns that contract into proof obligations, and a proof checker has to accept a proof of each one before you get an executable. The proof doesn't stop at the source either. It is carried through a verified optimising backend down to the bytes of an x86-64 Linux binary.

I couldn't build it. My Mac mini is ARM, and the bootstrap needs x86-64 Linux with AVX2, 32 GiB of memory and four to six hours on 12 cores. So these notes come from reading the repo: the README, the examples, the two agent skills and the threat model. The threat model turned out to be the best part.

Short version:

1. **A contract is a claim the checker holds you to.** `requires` says what callers must prove, `ensures` says what the function proves back. A bounds check can disappear because every caller proved the index is in range.
2. **The proof reaches the executable.** Contracts are proved on the compiler's IR, and the backend is proved to preserve them, so you don't have to trust the optimiser. The source-to-IR front end and the model of x86 and Linux are trusted or only tested.
3. **The caveats are concrete and listed by Anthropic itself.** The proof checker's kernel was written by AI agents this month and no person has read it line by line. Over half the false statements it ever accepted came through its cache. An audit found about 40 front-end bugs.
4. **For agents, proofs move review onto the spec.** Anthropic says you can trust a verified program "without reading its proofs, even if their author is careless or looking for a shortcut." What's left to review is the contract, and contracts can mislead.
5. **It's not production-grade, and it says so.** Unmaintained, x86-64 Linux only, Bazel monorepo, a new kernel nobody has read. It's worth reading anyway, as a design for what a verifying harness could look like.

## Contracts in one small example

Here is the accessor on Rattle's `Vec`, straight from the README:

```rattle
#[total]
pub fn at(&self, index: usize) -> &T
    requires { index < length self.now }
    ensures { specs.IsAt self.now index result.now }
{
    unsafe { &*self.buffer.as_ptr().add(index) }
}
```

The body is a raw pointer add inside `unsafe`, with no bounds check. In Rust that would be a footgun. In Rattle the `requires` clause moves the check to compile time: every call site gets an obligation to prove `index < length`, and the program doesn't verify until each one is discharged. `ensures` is the promise in the other direction, that the result is the element at that index. `#[total]` adds that the function terminates and never panics.

The clauses are written in AnTT, a proof assistant that ships in the same repo (it implements cubical type theory, and Anthropic translated "over 230,000 theorems" of Lean's Mathlib into it as a library). Most obligations are discharged by a default tactic or by the borrow checker. The rest need a handwritten proof in the crate's `proofs/` folder.

Contracts scale further than bounds checks. The [verified compiler example](https://github.com/anthropics/rattle/blob/main/rattle/examples/exprc/README.md) compiles a small expression language to x86 executables, and its whole correctness theorem is the contract of one function:

```rattle
pub fn compile(expr: Expr) -> Vec<u8>
    ensures { Prints result (twin.interpret expr) }
```

When Linux loads and runs the bytes `compile` returns, they print what the interpreter returns. The interpreter is the spec, and it's ordinary Rattle code you can read. The `twin` in the contract is a copy of that interpreter in AnTT. The twin doesn't need to be trusted, because a second contract ties it to the Rattle interpreter, and a twin that disagreed would fail to prove. The README admits "this duplication is a little ugly."

## Proof down to the executable

Most verification tools stop at the source. You prove the source correct and then trust a compiler (GCC, LLVM, rustc) not to break it on the way down. Rattle proves contracts on MIR, its intermediate representation, which has formal semantics. The backend that lowers MIR to x86 has its own theorem, that each step preserves the program's meaning. So a contract proved on MIR also holds for the executable's bytes, read against a formal model of an x86 processor running Linux.

![Pipeline of six stages from Rattle source to the real machine. The front end, which lowers source to MIR, is trusted, not proved. On MIR, contracts become proof obligations checked by AnTT, which is proved. The O3 backend is proved to keep MIR's meaning, for programs without foreign code. The x86 and Linux model is tested against real systems, not proved to match them. The real machine, an x86-64-v3 CPU running Linux 6.18 with no debugger attached, is assumed. Also trusted under every stage: AnTT's kernel, elaborator and cache, the standard library's contracts, Bazel and its caches, the rattle executable itself, and the contracts you write.](/assets/images/rtl-trust-chain.svg)

That middle span is the CompCert idea (Leroy's verified C compiler, which the acknowledgements credit) applied to a Rust-like language with an optimiser the README calls "competitive with LLVM O3." It buys three things.

First, `unsafe` stops being a hole. Unsafe blocks and even inline assembly are verified along with everything else, so "a verified program without foreign code has no undefined behavior." Rust's memory safety, which I wrote about [yesterday](/notes/2026-12-19-why-everything-is-being-rewritten-in-rust), ends at the `unsafe` keyword, and Rattle's doesn't.

Second, optimisation is no longer a reason to distrust the proof. The [zlib example](https://github.com/anthropics/rattle/blob/main/rattle/examples/zlib/README.md) is the clearest case. The spec is a slow reference decoder of about 500 lines that follows the RFCs. Three implementations prove the same theorem against it: a translation of lean-zip, a faster algorithm, and the faster algorithm with hand-written AVX-512 assembly, which is proved too. The fast decoder decompresses whole files about 1.5x as fast as libdeflate, measured on 42 held-out files they didn't tune on. That's one machine (an AMD Zen 5), and the README calls it preliminary. Still, it shows that a proof doesn't have to cost you speed.

Third, the specs stay small while the code gets big. 500 lines of spec covers three implementations. The round-trip theorem, that decompressing what you compressed gives back your data, follows from the two contracts with no handwritten proof at all.

The other demos are bigger still. Linux boots on the formal x86 model, on four processors, and so do GCC, Python, Java with its JIT, nginx and Doom. AnTT checked a translation of a Lean proof of the Generalized Riemann Hypothesis, 1.4 GB of proof terms, though the README notes the proof itself hasn't been peer-reviewed.

## The research-preview caveats

A demo list tells you what the authors are proud of. The [threat model](https://github.com/anthropics/rattle/blob/main/rattle/docs/THREAT_MODEL.md) tells you where it breaks, and it's unusually blunt. Here is what stood out to me.

**The proof checker is new.** Every verdict rests on AnTT's kernel and elaborator. The details page says AI agents wrote the kernel in December 2026, that it has had "at least five wrong answers" since it landed, "at least four of them proofs of false", and that "no person has read it line by line." The elaborator, which decides what a written statement means, had attacks on its drafts find about 380 kinds of text that it read as something else or that broke a rule. Counted by cause, over 130 of them reached trunk. One is still open.

**The cache is the weakest part.** By AnTT's own count, over half of the false statements it is known to have accepted came through the cache. The workaround is to delete every checked file and rebuild every step after changing a library, and to never share AnTT's or Bazel's cache with anyone you don't trust.

**The front end can compile the wrong program, and the proof will still pass.** Proofs are about MIR, so if the front end lowers your source to something you didn't mean, you've verified that something. A December audit by AI agents "found no miscompilations in the verified backend" for programs without foreign code, but about 40 bugs in the front end, about ten in foreign-code support, and over a dozen ways for a contract to mislead.

**The machine is a model.** The x86 and Linux model is tested against real systems, often on an emulated processor, and not proved to match. It assumes no debugger is attached, nobody writes to the program's memory through `/proc`, and file descriptors 0 to 2 are open at start.

**Foreign code is an axiom.** A C function's declared contract is taken on faith, and "one false axiom voids every guarantee, including memory safety." The verifier prints these axioms to a `.verdict.axioms` file, which is the file I'd want a CI job to diff.

**It runs in one place.** x86-64 Linux, no glibc, Bazel monorepo, no package registry. The stated aims of 10x faster debug builds than Rust and under 100 ms from edit to binary are goals in the README, with no measurement attached.

The document ends its testing section with a line I respect: "Every search has found something, so expect more."

## What a contract can't guarantee

Even with a perfect trusted base, a proof only establishes the contract you wrote. Here is what a verified build promises, next to what the same document says it doesn't.

![Two columns. Guaranteed on every run, if the trusted base is correct: no undefined behaviour for any input and any thread schedule, including unsafe blocks and inline assembly; meets main's contract, including never panicking if the contract says so; terminates if main is total, no thread is starved and Linux answers the runtime's calls; holds without reading the proofs, even if their author cut corners. Not covered: running out of stack, heap or threads, where a stack overflow at any call satisfies any contract; time, memory use and side channels; what ends up on disk, since IO contracts describe system calls; foreign code, whose contracts are axioms; whether the contract means what you meant, for example Some LIMIT in a pattern matches any Some. Builds made with the unproved flag get no guarantees at all.](/assets/images/rtl-guarantees.svg)

Two items on the right surprised me.

The stack one is subtle. The backend's theorem allows a stack overflow at any call, so a program that overflows immediately "satisfies any contract." A verified program can be correct and useless at the same time, and you only find out by running it. Proving progress needs resource bounds in contracts, which the README lists as an open question.

The misleading-contract list is the one I'd print out. In a contract, `Some LIMIT` doesn't compare against the constant `LIMIT`. It binds a new variable called `LIMIT` and matches any `Some`. So do `Some 1u8`, `Some -1` and `Some 'a'`. In AnTT, `--` starts a comment, `-` stops at zero and division by zero gives zero. Each of these produces a contract that proves fine and says much less than it reads as. The compiler accepts all of them without a warning.

This is the real limit of formal methods, and Rattle doesn't pretend otherwise. A proof turns "is the code right?" into "is the spec right?" The second question is smaller, but it is still a human reading text, and the README's own open questions include "How can we make contracts legible to human readers that aren't familiar with AnTT?"

## Where proof-carrying code fits an agent harness

The sentence I keep coming back to is the threat model's first: you can trust a program "without reading its proofs, even if their author is careless or looking for a shortcut." That's written for a world where the author is a model. Anthropic's README says it directly, that formal verification is "a critical technology for enabling the correct and secure development of software when LLMs write most code," and that the design should scale as "smarter models can assist with mechanizing the proofs."

The repo ships two agent skills, and they read like a harness spec. The loop is: write the spec and contracts, run the `.dev` target, read each open goal, and close them one at a time. "Expect twenty runs or more." Then there's the rule that matters most: "Never get a pass by weakening a contract, strengthening a `requires`, or adding `proved = False`, `unproved` or `axioms`, unless you were asked to." Anyone who has watched an agent make a failing test pass by deleting the assertion knows why that line is there.

This lines up with things I've written before. In [Evaluate Workflow Transitions, Not Final Answers](/notes/2026-08-03-evaluate-transitions-not-final-answers) I argued that you check the handoffs between agent steps, not only the output. A Rattle verdict is the strongest transition gate I've seen: a yes or no from a checker, with the remaining trust written down in a file. In [Honeytokens](/notes/2026-12-08-honeytokens-agent-sandbox-escapes) the defence was about what an agent *does* at run time. Proofs are about what it *produces*. You want both, because a sandboxed agent can still ship a subtly wrong parser.

The same week brought the inference version of the idea. Anthropic's [FlashProve update](https://www.anthropic.com/research/progress-on-flashprove), also published December 17, attaches a cryptographic proof to a model's response showing it came from a committed model. The [first release](https://www.anthropic.com/research/provable-inference) in November cost about 70 to 95 times the GPU time of vLLM. The update estimates 3 to 5 times vLLM's prefill cost, with verification taking 0.3 to 0.6 seconds on one CPU core for 1k tokens. It proves a bound on closeness to the committed model's output, though, not an exact match, and it has had no independent security audit. Like Rattle, it is honest about where the proof stops.

Put together, the pattern is verification moving into the artefact. Code arrives with a proof of its contract, and a response arrives with a proof of which model produced it. In both cases the reviewer stops being a person reading the output and becomes a checker reading a certificate. Human attention moves to the statement being proved.

Here is how I'd wire that into the harness I use today, if the toolchain were ready:

- The agent writes code, contracts and proofs. The PR diff shows contracts and specs first, and proofs collapsed. A human reviews the contract diff only, which is the change [reading summaries instead of code](/notes/2026-12-08-reading-summaries-not-code) was groping toward, except here the summary is checked.
- CI runs the verified build from an empty cache, and fails if `.verdict.axioms` changed, if a `requires` got stronger or an `ensures` weaker without a label on the PR, or if anything is built `--unproved`.
- A second agent's only job is to attack the contracts, using the misleading-contract list as its checklist. Anthropic's own audits did exactly this and kept finding things.

The point is that review effort goes into the 500 lines of spec, not the 5,000 lines of optimised implementation. That's the trade Rattle offers, and for agent-written code it's the right one.

## What would make it production-grade

Anthropic lists most of this itself under open questions. My own list, in the order I'd need it:

1. **An owner.** "Not maintained and not accepting contributions" rules it out on its own. Someone has to fork it or fund it.
2. **A kernel people have read.** A proof checker's kernel is the one piece that has to be small and human-audited. Either that, or a second, independent checker that rechecks the same proofs. The repo already rechecks the backend's proofs with AnTT alone, which is a start.
3. **A hermetic cache.** Until the cache can't accept stale facts, every verdict carries an asterisk.
4. **A front end with semantics.** Proving source-to-MIR would remove the "verified the wrong program" failure.
5. **Contracts that read like what they mean.** Warnings for every case on the misleading list would be a cheap first step.
6. **Incremental adoption.** There is a Rust dialect that gives memory-safety proofs for ordinary Rust "often without manual proof effort." That's the on-ramp. Mixing Rattle crates into an existing Cargo graph, ARM and macOS targets, and a package registry are what would get it onto my machine.
7. **Resource bounds.** Until stack and heap overflow can be ruled out in a contract, "verified" and "runs" are separate claims.

None of this is a criticism of a research preview. The repo is a full stack, from type theory to a verified O3 backend to a processor model that boots Linux, released with a threat model that tells you how it breaks. When an x86 Linux box is free I'll try the Rust dialect on a small parser of my own, to see how much of the memory-safety proof really comes for free.

## References

- [anthropics/rattle on GitHub](https://github.com/anthropics/rattle): README, examples and skills
- [Rattle threat model](https://github.com/anthropics/rattle/blob/main/rattle/docs/THREAT_MODEL.md) and [threat model details](https://github.com/anthropics/rattle/blob/main/rattle/docs/THREAT_MODEL_DETAILS.md)
- [Rattle compiler README](https://github.com/anthropics/rattle/blob/main/rattle/README.md): bootstrapping, building, limitations
- [Verified compiler example (exprc)](https://github.com/anthropics/rattle/blob/main/rattle/examples/exprc/README.md)
- [Verified zlib example](https://github.com/anthropics/rattle/blob/main/rattle/examples/zlib/README.md)
- [Rattle agent skill](https://github.com/anthropics/rattle/blob/main/skills/rattle/SKILL.md)
- [Anthropic Open-Sources Research Preview of Rattle Programming Language](https://www.tradingview.com/news/binance_news:c7da12cc1094b:0-anthropic-open-sources-research-preview-of-rattle-programming-language/), Binance News on TradingView
- [Provable inference](https://www.anthropic.com/research/provable-inference), Anthropic, 2 November 2026
- [Progress on FlashProve](https://www.anthropic.com/research/progress-on-flashprove), Anthropic, 17 December 2026
- [anthropics/FlashProve on GitHub](https://github.com/anthropics/FlashProve)
- [CompCert](https://compcert.org/), the verified C compiler Rattle's backend proofs follow
- [Evaluate Workflow Transitions, Not Final Answers](/notes/2026-08-03-evaluate-transitions-not-final-answers)
- [Honeytokens: the containment layer that would have stopped 93% of agent sandbox escapes](/notes/2026-12-08-honeytokens-agent-sandbox-escapes)
- [I read the summary, then I run it: how AI labs check code nobody reads line by line](/notes/2026-12-08-reading-summaries-not-code)
- [Why everything is being rewritten in Rust, and what AI has to do with it](/notes/2026-12-19-why-everything-is-being-rewritten-in-rust)
