# /critique code/strategies/momentum_cross_sectional.py (claude-opus-5-5, end_turn)

## stdout given

```
==============================================================================
 XS momentum 12-1   |   avg annual turnover: 11.4x   |   hold-out starts 2020-09-02
==============================================================================
                                  years  CAGR %  Vol %  Sharpe  t-stat  MaxDD %  Hit rate %
XS momentum 12-1 (net, full)       20.8   -6.05  24.68   -0.13   -0.59   -86.23        51.1
XS momentum 12-1 (net, last 30%)    6.2   -4.63  25.06   -0.06   -0.16   -42.33        52.1
XS momentum 12-1 (gross, full)     20.8   -4.97  24.68   -0.08   -0.37   -83.72        51.2
benchmark (full)                   20.8   10.48  20.87    0.58    2.66   -55.14        54.4
benchmark (last 30%)                6.2   15.63  17.14    0.93    2.33   -19.95        53.9
------------------------------------------------------------------------------
 Sharpe needs roughly (2 / Sharpe)^2 years to be trusted. t-stat > 2 is the bare minimum.
 Ask Claude to stress-test this: https://github.com/RitOnchain/awesome-claude-trading/blob/main/backtesting/README.md
 More free quant tools: https://hft.md  ·  https://quants.md  ·  follow https://x.com/RitOnchain
```

## Critique

# Review: `code/strategies/momentum_cross_sectional.py`

**I did not run anything.** I can't execute code here. The only numbers below come from the Yahoo output you pasted, plus arithmetic on those numbers. I have **no `--synthetic` result**. You need to run it:

```
python code/strategies/momentum_cross_sectional.py --synthetic
```

## Verdict: **REJECT** the strategy. **FIX** the library.

There is no edge to fix. Before costs, over 20.8 years, the Sharpe is −0.08 with a t-stat of −0.37. The library's shortcuts (free daily rebalancing, no borrow fees) make results look better, not worse. Fixing them can only lower these numbers. If you now search lookbacks or universes until something turns positive, you are committing pitfall #5.

---

## What the numbers say

I checked that the engine's output is internally consistent:

| | Net | Gross |
|---|---|---|
| Arithmetic mean (Sharpe × vol) | ≈ −3.2%/yr | ≈ −2.0%/yr |
| Volatility drag (σ²/2, σ = 24.7%) | ≈ −3.0%/yr | ≈ −3.0%/yr |
| Implied CAGR | ≈ −6.2% (printed −6.05) | ≈ −5.0% (printed −4.97) |

- **Gross vs net:** the gap is about 1.1%/yr, which matches 11.4× turnover × 10 bps. Costs are not why this loses. The signal is already negative before costs, so "doubling costs" is a moot test.
- **Full sample vs hold-out:** Sharpe is −0.13 vs −0.06, and t-stats are −0.59 vs −0.16. Both are indistinguishable from zero. By the script's own rule of thumb, (2/Sharpe)², confirming a Sharpe of 0.13 would take about 240 years.
- **Wealth:** a −6.05% CAGR over 20.8 years leaves about 27% of starting capital. That is a ~73% cumulative loss, with an 86% peak-to-trough drawdown.
- **Risk:** volatility is 24.7%. That is higher than the 20.9% of the long-only universe it is "neutral" against. A dollar-neutral book should not be riskier than the market it hedges. This is concentration, not alpha.

---

## The 12 pitfalls

Line numbers refer to `momentum_cross_sectional.py` (**M**) and `qtlib.py` (**Q**).

| # | Pitfall | Status | Detail |
|---|---|---|---|
| 1 | Look-ahead | **Pass here, but the library mislabels its timing** | M23: the signal ends at t−21, so it is known a month early. However, Q87–89 (`held = weights.shift(1)`, multiplied by the close t→t+1 return) means weights decided at close *t* are filled at close *t*. Q10 and Q81–82 claim t+1 execution, which is false. Harmless for this strategy, but optimistic for any signal that uses the close of day *t* (e.g. reversal). |
| 2 | Survivorship | Minor, and it flatters the result | M14 is a list picked in hindsight from ETFs alive today (SMH, XBI). Any bias would make the result look better, so the real outcome is worse. |
| 3 | Costs | **Partial** | 10 bps flat (Q91). No borrow fee on a 1× short book. Q87–90 holds weights constant every day, which means the portfolio is silently rebalanced daily for free. Only changes in the target are charged, so real turnover is understated. |
| 4 | Fills / capacity | OK at small size | Liquid ETFs. Borrow on KRE/XME/XBI can tighten in stress, which is exactly when the shorts matter. |
| 5 | Data snooping | Pass, for now | 252/21/0.2 are textbook defaults. This stays a pass only if nobody tunes them after seeing this output. |
| 6 | Overfitting | Pass | Three parameters, all standard. |
| 7 | Out-of-sample | Weak | Q123 is a fixed 70/30 split. Nothing was tuned, so it is really just a sub-period. It is also no longer untouched: we have both seen it. |
| 8 | Sample length | Pass | 20.8 years, covering 2008–09, 2020, and 2022. |
| 9 | Bad data | **Partial** | No data checks at all. Q65 uses `end=None`, so results drift as Yahoo re-adjusts history. Not reproducible. |
| 10 | Risk | **Fail** | No volatility targeting, 3 names per leg, 24.7% vol, −86% max drawdown. |
| 11 | Hidden beta | **Fail (unchecked)** | Q160–169 is dollar-neutral, not beta-neutral. The M26 benchmark is long-only equal-weight, which is the wrong comparison for a long/short book. Nobody regressed returns on the market. |
| 12 | Past repeats | **Fail** | No economic story in the file, and no account of who is on the other side. The data says it didn't repeat. |

