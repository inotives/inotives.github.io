# /critique code/strategies/gtaa_trend_filter.py (claude-opus-5-5, end_turn)

## stdout given

```
==============================================================================
 GTAA 10-month filter   |   avg annual turnover: 1.9x   |   hold-out starts 2021-03-16
==============================================================================
                                      years  CAGR %  Vol %  Sharpe  t-stat  MaxDD %  Hit rate %
GTAA 10-month filter (net, full)       19.1    4.21   8.06    0.55    2.41   -17.09        54.1
GTAA 10-month filter (net, last 30%)    5.7    4.66   7.54    0.64    1.54    -9.37        52.8
GTAA 10-month filter (gross, full)     19.1    4.41   8.06    0.58    2.51   -17.01        54.2
benchmark (full)                       19.1    5.92  14.66    0.47    2.03   -45.74        54.1
benchmark (last 30%)                    5.7    8.06  10.77    0.77    1.85   -18.15        54.4
------------------------------------------------------------------------------
 Sharpe needs roughly (2 / Sharpe)^2 years to be trusted. t-stat > 2 is the bare minimum.
 Ask Claude to stress-test this: https://github.com/RitOnchain/awesome-claude-trading/blob/main/backtesting/README.md
 More free quant tools: https://hft.md  ·  https://quants.md  ·  follow https://x.com/RitOnchain
```

## Critique

# GTAA 10-month filter: review

**What I ran:** nothing. I can't execute code in this conversation, so I did **not** run `--synthetic` and have no synthetic numbers. Every number below comes from the Yahoo output you pasted (run on 2026-12-11) or is a labelled back-of-envelope estimate. Before trusting anything here, run:

```
python code/strategies/gtaa_trend_filter.py --synthetic
```

---

## Verdict: **FIX** (and do not pitch it as alpha)

The code doesn't lie much, and the results aren't suspiciously good. That counts in its favour. Two other points also help it:

- Its sample (2007 to 2026) starts after the period the published idea was built on.
- The hold-out shows no decay versus full sample (Sharpe 0.64 vs 0.55).

But the backtest doesn't support the claim that this is a strategy worth allocating to:

| | CAGR | Sharpe (rf = 0) | MaxDD |
|---|---|---|---|
| Strategy, full | 4.21 | 0.55 | −17.09 |
| Benchmark, full | 5.92 | 0.47 | −45.74 |
| Strategy, hold-out | 4.66 | **0.64** | −9.37 |
| Benchmark, hold-out | 8.06 | **0.77** | −18.15 |

