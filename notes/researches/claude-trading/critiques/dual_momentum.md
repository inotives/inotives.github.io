# /critique code/strategies/dual_momentum.py (claude-opus-5-5, end_turn)

## stdout given

```
==============================================================================
 dual momentum   |   avg annual turnover: 3.7x   |   hold-out starts 2021-07-21
==============================================================================
                               years  CAGR %  Vol %  Sharpe  t-stat  MaxDD %  Hit rate %
dual momentum (net, full)       17.9    7.42  16.08    0.53    2.22   -33.72        54.0
dual momentum (net, last 30%)    5.4    6.36  15.29    0.48    1.11   -25.81        52.6
dual momentum (gross, full)     17.9    7.82  16.08    0.55    2.32   -33.72        54.1
benchmark (full)                17.9   14.35  17.78    0.84    3.57   -33.72        55.2
benchmark (last 30%)             5.4   11.60  17.16    0.73    1.68   -24.50        53.7
------------------------------------------------------------------------------
 Sharpe needs roughly (2 / Sharpe)^2 years to be trusted. t-stat > 2 is the bare minimum.
 Ask Claude to stress-test this: https://github.com/RitOnchain/awesome-claude-trading/blob/main/backtesting/README.md
 More free quant tools: https://hft.md  ·  https://quants.md  ·  follow https://x.com/RitOnchain
```

## Critique

# Review: `code/strategies/dual_momentum.py`

**I did not run anything.** I can't execute code in this conversation. Every number below comes from the Yahoo run you pasted. I have no `--synthetic` results and won't guess them. Run `python code/strategies/dual_momentum.py --synthetic` and paste the output. See the caveat at the end for why that test is weak for this strategy.

---

## Verdict: **REJECT**, unless test #1 below rescues it

As an alpha source, it fails on the evidence you have. As code, it's a "fix": there are real bugs, but none of them is what kills it.

What the run says:

| | Strategy (net) | SPY | |
|---|---|---|---|
| CAGR, full | 7.42% | 14.35% | Half the return |
| Sharpe, full | 0.53 | 0.84 | Worse risk-adjusted |
| Vol, full | 16.08% | 17.78% | Barely lower |
| MaxDD, full | **−33.72%** | **−33.72%** | **Identical to two decimals** |
| MaxDD, hold-out | −25.81% | −24.50% | Worse than the benchmark |
| t-stat, hold-out | 1.11 | 1.68 | Indistinguishable from noise |

Dual momentum has one selling point: it gives up some upside to sidestep bear markets. Here it gave up half the upside and sidestepped nothing.

- **2020:** SPY's −33.72% max drawdown over this window is the Covid crash. The strategy's drawdown matches to the basis point. That strongly implies it was fully long SPY from the Feb 2020 peak to the March trough. This is an inference from the matching numbers; the equity curve (`--plot`) will confirm it.
- **2022:** The hold-out drawdown is worse than SPY's. That is most likely 2022, when the "safe" asset (AGG) fell alongside stocks.

Costs are not the problem. Gross minus net is 0.40%/yr. That matches 3.7x turnover × 10 bp, which is already generous for SPY/AGG.

---

## Pitfall-by-pitfall

Line numbers refer to `dual_momentum.py` unless prefixed `qtlib`.

