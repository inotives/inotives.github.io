---
title: "Engram lab: one token's reads from RAM and SSD"
date: 2026-12-17
---

# Engram lab

Test behind `content/posts/2026-12-17-deepseek-engram-magnitude-memory-tiers.md`. Run on an Apple M5 Mac with 24 GB of memory and a 1 TB SSD (macOS 27.2.1).

```bash
cc -O2 -o tiers tiers.c -lpthread
./tiers /path/to/blob.bin 64   # writes a 64 GB file the first time; delete it afterwards
```

It times the reads DeepSeek V4.1 Flash needs for one token, with no model running: 48 small Engram reads (2 tables × 3 n-gram orders × 8 heads), and 240 expert reads of 8.5 MB (40 layers × 6), six at a time.

| Median ms | Run 1 | Run 2 | Run 3 |
|---|---|---|---|
| Engram, SSD, 4 KB reads | 0.627 | 0.445 | 0.447 |
| Engram, SSD, 16 KB reads | 0.663 | 0.444 | 0.474 |
| Engram, RAM, 16 KB reads | 0.115 | 0.052 | 0.063 |
| Experts, SSD | 318.5 | 306.1 | 307.0 |
| Experts, RAM (copy) | 38.3 | 33.4 | 33.0 |

Arithmetic used in the post:

- Expert: 3 × 5,120 × 2,304 = 35.4M parameters; 384 × 40 = 15,360 of them, 543.6B in total.
- The 248.8 GB GSQ-RCO IQ2_XXS build minus the 110.6 GB Engram table minus about 8 GB of always-used weights (DeepInfer-Mac keeps 7.6 GiB resident) leaves about 130 GB, or 8.5 MB per expert and 2.03 GB per token.
- Engram row: 110.6 GB / 768M rows = 144 bytes; 48 rows = 6.9 KB.
- Share served from memory: 1 − (logged SSD bytes per token / 2.03 GB).
- Engram's share of inactive parameters: 196 / (748 − 16) = 27%.