- It **loses on return in both windows** and **loses on Sharpe in the only hold-out**.
- The full-sample Sharpe edge (0.55 vs 0.47) is small, and is almost certainly not statistically distinguishable. That needs testing, not asserting.
- What it actually sells is **drawdown reduction**, and that case rests largely on one event (the benchmark's −45.7% is almost certainly 2008–09).
- There are also several engine-level problems (below) that distort the comparison in both directions.

---

## Pitfall-by-pitfall

| # | Pitfall | Status | Where |
|---|---|---|---|
| 1 | Look-ahead | ⚠️ **Fails its own stated rule**, mild impact here | qtlib L87–89 vs L10, L82 |
| 2 | Survivorship | ✅ Low risk. 5 liquid ETFs, all trading before 2007; asset classes fixed by the original study | gtaa L12 |
| 3 | Costs | ✅ Adequate. 10 bp × 1.9x ≈ 19 bp/yr, matching the gross→net gap (4.41→4.21). ⚠️ Free daily rebalancing not charged | qtlib L89–90 |
| 4 | Fills / capacity | ⚠️ Fills at the same close that generates the signal (see #1). Size is a non-issue for these ETFs | qtlib L87–89 |
| 5 | Data snooping | ✅ Mostly. 10-month MA is the published default, not tuned here. Plateau still unverified | gtaa L16 |
| 6 | Overfitting | ✅ Two parameters (MA length, asset list); hold-out does not decay | — |
| 7 | No OOS | 🟡 Hold-out exists but t = 1.54. It is untouched only because nothing was tuned | qtlib L123 |
| 8 | Short / one-regime sample | ❌ **Main weakness.** The edge vs benchmark is likely concentrated in 2008. Hold-out (2021–26) favours the benchmark | — |
| 9 | Bad data | ⚠️ Silent NaN → cash for 210 days; no NaN check | gtaa L19, qtlib L69 |
| 10 | Ignoring risk | 🟡 MaxDD reported, but cash earns 0% and Sharpe uses rf = 0 | gtaa L20, qtlib L106 |
| 11 | Hidden beta | ❌ Not measured. Long-only, so most of the return is beta. No regression vs benchmark | — |
| 12 | Past repeats | 🟡 Plausible economic story (underreaction, time-varying risk premia). But monthly filters are slow in V-shaped crashes; 2020 wasn't checked | — |

---

## Top issues, ranked by severity

### 1. No demonstrated edge over the benchmark; the case rests on one crash
**Evidence:**
- Strategy CAGR trails the benchmark by 1.7 pp in the full sample and 3.4 pp in the hold-out.
- Hold-out Sharpe trails as well: 0.64 vs 0.77.
- The full-sample t-stat of 2.41 is **vs zero**, not vs the benchmark. For a long-only, mostly invested book, that mostly measures the asset-class risk premium, not the timing skill.

**Partly just lower exposure.** Strategy vol is 8.06% vs 14.66%. A static ~55% benchmark / 45% cash mix would have roughly the same vol. Its Sharpe would equal the benchmark's (Sharpe is scale-invariant), and its drawdown would be very roughly in the −25% range. So the honest comparison is **−17% vs roughly −25%** at matched vol, not −17% vs −46%. That −25% is my linear estimate, not a computed result; test 1 below computes it properly.

**Fix:** evaluate it as a risk overlay:
- alpha/beta regression of strategy excess returns on benchmark excess returns, with HAC (Newey-West) t-stats;
- a vol-matched static benchmark;
- sub-period stats, including ex-2008.

### 2. Cash earns 0%, and Sharpe uses rf = 0 (gtaa L20, qtlib L106)
- `above / px.shape[1]` leaves unallocated sleeves at 0% return. The original rule holds T-bills when out.
- In 2023–2025 T-bills yielded roughly 4–5%, which is exactly inside your hold-out.
- So the strategy's return is **understated**, and both Sharpes are **overstated** because they don't subtract the risk-free rate.

These two errors push in opposite directions, and you can't know the net effect without fixing both.

**Fix:**
- Add a cash leg (`^IRX`/100/252 lagged one day, or BIL) for `1 − sum(weights)`.
- Compute Sharpe on returns in excess of T-bills, for both strategy and benchmark.

### 3. The engine trades at the signal's own close, despite saying t+1 (qtlib L87–89)
- `held = weights.shift(1)` multiplied by `pct_change()` means weights decided at close *t* earn close *t* → *t+1*.
- That is execution **at close t**, the same print the signal was computed from.
- The header (L10: "traded at the close of day t+1") and docstring (L82: "first return it earns is t+lag → t+lag+1") are both wrong by one bar.

**Impact:**
- **Here:** for a monthly 210-day MA, it only matters for assets sitting near the threshold at month-end, so it is probably small.
- **Repo-wide:** it's a real bug for every script, and it would be serious for the short-term reversal strategy.

**Fix:** call `backtest(px, w, a.cost_bps, lag=2)` here. Better, fix the library so `lag=1` really means "fill at close t+1", or fill at the t+1 open via `with_open=True`.

### 4. Weights snap back to target every day, for free (qtlib L89–90)
- Holding `held` constant between month-ends makes the backtest a **daily-rebalanced** constant-weight book.
- A real account drifts between rebalances.
- Turnover only counts target changes, so drift-correction trades at month-end are never charged.

**Impact:** small for 5 ETFs, but it distorts gross return and understates turnover.

**Fix:** drift weights by `(1 + r)` between rebalance dates, renormalise, and charge turnover against the drifted weights.

### 5. NaNs silently become "go to cash" (gtaa L19)
- `px.rolling(210).mean()` defaults to `min_periods=210`. One missing price in a column makes the MA NaN for the next 210 rows.
- `px > NaN` evaluates to `False`, so that asset is forced to cash for ~10 months with no warning.
- `dropna(how="all")` (qtlib L69) keeps partially missing rows, so this can happen.
- The same mechanism treats the warm-up period as a "below MA" signal. That's harmless here only because `backtest` trims leading zero rows (L93).

**Fix:**
- `assert px.isna().sum().sum() == 0` after loading, or forward-fill with a limit.
- Make the signal `NaN` (not `False`) where the MA is undefined.

### 6. Minor issues
- **gtaa L22:** `buy_hold` is mislabelled. It's a daily-rebalanced, cost-free equal-weight portfolio, not buy-and-hold. It's a fine comparator, but name it correctly.
- **qtlib L150:** `month_ends` treats the last row of the current, unfinished month (2026-12-11 in your run) as a month-end. Negligible in a backtest, but **dangerous if anyone uses this script to generate live signals**: it would trade a mid-month signal.
- **qtlib L116:** hit rate counts 0%-return cash days as misses. Cosmetic.
- **Taxes:** every exit realises gains, often short-term. That isn't in the backtest. It's relevant if this runs in a taxable account.

---

## The 3 tests to run next

**Test 1: Alpha or just de-risking? (implement first)**
- Add a T-bill cash leg for unallocated weight.
- Compute everything in excess of T-bills.
- Regress strategy excess returns on benchmark excess returns (alpha, beta, Newey-West t-stats, full sample and hold-out).
- Add a vol-matched static benchmark (benchmark × β, the rest in T-bills) and compare Sharpe and MaxDD head-to-head.
- **Kill criterion:** alpha t < 2 *and* the drawdown advantage over the vol-matched static mix is small. Then it's a costly way to hold less risk.

**Test 2: Robustness grid and one-event dependence**
- MA ∈ {120, 150, 180, 210, 240, 270, 300} × lag ∈ {1, 2, 5}, to look for a plateau rather than a spike.
- Stats by sub-period: 2007–09, 2010–19, 2020–26.
- Stats with 2008–09 excluded.
- Explicit check of the Feb–Apr 2020 crash: did a monthly filter react too late and then sell near the bottom?

**Test 3: Noise and placebo**
- Run `--synthetic` across ~50 seeds and look at the distribution of strategy minus equal-weight Sharpe on pure noise.
- Placebo timing: go to cash in randomly chosen months, matching the strategy's real fraction of time in cash, across 1,000 draws.
- **Pass criterion:** the real trend timing sits in the top ~5% of the placebo distribution. If it doesn't, the timing adds nothing beyond holding less exposure.

**Want me to implement Test 1?** It would add a standalone script that:
- reuses `qtlib`;
- pulls `^IRX` from Yahoo;
- runs with `lag=2` so the execution bug doesn't contaminate the answer.

It won't modify `qtlib.py`. I'll write it on your go-ahead. You'll need to run it and paste the output, since I can't execute it here.