| # | Pitfall | Status | Evidence |
|---|---|---|---|
| 1 | Look-ahead | **FAIL (small here, repo-wide)** | qtlib 87–89: `held = w.shift(1)` times `pct_change()` means a weight decided on close *t* earns close *t* → close *t+1*. That is execution **at the signal's own close**. The docstring claims t+1 (qtlib 10, 82); the code does not do it. Line 18's signal uses close *t*. |
| 2 | Survivorship | Pass | Four mega-cap ETFs. Residual risk is hindsight in picking the "US vs intl" pairing. |
| 3 | Costs | Pass | 10 bp per unit of turnover is conservative for these ETFs. Doubling costs won't change the verdict. Taxes are not modelled, which matters if this is for a taxable account. |
| 4 | Fills/capacity | Pass* | Liquidity is a non-issue. *The same-close fill from #1 is still unrealistic. |
| 5 | Data snooping | Warn | The 12-month lookback is the literature default, which is good. But the strategy was published in 2014 and designed on data that overlaps 2009–2013 here, so part of the "full sample" is the author's in-sample. Line 25 also deviates from GEM (issue 5 below). |
| 6 | Overfitting | **Untested risk** | Few parameters, but it switches 100% of the book into one asset on one day per month (lines 26–27, qtlib 153–157). Results depend on which day of the month you check. Nobody has measured that dependence. |
| 7 | Out-of-sample | Weak | The hold-out exists, but 5.4 years at Sharpe 0.48 needs roughly 17 years to mean anything (the repo's own rule). The real out-of-sample period is post-2014. |
| 8 | Short / one-regime | **FAIL** | Line 14 starts in 2008. BIL only exists from 2007. The 252-day warm-up (line 18) pushes the first trade to about Jan 2009, after the GFC. The sample has **zero prolonged bear markets**, the only regime this strategy exists for. It contains only a V-shaped crash (2020) and a joint stock–bond selloff (2022), the two worst cases for 12-month trend. |
| 9 | Bad data | Warn | `auto_adjust=True` gives total returns, which is good. EFA trades at the NY close while its underlying markets closed hours earlier, so its prices are stale. Line 22 doesn't guard NaN bills: `x > NaN` is False, so it silently goes to bonds. The final partial month is treated as a month-end (qtlib 148–150). |
| 10 | Ignoring risk | **FAIL** | Drawdown reduction was zero in the full sample and negative in the hold-out. Vol is only 1.7 points lower than SPY's. |
| 11 | Hidden beta | Not checked | No regression is run. The strategy is long SPY most of the time, so most of its return is probably beta. Test it. |
| 12 | Past repeats | Warn | The economic story (time-series momentum, slow reaction to bear markets) is legitimate. The hold-out is weaker than the full sample, and the crash-protection story failed in both crises it encountered. |

---

## Top issues, ranked

**1. No reason to exist on this evidence.** It loses to buy-and-hold on CAGR and Sharpe, and it matches or loses on drawdown.
- Fix: there is no code fix. Evaluate it for what it claims to be: a tail-hedge overlay against a **vol-matched static SPY/AGG blend**, not against zero.

**2. The sample excludes the regime the strategy is designed for** (line 14, plus BIL's 2007 inception, plus the warm-up in line 18). You cannot accept or reject a bear-market filter using a sample with no bear market.
- Fix: rebuild with long-history proxies (test 1 below), and split results at the 2014 publication date.

**3. The t-stat tests the wrong null** (qtlib 108). A t of 2.22 says "a long-only stock/bond portfolio had positive returns", which is true of almost anything long-only over 2009–2026.
- Fix: test **active return versus the benchmark or a static blend**, and use a block bootstrap on the Sharpe difference.

**4. Rebalance timing luck** (lines 26–27, qtlib 153–157). With all-in switching on one day a month, the 2020 result depends on whether your check landed before or after Feb 19.
- Fix: run all 21 day-of-month offsets and report the spread. For production, split the book into tranches (for example 4 weekly sub-books).

**5. Deviation from the cited paper, line 25.** As GEM is usually specified, the absolute-momentum check is *US equities vs T-bills*. The code checks the *winner* vs bills instead. These diverge when international beats the US, US is below bills, and international is above bills: GEM goes to bonds, this code goes to international.
- Fix: `target = winner if mom.at[t, us] > mom.at[t, bills] else bonds`. Check this against `strategies/multi-asset/dual-momentum.md` and the book.

**6. Execution timing is mislabelled across the whole library** (qtlib 87–89 vs docstring lines 10, 82). It's minor for monthly 12-month signals. It is serious for the daily reversal strategies elsewhere in the repo.
- Fix: default to `lag=2`, or trade at the next open, and correct the docstring.

**7. Minor issues:**
- No NaN guard on `mom[bills]` (line 22).
- Sharpe is computed on raw rather than excess returns (qtlib 106). This flatters any strategy that sits in cash or bonds part of the time.
- EFA closing prices are stale relative to its underlying markets.

---

## The 3 tests to run next

**Test 1: Long history plus a post-publication split. This is the only test that can overturn the verdict.**
- Proxies (verify inception dates and adjusted-close quality; yfinance mutual-fund distributions are sometimes broken):
  - VFINX for US equities
  - VGTSX for international (from 1996)
  - VBMFX for bonds
  - Bills built from `^IRX` (yield converted to a daily return, `yld/100/252`), because a yield is not a price, so the current price-ratio momentum can't use it directly
- Run from about 1997 so the sample covers 2000–02 and 2008.
- Report three periods separately: pre-2014, post-2014, and drawdowns in each crisis.
- Run both the line-25 spec as written and the GEM spec.
- **Kill rule:** if it doesn't materially cut drawdown in 2000–02 and 2008 versus a vol-matched static blend, reject for good.

**Test 2: Timing and execution robustness.**
- Rebalance offsets of 0–20 trading days into the month, crossed with `lag ∈ {1, 2}`.
- Print the distribution of CAGR, Sharpe, MaxDD and 2020 drawdown, plus the result of a 4-tranche portfolio.
- If the spread across offsets is wider than the gap to the benchmark, the backtest's headline numbers are luck.

**Test 3: Alpha versus a fair benchmark.**
- Regress net returns on SPY and AGG to get alpha, betas and the alpha t-stat.
- Compare against a static SPY/AGG mix scaled to the same vol.
- Use a stationary block bootstrap on the Sharpe difference.
- No significant alpha means no allocation.

**Implementing test 1** would mean:
- moving lines 18–26 into a `signal(px, us, intl, bonds, bills, gem_spec=False)` function, without changing current behaviour;
- adding a bills-from-yield loader;
- adding `code/tests/dual_momentum_long_history.py`, which prints the three-period table, the per-crisis drawdowns and the static-blend comparison through `report()`.

Say yes and I'll write it.

---

**Synthetic-run caveat:** `--synthetic` is a weak sanity check for this strategy, for two reasons:
- The fake "BIL" is a random walk with roughly 23% annualised vol (qtlib 41–44), so the absolute-momentum filter becomes "beat another random stock".
- The generator deliberately injects autocorrelation (qtlib 47), so a trend rule is supposed to find something.

A clean synthetic result won't reassure me. A brilliant one would point to a bug.