---

## Top issues, ranked by severity

**1. No edge (M23–25).** Gross t-stat is −0.37 over 250 monthly rebalances.
*Fix:* none in code. Reject it. If you want to revisit, write the hypothesis down first and test it on a different universe (see Test 3), not on this one.

**2. Wrong benchmark, unhedged beta (M24, M26).** Comparing a long/short book to a long-only basket (Sharpe 0.58) tells you nothing about alpha. Dollar-neutral sector momentum carries time-varying beta. After selloffs, it tends to be long defensives and short high-beta losers (financials, energy, metals), which is the classic momentum-crash setup. The −86% drawdown is consistent with that, but I haven't verified it.
*Fix:* use zero/cash as the benchmark. Regress returns on the market, both overall and in rebounds. Beta-neutralise the legs or volatility-scale the book.

**3. Concentration and overlapping assets (M14, M20).** With top = 0.2 and 15 names, you hold 3 long and 3 short. Several ETFs are nested inside each other: SMH⊂XLK, KRE⊂XLF, XME⊂XLB, XBI⊂XLV, ITB≈XLY. A "3-name" leg can be one sector bet doubled. That explains vol above the market's.
*Fix:* use non-overlapping sectors (the 11 SPDR sectors only, or Fama-French industries), rank-weight instead of picking a top/bottom bucket, and use inverse-vol or volatility-targeted legs.

**4. Cost model is optimistic (Q87–91).** Rebalancing drift back to target weights every day is free, and shorts pay no borrow.
*Fix:* let weights drift between rebalances and charge the actual trades. Add a borrow fee (e.g. 30–50 bps/yr) on short notional.

**5. Execution-timing docstring is false (Q10, Q81–82 vs Q87).** `shift(1)` fills at the signal-day close.
*Fix:* either change the default to `lag=2`, or correct the docstring. Then add a test that confirms results barely change between lag=1 and lag=2 for this strategy.

**6. Not reproducible (Q65, M22).** The end date is not pinned and data is not cached.
*Fix:* pin `--end`, cache to parquet, and log a data hash with each run.

---

## The 3 tests to run next

**Test 1: Beta and crash decomposition.**
- Regress monthly net returns on the market: α, β, and t(α).
- Add Daniel–Moskowitz conditional terms: market return × a dummy for "bear market over the past 24 months".
- Add a rolling 12-month beta, and show the dates of the −86% drawdown.

This answers the key question: is this "no alpha", or "some alpha buried under a beta that flips against you in rebounds"? Only the second can be rescued, by hedging, without snooping.

**Test 2: Placebo and noise checks.**
- Run `--synthetic` (still owed).
- Run a random-rank placebo: shuffle the scores across assets each month, 1,000 times, on the real prices, with the same 3×3 structure and costs.

This shows where −0.13 falls in the distribution of "random 3-long/3-short sector books". My guess is that it sits mid-distribution, i.e. pure noise plus cost drag, but that is a guess, not a result.

**Test 3: Replicate on a universe you didn't pick in hindsight.**
- Run the same unmodified 12-1 rule on the Fama-French 49 industry portfolios (point-in-time, long history).
- Report three sub-periods: pre-2000, 2000–2012, and 2012 onward.
- Also run the 11 non-overlapping SPDR sectors.

Fix the parameters in advance and report every variant you run. If it works pre-2000 and dies afterwards, the story is "edge decayed", not "fix the code".

---

**Do you want me to implement Test 1?** The plan is a standalone `code/tests/beta_decomposition.py`. It would reuse `load_prices`/`backtest`, resample returns to monthly, and print α/β with Newey-West t-stats, the conditional bear-market beta, and the drawdown window. It changes no existing files.