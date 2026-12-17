---
title: "Qwen4's n-gram embedding, card by card, and how it differs from DeepSeek's Engram"
date: 2026-12-17
series: llm-model-labs
series_order: 1
tags: [local-llm, qwen, qwen4, n-gram-embedding, engram, deepseek, conditional-memory, moe, llama-cpp, inference]
summary: "Qwen4-35B-A3B carries a 20.5B-parameter lookup table that works like DeepSeek's Engram: hash the last few tokens, fetch a few small rows, let a gate decide how much to use. I rebuilt its hash, checked it against the released checkpoint and ran it over this blog. A token needs 1.2 KB of rows, but my 1.1 million tokens of posts touched every page of the 11.5 GB table. On an RTX 3090 the table on NVMe costs 2% when writing and 22% when reading a prompt. Then the comparison: DeepSeek found a gain from swapping experts for table, Qwen tried the same swap and found none, and added the table on top instead."
---

This is the third note on running models that don't fit on your GPU. The [Magnitude post](/notes/2026-12-13-magnitude-moe-expert-streaming-ssd-32gb-mac) covered streaming experts from the SSD. The [Engram post](/notes/2026-12-17-deepseek-engram-magnitude-memory-tiers) covered DeepSeek's lookup table and set up the analogy I'll keep using here: the GPU is your **desk**, RAM is the **bookshelf**, the SSD is the **library**, experts are heavy **binders**, and table rows are small **index cards** filed by short phrases.

Qwen4 has index cards too. Qwen calls them an n-gram embedding, the code calls the layer PLE (per-layer embedding), and Unsloth just says "engram". I described it in three paragraphs in my [Qwen4-35B-A3B post](/notes/2026-12-04-qwen4-35b-a3b-features-benchmarks-local-setup). This time I went through the code and rebuilt the hash.

Short version:

1. **Same mechanism, smaller cards.** Qwen4 pulls 16 cards per token, 1.2 KB in total. DeepSeek V4.1 Flash pulls 48, 6.9 KB.
2. **The table is nearly free on an SSD when writing.** On an RTX 3090 it costs 2%. When reading a long prompt it costs 22%.
3. **The cards are small but the boxes aren't.** A 72-byte card drags a 16 KB page with it. Running this blog through the hash touched all 11.5 GB.
4. **The labs disagree about what the table is for.** DeepSeek gave up experts to make room for it. Qwen tried that, saw no clear gain, and added the table as extra.
5. **At home they're different purchases.** Qwen4 fits on ordinary machines and runs 3.5 to 23 times faster. DeepSeek scores higher.

## What an n-gram is

An n-gram is a run of n tokens. In "the Princess of Wales", the last two tokens, "of Wales", are a bigram. The last three, "Princess of Wales", are a trigram.

Every language model starts with an ordinary embedding table: one row per token. The row for "Wales" is the same whether the text is about a coastline or a princess, and the layers above have to work out which from context. An n-gram embedding adds rows for short phrases, so "Princess of Wales" can have an entry of its own.

The catch is the number of possible phrases. Qwen4's vocabulary has 248,320 tokens, which allows about 62 billion pairs and 15 quadrillion triples. Nobody can store a row for each, so the table uses a hash.

## Pulling the cards

For each token, Qwen4 does this:

1. Take the current token and the one before it. Multiply each ID by a large fixed number and XOR the results. That's the two-token key.
2. Mix in the token before that. That's the three-token key.
3. Divide each key by eight different prime numbers, each a little over 10 million, and keep the remainders. Each remainder is a row number in one of 16 drawers.
4. Read those 16 rows.

There's no search and no neural network in any of it. Here are the real row numbers:

![Diagram with real row numbers from Qwen4-35B-A3B's hash. For the phrase the Princess of Wales, the two-token key of plus Wales gives eight rows starting 9,241,465, 14,742,644 and 23,619,148, and the three-token key Princess of Wales gives eight rows starting 80,502,029, 95,957,233 and 103,707,983. For the coast of Wales, the two-token rows are identical and the three-token rows are different, starting 84,686,780, 91,943,612 and 105,623,283.](/assets/images/ngl-one-lookup.svg)

I computed these with a [short script](https://github.com/inotives/inotives.github.io/tree/master/notes/researches/2026-12-17--ngram-lab). The released checkpoint stores the hash's 35 constants as plain integers, and mine match all of them.

**Why eight cards per phrase?** Because phrases share cards. With 10 million cards per drawer and billions of phrases, any one card serves many phrases at once. Two phrases landing on the same card in one drawer is common. Landing on the same card in all eight is very unlikely. The model sees the set of eight together, and training sorts out what each card should say.

**A correction to my Qwen4 post.** I wrote that the table has 10 million rows, which is how the model card lists it. That's per drawer. There are 16 drawers, so it's 160 million rows of 128 numbers. The 20.5B parameter total was right.

## What happens to the cards

![Flow diagram. Sixteen cards of 128 numbers each are joined into 2,048 numbers. One projection turns them into a value, another into four keys, one per residual stream. Each key is compared with that stream's current state to give a gate between 0 and 1. The value is multiplied by each gate, a short convolution mixes in the gated values from 3, 6 and 9 tokens earlier, and the result is added to the four streams before layer 2's attention and experts.](/assets/images/ngl-inside-layer.svg)

The 16 cards are laid end to end into one strip of 2,048 numbers. From there:

- **A gate decides how much to trust them.** The strip is turned into a "what is this about" key and compared with what the model already thinks at that point. A good match opens the gate. A mismatch, such as a card polluted by some other phrase, closes it.
- **There are four gates.** Qwen4 carries four parallel copies of each token's state, and each copy gets its own gate. One can take the cards while another ignores them.
- **A short look back links phrases.** A small filter mixes in the cards from 3, 6 and 9 tokens earlier. Each card covers three tokens, so steps of three join neighbouring phrases without overlap. A name longer than three tokens gets pieced together here.

All this happens once, at layer 2 of 40. The [design paper](https://arxiv.org/abs/2608.30320) for Qwen3.8-Flash-Next, the preview of this architecture, tested other positions, from layer 1 to layer 25, and pairs of layers. No depth clearly won and a second table didn't help. They chose layer 2 for a practical reason: the cards can be fetched while layer 1 is computing.

### What the cards hold

A [Hugging Face user](https://huggingface.co/Qwen/Qwen4-35B-A3B/discussions/152) ran the test I wanted to see. They took 3,980 facts the model knows and blanked the cards at the name of the subject. The log-probability of the right answer fell by 6.5 nats on average, which is a factor of several hundred. Blanking them just before the name cost 0.3.

So names lean on the cards heavily. But across ordinary web text, 73% of the total damage from removing the table fell on everyday words, because there are so many more of them. It isn't only an encyclopedia. Most of the time it's a phrasebook. This is one person's write-up and it hasn't been reviewed, though the code and logs are public.

## What it costs to run

The analogy works out differently for Qwen4. With DeepSeek V4.1 Flash, binders *and* cards live in the library. Qwen4-35B-A3B is small enough that all its binders fit on a 24 GB desk: 20.5 GB in Unsloth's 4-bit `UD-IQ4_XS` build. Only the cards, 11.5 GB, go to the library.

On my M5 Mac, 16 card-sized reads from the SSD took **0.24 ms**. At 70 tokens per second a token takes 14 ms, so that's under 2% even if nothing overlaps.

[InsiderLLM](https://insiderllm.com/guides/qwen-4-35b-a3b-rtx-3090-3060/) measured it properly on an RTX 3090:

![Bar chart of Qwen4-35B-A3B on an RTX 3090. Writing speed: 126.6 tok/s with the table in RAM, 123.5 on NVMe after a warm-up run, 117.2 on NVMe cold, and 2.25 with the table on the GPU using a smaller 1-bit build. Prompt reading speed: 4,614 tok/s in RAM, 3,585 on NVMe, not reported cold, 879 on the GPU with the 1-bit build.](/assets/images/ngl-3090-placement.svg)

- **Writing: 2% slower from NVMe**, 7% on a cold start.
- **Reading a prompt: 22% slower.** A prompt asks for thousands of tokens' worth of cards at once. If you have 12 GB of RAM to spare and send long prompts, keep the table in RAM (`--lazy-mode off`).
- **Don't put the table on the GPU.** It ran 62 times slower. The tester's likely explanation is that llama.cpp's CUDA code can't look up rows in this 4-bit format, so it copies the whole table back over PCIe for every token. A later version may fix that, but there's no reason to spend desk space on cards anyway.

llama.cpp also isn't using the head start yet. It fetches the cards as the first step and waits for them. An [open pull request](https://github.com/ggml-org/llama.cpp/pull/34015) moves the read behind layer 1's work and reports saving 0.5 to 1.1 ms per token from a cold SSD.

### Small cards, big boxes

Your computer doesn't read 72 bytes from an SSD. It reads a page, which is 16 KB on a Mac. And because the hash scatters phrases evenly, the other 226 cards in that page are almost never ones you'll want.

I ran all 283 posts on this blog through the hash to see how much that matters.

![Bar chart comparing bytes of table rows used with bytes of 16 KB pages loaded. One new token: 1.2 KB of rows, up to 256 KB of pages. One median post of 3,555 tokens: 3.2 MB of rows, 708 MB of pages. This whole blog, 283 posts and 1.1 million tokens: 570 MB of rows, 11.5 GB of pages, which is every page in the table.](/assets/images/ngl-page-waste.svg)

My posts used 5% of the cards and touched every page in the table. A single median post pulls 708 MB of pages for 3.2 MB of cards. The OS can drop those pages whenever it needs the memory, so nothing breaks. But it explains why "the table stays on the SSD" and "my free memory vanished" can both be true, and on a 24 GB or 32 GB Mac that's memory your apps are competing for.

The fix is to cache cards and not pages. Another [open llama.cpp pull request](https://github.com/ggml-org/llama.cpp/pull/33976) keeps the 524,288 most recent cards in 36 MB. On my posts a cache that size would catch 42% of lookups, and an unlimited one 55%. The rest are phrases the blog had never used before. Its author went from 20.5 to 23.5 tokens per second on a laptop with an 8 GB GPU. Two other testers saw no change and a 4% gain.

### Expected speed

| Machine | Speed | Source |
|---|---|---|
| RTX 5090 32 GB | 175 tok/s | Unsloth |
| RTX 3090 24 GB | 124–127 tok/s | InsiderLLM |
| MacBook Pro M5 Max, 128 GB | 91 tok/s | Unsloth |
| MacBook Pro M4 Max, 64 GB | 65–72 tok/s | [User report](https://dev.to/aiexplore369zoho/qwen4-35b-a3b-on-a-mac-a-35-gb-local-llm-that-keeps-24-gb-in-ram-and-runs-at-65-to-72-tokens-a-40j6) |
| RTX 3060 12 GB + 32 GB RAM | 34 tok/s | InsiderLLM |
| Mac mini M6, 32 GB | 20–25 tok/s | My estimate |
| MacBook Pro M1 Pro, 16 GB, 2-bit | 17–19 tok/s | [User report](https://dev.to/aditi_gupta_8d81622a592aa/how-to-run-qwen-4-35b-on-a-16gb-mac-with-llamacpp-jd5) |

*llama.cpp, 4-bit unless noted, no speculative decoding.*

My M6 figure is lower than the 25–40 I guessed on 4 December. Back then I had few numbers to scale from. Scaling the M4 Max and M5 Max results by memory bandwidth gives 20 to 25, before any gain from the built-in drafter.

## Qwen4 against DeepSeek

| | Qwen4-35B-A3B | DeepSeek V4.1 Flash |
|---|---|---|
| Main model | 35B, 3B active | 552B, 16B active |
| Table | 20.5B parameters | 196B parameters |
| Table's share of all parameters | 36% | 26% |
| Phrase lengths | 2 and 3 tokens | 2, 3 and 4 tokens |
| Where it's read | once, layer 2 | twice, layers 2 and 15 |
| Cards per token | 16 | 48 |
| Card size at 4-bit | 72 bytes | 144 bytes |
| Card bytes per token | 1.2 KB | 6.9 KB |
| Tokens merged before hashing | no | yes, down to 99,092 |
| Short look back | yes | no, dropped for simplicity |
| Table on disk at 4-bit | 11.5 GB | 110.6 GB |
| Expert bytes per token | 0.55 GB (4-bit) | 2.03 GB (2-bit) |
| Expert reads from my SSD, all missed | 87 ms | about 310 ms |

*Layers counted from 1. Expert sizes are my arithmetic from Unsloth's file sizes and the model configs.*

They agree on the core: hash short phrases, eight cards each, a gate per stream, and a table that can live off the GPU. Qwen's paper cites Engram for the gate. The differences in the middle of the table are each lab keeping what its own tests supported. DeepSeek folds "Apple", "apple" and " apple" into one token before hashing. Qwen tried that and saw no consistent gain. DeepSeek found two tables slightly better than one. Qwen didn't. Qwen kept the look back, and DeepSeek dropped it because the gain didn't justify the complexity.

### The real disagreement: swap or add

DeepSeek's claim is that at a fixed size, a model with some experts replaced by cards beats a model that's all experts. Qwen ran that experiment.

![Grouped bar chart of score changes against each lab's own baseline. DeepSeek, swapping experts for a table at a fixed size: MMLU plus 3.0, BBH plus 5.0, MATH plus 2.4, GSM8K plus 2.2. Qwen, swapping experts for a table at a fixed size, 25 percent of parameters: MMLU minus 0.5, BBH minus 0.2, MATH plus 0.5, GSM8K minus 1.1. Qwen, adding a table on top: MMLU plus 1.9, BBH plus 4.2, MATH plus 4.8, GSM8K plus 4.8.](/assets/images/ngl-swap-or-add.svg)

Qwen's training loss was best with about 25% of parameters in the table, which matches DeepSeek's sweet spot. The benchmarks didn't follow. In their words, "downstream benchmarks show no clear improvement over the MoE-only baseline".

So Qwen kept its experts and added the table on top, where it did help. That's a different argument. DeepSeek says cards are a better use of parameters than some experts. Qwen says cards are worth having because they cost almost nothing to run. Qwen also found a limit: making the table four times bigger kept lowering the loss, but apart from the Chinese tests, most scores stopped improving.

I can't tell you who's right. The two labs used different base models and data, and neither set of runs is large. For anyone running these at home it matters less than it sounds, because both answers put the table on your SSD.

In my last post I said models could keep growing by putting more into cards. Qwen's results make me less sure. The table is cheap to make bigger, but past some size it may mostly be learning rare phrases.

### At home

![Paired bar chart from Magnitude's table. Qwen4-35B-A3B against DeepSeek V4.1 Flash in tok/s. Mac mini M2 Pro 32 GB: 49 and 4. Mac mini M4 Pro 48 GB: 96 and 6. Mac mini M5 Pro 48 GB: 99 and 13. RTX 3060 with 32 GB RAM: 77 and 6. RTX 3090 with 64 GB RAM: 277 and 15. RTX 5090 with 64 GB RAM: 710 and 31. DGX Spark 128 GB: 162 and 46. Magnitude's capability score is 48 percent for Qwen and 67 percent for DeepSeek.](/assets/images/ngl-same-machine.svg)

Magnitude has run both on the same seven machines. Qwen4 is 3.5 times faster on the DGX Spark and 8 to 23 times faster everywhere else. The gap is smallest on the Spark because its 128 GB holds most of DeepSeek's binders, and largest on the RTX 5090, where Qwen4 hardly needs the library and DeepSeek can't avoid it.

The cards aren't what separates them. Both models read theirs in well under a millisecond. What separates them is 0.55 GB of binders per token against 2.03 GB, and whether the binders fit in the room.

What I'd run:

- **16 GB of memory:** Qwen4 at 2-bit, with small contexts. DeepSeek isn't realistic.
- **24 to 48 GB:** Qwen4 at 4-bit. This is the machine it was made for.
- **A 24 GB or larger GPU with 64 GB of RAM or more:** Qwen4 for everyday work, and DeepSeek for the occasional hard question you can wait on.
- **128 GB of unified memory:** DeepSeek becomes a reasonable default.

For the Mac mini M6 that settles the next lab. I'll run Qwen4 first with the table on the SSD, watch how much memory the pages really take, and see whether 20–25 tokens per second holds up. I haven't run either model myself yet. The hash results and read timings here are mine, and the model speeds come from the sources named next to them.

## References

- [Qwen4-35B-A3B model card](https://huggingface.co/Qwen/Qwen4-35B-A3B) and [config](https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/main/config.json)
- [On the Design of Qwen3.8-Next Architecture](https://arxiv.org/abs/2608.30320), section 2.3 and Tables 7 to 9
- [Qwen4 implementation in Hugging Face transformers](https://github.com/huggingface/transformers/tree/main/src/transformers/models/qwen4_moe)
- [Welcome Qwen 4](https://huggingface.co/blog/qwen4) (Hugging Face)
- [Causal tests of the 20.5B n-gram embedding](https://huggingface.co/Qwen/Qwen4-35B-A3B/discussions/152) and [its code and logs](https://huggingface.co/iamrahulreddy/qwen4-ngram-memory)
- [Qwen 4 35B-A3B on an RTX 3090 and 3060](https://insiderllm.com/guides/qwen-4-35b-a3b-rtx-3090-3060/) (InsiderLLM)
- [Unsloth: Qwen4, how to run locally](https://unsloth.ai/docs/models/qwen4)
- llama.cpp pull requests [#34015](https://github.com/ggml-org/llama.cpp/pull/34015) (fetch later) and [#33976](https://github.com/ggml-org/llama.cpp/pull/33976) (row cache)
- [Conditional Memory via Scalable Lookup](https://arxiv.org/abs/2601.07372) (Engram) and the [DeepSeek-V4.1-Flash report](https://arxiv.org/abs/2609.19969)
- [Magnitude benchmarks](https://magnitude.dev/benchmarks) and [models](https://magnitude.dev/models)
- [Lab code for this post](https://github.com/inotives/inotives.github.io/tree/master/notes/researches/2026-12-17--ngram-lab)
- Earlier notes: [DeepSeek's Engram and Magnitude](/notes/2026-12-17-deepseek-engram-magnitude-memory-tiers), [Magnitude](/notes/2026-12-13-magnitude-moe-expert-streaming-ssd-32gb-mac), [Qwen4-35B-A3B](/notes/2026-12-04-qwen4-35b-a3b-features-benchmarks-local-setup)
