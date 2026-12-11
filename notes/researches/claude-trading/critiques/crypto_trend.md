# /critique code/strategies/crypto_trend.py (claude-opus-5-5, end_turn)

## stdout given

```
==============================================================================
 crypto trend   |   avg annual turnover: 10.6x   |   hold-out starts 2024-01-01
==============================================================================
                              years  CAGR %  Vol %  Sharpe  t-stat  MaxDD %  Hit rate %
crypto trend (net, full)       14.2   25.71  22.24    1.14    4.30   -41.33        32.2
crypto trend (net, last 30%)    4.3   16.76  21.53    0.83    1.71   -26.70        30.8
crypto trend (gross, full)     14.2   28.40  22.24    1.23    4.65   -39.34        32.4
benchmark (full)               14.2   31.71  59.73    0.76    2.88   -87.94        52.4
benchmark (last 30%)            4.3   -2.69  46.32    0.17    0.35   -68.34        51.1
------------------------------------------------------------------------------
 Sharpe needs roughly (2 / Sharpe)^2 years to be trusted. t-stat > 2 is the bare minimum.
 Ask Claude to stress-test this: https://github.com/RitOnchain/awesome-claude-trading/blob/main/backtesting/README.md
 More free quant tools: https://hft.md  ·  https://quants.md  ·  follow https://x.com/RitOnchain
```

## Critique

# Review: `code/strategies/crypto_trend.py`

## What I ran, and what I didn't

I can't execute code in this conversation. **I did not run `--synthetic`, and I have no synthetic numbers.** Everything below comes from reading the code and from the real-data output you pasted. Where I convert your numbers (for example, re-annualising them), I show the arithmetic so you can check it.

Please run `python code/strategies/crypto_trend.py --synthetic` and paste the output. Before you read it, know two things about the synthetic data (both from `qtlib.py` lines 39–47):

- **Vol targeting never activates.** Synthetic daily vol is about √(0.008² + 0.012²) ≈ 1.44%. Line 22 annualises that with √365 to about 27.6%. So 0.40 / 0.276 > 1 always gets clipped. On synthetic data, each asset's weight is always 0.5 when the MA filter is on. It is a pure MA test.
- **A small positive result is expected.** The generator builds in AR(1) persistence of 0.03 on purpose. A modest positive Sharpe on synthetic data is not proof of a bug. A *big* one would be.

---

## Verdict: **FIX**

This is not a reject:
- The idea has a published basis.
- The edge survives costs (net Sharpe 1.14 vs gross 1.23).
- The hold-out still beats buy-and-hold on a risk-adjusted basis.

It is also not a pass:
- The engine says it executes one bar later than it actually does.
- Every annualised number in the table uses the wrong calendar.
- The universe was picked with hindsight.
- The hold-out t-stat (1.71) fails the repo's own bar of 2.

---

## The numbers, corrected

`qtlib.py` line 26 hard-codes `TRADING_DAYS = 252`. Crypto trades 365 days a year, and the strategy's own vol target (line 22) uses √365. So the report disagrees with the strategy it is reporting on.

How the mismatch propagates:
- **Years** (line 103) are overstated by 365/252 = 1.448×.
- **Vol and Sharpe** (lines 105–106) are understated by √1.448 = 1.204×.
- **Turnover** (line 134) is understated by 1.448×.
- **t-stat is unaffected.** Sharpe × √years reduces to mean/std × √n.

Re-annualised from your output (approximate, since the inputs were rounded):

| | Reported | Corrected (365-day) |
|---|---|---|
| Strategy net, full: years / CAGR / vol / Sharpe | 14.2 / 25.7% / 22.2% / 1.14 | **9.8 / ~39% / ~26.8% / ~1.37** |
| Strategy net, hold-out | 4.3 / 16.8% / 21.5% / 0.83 | **~3.0 / ~25% / ~25.9% / ~1.00** |
| Benchmark, full | 31.7% / 59.7% / 0.76 | ~49% / ~72% / ~0.91 |
| Annual turnover | 10.6× | **~15.4×** |
| t-stat (full / hold-out) | 4.30 / 1.71 | unchanged |

What this means:
- The bug makes the strategy look *worse*, not better. That is the only reason it isn't the top issue.
- It does break the "(2/Sharpe)² years" trust heuristic printed at the bottom of the report. The hold-out needs about (2/1.0)² = 4 years. It has about 3.0, not 4.3.

**Net vs gross.** In reported units, costs take 0.09 Sharpe and about 2.7 points of CAGR. At ~15× turnover and 20 bps, the true cost drag is roughly 3%/yr. The edge is not a cost artifact, but see issue #5 for why the turnover figure is itself too low.

