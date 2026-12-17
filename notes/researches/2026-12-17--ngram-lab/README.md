---
title: "N-gram lab: Qwen4's real hash over this blog"
date: 2026-12-17
---

# N-gram lab

Tests behind `content/posts/2026-12-17-qwen4-ngram-embedding-vs-deepseek-engram.md`. Run on an Apple M5 Mac with 24 GB of memory.

```bash
python3 -m venv v && ./v/bin/pip install tiktoken
curl -LO https://huggingface.co/Qwen/Qwen4-35B-A3B/resolve/main/tiktoken.model
./v/bin/python ngram.py tiktoken.model ../../../content/posts
```

`ngram.py` reimplements `Qwen4MoeTextNGramEmbedding` from transformers. Its three multipliers, 16 table sizes and 16 offsets equal the 35 integers stored in the released checkpoint (checked 2026-12-17). The stored table has 160,003,584 rows of 128 values, padded from 160,003,086.

Result over 283 posts, 1,102,530 tokens:

| Measure | Result |
|---|---|
| Two-token keys seen before | 70.4% |
| Three-token keys seen before | 39.8% |
| Hit rate, cache of 524,288 rows (38 MB) | 42.4% |
| Hit rate, unlimited cache | 55.1% |
| Distinct rows used | 7,919,748 (570 MB) |
| 16 KB pages touched | 11.52 GB of 11.52 GB |
| Median post (3,555 tokens) | 3.2 MB of rows, 708 MB of pages |

Read timings use the previous lab's program at Qwen's sizes, `../2026-12-17--engram-lab/tiers <file> 64 16 8 1730000`:

| Median ms | Run 1 | Run 2 | Run 3 |
|---|---|---|---|
| 16 table reads of 16 KB, SSD | 0.231 | 0.202 | 0.242 |
| 16 table reads of 16 KB, RAM | 0.049 | 0.028 | 0.026 |
| 320 experts of 1.7 MB, SSD | 87.3 | 86.3 | 87.5 |
| 320 experts of 1.7 MB, RAM | 29.2 | 13.3 | 13.1 |

Arithmetic:

- Row: 11.52 GB / 160M = 72 bytes at 4-bit; 16 rows = 1.15 KB.
- Expert: UD-IQ4_XS has 17.7 GB of MoE weights over 256 × 40 = 10,240 experts, 1.73 MB each; 320 per token = 0.55 GB.
- Mac mini M6 estimate: 170 GB/s against an M4 Max (546 GB/s, 65 to 72 tok/s) and an M5 Max (614 GB/s, 91 tok/s) gives 20 to 25 tok/s.