**Hold-out vs full sample.** This is a rough split that assumes similar vol in both periods. In-sample Sharpe ≈ (1.14×14.2 − 0.83×4.3) / 9.9 ≈ **1.27**, falling to **0.83** in the hold-out (reported units). That is about a 35% decay, with t = 1.71.

---

## Pitfall-by-pitfall

| # | Pitfall | Status | Where |
|---|---|---|---|
| 1 | Look-ahead | **FAIL (by the repo's own definition)** | `qtlib.py` 10, 81–82 vs 87–89 |
| 2 | Survivorship | **FAIL** | `crypto_trend.py` 14 |
| 3 | Costs | **Partial** | `crypto_trend.py` 18; `qtlib.py` 90 |
| 4 | Fills / capacity | Pass for BTC/ETH spot at sane size | — |
| 5 | Data snooping | **Unknown, unmeasured** | `crypto_trend.py` 15–16, 22 |
| 6 | Overfitting | Few parameters, but no plateau check | — |
| 7 | Out-of-sample | **Weak**: t = 1.71, and the hold-out is printed on every run | `qtlib.py` 123–127 |
| 8 | Sample / regime | Small number of independent trend episodes | — |
| 9 | Bad data | **Risk**: Yahoo aggregated crypto prices, never inspected | `qtlib.py` 65 |
| 10 | Risk | **Partial**: −41% max drawdown, no time-under-water | `qtlib.py` 107 |
| 11 | Beta / leverage | No leverage (gross ≤ 1), but **no beta regression**, and the benchmark isn't risk-matched | `crypto_trend.py` 23, 25 |
| 12 | Past repeats | Hold-out decay is visible; no kill-switch | — |

---

## Top issues, ranked by severity

### 1. The engine trades at the same close it computes the signal on, and its docs say otherwise. Severity: high, magnitude unmeasured

The claims:
- `qtlib.py` line 10: "Signals computed on day t are traded at the close of day t+1."
- Lines 81–82: "the first return it earns is t+lag → t+lag+1."

What the code actually does:
- Line 87: `held = weights.shift(1)`, so `held[t] = w[t-1]`.
- Line 89: `held[t]` multiplies `P[t]/P[t-1] − 1`.

So a weight computed from close t−1 (lines 21–22 use that close in both the MA and the vol estimate) earns the return *starting at that same close*. That is same-close execution.

`pitfalls.md` #1 lists "today's close to trade at today's close" as look-ahead bias. By the repo's own rules, this engine has it.

For crypto this is partly survivable. Yahoo's "close" is a 00:00 UTC snapshot, and you can compute the signal a few minutes earlier. A 50-day MA is also slow, so the bias is probably small. But "probably small" is not a number.

**Fix:**
- Expose `--lag` in `base_args`.
- Run the strategy at lag 1, 2 and 3.
- Correct the docstring to say what the code does: "signal at close t, executed at close t, first return is t→t+1."
- Treat lag = 2 as the honest headline number.

### 2. The universe was picked with hindsight. Severity: high, and the backtest can't measure it

Line 14 hard-codes `["BTC-USD", "ETH-USD"]`, the two biggest survivors of crypto as of today. In 2017–2018, a point-in-time "top coins" list included XRP, BCH, LTC, EOS, BSV and others. Later lists included LUNA and FTT, which went to zero.

A trend filter does partially protect you from coins that collapse, which is part of the bull case. But you haven't tested that; you've assumed it.

The benchmark (line 25) shares the same bias, so "beats the benchmark" doesn't clean it up.

**Fix:** use a point-in-time top-N universe by market cap, rebalanced monthly, including dead coins. CoinMarketCap historical snapshots or CryptoCompare can supply one. If you can't get that data, at least add XRP, LTC and BCH and see whether the result holds.

### 3. The hold-out doesn't clear the bar, and it isn't untouched. Severity: high

The evidence:
- Hold-out t = 1.71. The checklist requires ≥ 2, or ≥ 3 if you tried variants.
- Sharpe decayed from about 1.27 to 0.83 (reported units).
- `report()` (lines 123–127) prints the hold-out on every run. Anyone who has tweaked `--ma` or `--target-vol` while watching this table has been tuning on the hold-out.
- The t-stat assumes i.i.d. daily returns. Trend P&L is clustered into a few big episodes (2017, late 2020–21, and so on), so the effective sample is far smaller than about 3,600 days.

**Fix:**
- Gate hold-out printing behind an explicit flag.
- Report year-by-year stats.
- Bootstrap Sharpe with a block bootstrap (blocks of about 20 days or more) instead of trusting the i.i.d. t.

### 4. The 252-day annualisation is wrong for crypto. Severity: medium

The problem is at lines 26, 103, 105, 106 and 134; the corrected numbers are in the table above. Beyond the wrong figures, the reported vol (22%) can't be compared with the 40% per-asset target set on line 22, because they use different calendars.

**Fix:** add a `periods_per_year` argument to `stats()` and `report()`, and pass 365 from crypto scripts.

### 5. The cost model undercounts turnover, and there is a CLI bug. Severity: medium

- **Drift isn't charged.** `qtlib.py` line 90 charges only for changes in *target* weight. With 3–5% daily crypto moves, actual holdings drift away from target every day. Line 23 re-targets daily, so rebalancing back is real trading that costs nothing in this backtest. True turnover is higher than the ~15× shown. I haven't measured by how much.
- **`--cost-bps 10` is silently ignored.** Line 18 replaces any value equal to 10 with 20, so you cannot test 10 bps. Make the default `None`.
- **Perps would cost more.** If you'd implement this with perps rather than spot, funding is highest exactly when trends are "on" (crowded longs). No funding is modelled.
- **Vol-target churn is unmanaged.** Small weight changes from the EWM vol estimate generate trades with little purpose. A rebalance band (for example, only trade if |Δw| > 0.05) would cut this.

**Fix:**
- Compute turnover from drifted holdings.
- Run at `--cost-bps 40`, which you can do today.
- Add a funding series if you plan to use perps.

### 6. There is no alpha/beta test, and the benchmark isn't comparable. Severity: medium

- The strategy is long-only with gross ≤ 0.5 per asset, so it carries meaningful crypto beta.
- The benchmark (line 25) is a daily-rebalanced 50/50 basket with zero costs and roughly 3× the strategy's vol. Comparing CAGRs across 22% vol and 60% vol is meaningless.
- The real question is whether *timing* adds anything beyond a static, vol-matched allocation to crypto.

**Fix:** regress net returns on benchmark returns and report alpha, its t-stat, and beta. Also compare against a static, vol-matched BTC/ETH allocation.

### 7. The parameters are unvalidated. Severity: medium

The free choices are the MA length (50), the target vol (0.40), the EWM span (30) and the cost override (20). They are round numbers, which is good, but there is no plateau check.

**Fix:** run a grid of MA ∈ {20, 50, 100, 150, 200} × target vol ∈ {0.2, 0.4, 0.6}. You want a plateau, not a spike at 50.

### 8. The data has never been inspected. Severity: low to medium

- Yahoo crypto prices are an aggregated reference rate, not an exchange where you can actually trade.
- There's no check for bad ticks, for example a move > 30% that reverses the next day.

**Fix:** cross-check against Coinbase or Kraken daily candles at the same UTC cut.

### 9. Minor issues

- **Hit rate is misleading.** Line 116 counts flat-in-cash days (return = 0) as losses. That is why the hit rate is 32%. Report it on invested days only.
- **Sample start coincides with a trend.** Line 93 starts the sample on the first day with a non-zero position, which by construction is the first day a trend is "on."
- **The `--help` text is truncated.** Line 14 uses `__doc__.splitlines()[1]`, a half sentence ending in "document strong".
- **No risk-free rate.** Sharpe ignores it, and cash earns 0% while flat. These roughly offset, but neither is modelled.
- **Drawdown reporting is thin.** −41% max drawdown on ~27% true vol, with no time-under-water figure. Check whether you'd actually sit through it.

---

## The 3 tests to run next

### 1. Execution lag + correct annualisation (implement first)

The change:
- Add `--lag` (default 1) and `periods_per_year` to `qtlib`.
- Make crypto scripts pass 365.
- Fix the line-18 cost override.
- Correct the backtest docstring.
- Run lags 1, 2 and 3 on real data and on `--synthetic`.

Pass criteria, which I'm setting now before seeing any results:
- Net Sharpe at lag 2 is within 0.15 of lag 1.
- Synthetic full-sample t < 2.

### 2. Robustness grid + universe expansion

- MA × target-vol grid with net Sharpe heatmaps for the full sample and the hold-out.
- Then rerun on a wider (ideally point-in-time) universe.

Pass: a broad plateau, and the result doesn't depend on BTC/ETH specifically.

### 3. Alpha, attribution and costs

- Regress net returns on a vol-matched BTC/ETH benchmark; report alpha t and beta.
- Year-by-year stats, plus stats with the best two calendar years removed.
- Rerun at 2× costs with drift-aware turnover.

Pass: alpha t > 2, the edge isn't one or two years, and it survives doubled realistic costs.

---

**Do you want me to implement test 1?** The changes are confined to `qtlib.py` (`backtest` docstring, `stats`/`report` signatures, `base_args`) and `crypto_trend.py` lines 18 and 24–25. The defaults stay backward-compatible, so the equity scripts behave exactly as before. You'd then run lag 1/2/3 and `--synthetic` and paste the output. I won't guess the results.