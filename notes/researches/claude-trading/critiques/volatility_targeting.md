# /critique code/strategies/volatility_targeting.py (claude-opus-5-5, end_turn)

## stdout given

```
==============================================================================
 vol-targeted   |   avg annual turnover: 9.0x   |   hold-out starts 2020-05-11
==============================================================================
                              years  CAGR %  Vol %  Sharpe  t-stat  MaxDD %  Hit rate %
vol-targeted (net, full)       21.9   10.37  15.07    0.73    3.42   -35.75        54.9
vol-targeted (net, last 30%)    6.6   13.28  15.53    0.88    2.26   -19.17        54.6
vol-targeted (gross, full)     21.9   11.37  15.07    0.79    3.70   -34.72        55.0
benchmark (full)               21.9   10.63  18.91    0.63    2.94   -55.19        55.0
benchmark (last 30%)            6.6   16.39  17.06    0.98    2.50   -24.50        54.6
------------------------------------------------------------------------------
 Sharpe needs roughly (2 / Sharpe)^2 years to be trusted. t-stat > 2 is the bare minimum.
 Ask Claude to stress-test this: https://github.com/RitOnchain/awesome-claude-trading/blob/main/backtesting/README.md
 More free quant tools: https://hft.md  ·  https://quants.md  ·  follow https://x.com/RitOnchain
```

## Critique

# Review: `code/strategies/volatility_targeting.py`

**What I ran:** nothing. I can't execute code in this conversation. Every number below comes from the Yahoo output you pasted. I did **not** run `--synthetic`, and I won't make up its numbers. Run it yourself:

```
python code/strategies/volatility_targeting.py --synthetic
```

Don't expect much from that run. `qtlib.synthetic_prices` (lines 41–47) generates i.i.d. Gaussian shocks with constant variance. There is **no volatility clustering**, and clustering is the only thing this strategy exploits. On that data the strategy should behave roughly like a constant fraction of the asset, plus estimation noise, minus costs. That is my reasoning about the generator, not a measured result. It's a weak placebo for this strategy (see test 3).

---

## Verdict: **FIX**

As an alpha claim ("beats SPY"), the current evidence is a reject:

- **Return:** it underperforms buy-and-hold on CAGR over the full sample (10.37 vs 10.63).
- **Hold-out:** it loses on both Sharpe (0.88 vs 0.98) and CAGR (13.28 vs 16.39).
- **What remains:** a 0.10 full-sample Sharpe advantage that probably comes from two crashes, both in-sample. It is measured with free leverage and a timing convention that flatters crash-day de-risking.

As a **risk overlay** (accept lower return for smaller drawdowns: −35.75 vs −55.19 full, −19.17 vs −24.50 hold-out), it might be legitimate. But you haven't shown it beats simply holding less SPY.

---

## The 12 pitfalls

Line numbers refer to `volatility_targeting.py` (VT) and `qtlib.py` (QL).

| # | Pitfall | Status | Evidence |
|---|---|---|---|
| 1 | Look-ahead | **FAIL (mild, but in the wrong place)** | QL 87–89: `held = weights.shift(1)` and `gross = held * pct_change`. So the weight computed from close *t* earns the close *t*→*t+1* return. You are trading **at the same close you used to compute the signal**. That contradicts QL line 10 ("traded at the close of day t+1") and QL lines 81–82. VT line 20 includes day *t*'s return in the vol estimate. |
| 2 | Survivorship | PASS | Single ETF that has existed since 1993. Caveat: you tested only SPY, the best-performing major market of 2005–2026. |
| 3 | Transaction costs | **FAIL** | Leverage up to 1.5× (VT 16, 21) is **free**. Cash when w<1 earns **zero**. QL 89–91 has no financing term. QL 90 charges only for changes in target weight, not the drift trades needed to restore it. The 10 bps per unit is actually high for SPY. Errors go both ways, so the net bias is unknown until modeled. |
| 4 | Fills / capacity | PASS | SPY at normal size. Implies MOC execution, which you must submit before the close you're using (see #1). |
| 5 | Data snooping | WARN | Defaults are round (15%, 1.5×, span 20). There is no record of what else was tried. This is not the Moreira & Muir spec: they scale by **1/variance**, use **monthly** rebalancing, and use the prior month's realized variance. You cite the paper but test a different rule. |
| 6 | Overfitting | WARN | Few parameters (good). No plateau check across span, target or cap. |
| 7 | Out-of-sample | **PARTIAL, and it fails there** | A hold-out exists (from 2020-05-11) and the strategy underperforms the benchmark in it. Also, the parameters come from literature written with knowledge of roughly 2005–2015, so the "in-sample" period isn't naive either. |
| 8 | Regime dependence | **WARN** | 21.9 years is a good length. But the split puts GFC 2008 and the COVID crash both in-sample, and the hold-out starts right after COVID. The edge is likely a handful of crash windows. Unverified, but that's the hypothesis to test. |
| 9 | Bad data | PASS-ish | `auto_adjust=True` gives total-return closes (QL 65). There is no validation of gaps or jumps, but SPY is clean. |
| 10 | Risk | PARTIAL | MaxDD is reported and improves. Missing: worst day, worst month, time under water. Missing: **gap risk at 1.5× after calm periods** (e.g., Feb 5 2018, Aug 5 2024, Apr 2025). |
| 11 | Hidden leverage / beta | **FAIL** | The strategy *is* time-varying levered SPY beta. There is no regression on SPY. The headline t-stat of 3.42 is mostly the equity premium; SPY's own is 2.94. It tests "returns > 0", which nobody asked. |
| 12 | Past repeats | WARN | Published in 2017, and the hold-out underperforms. The post-publication literature is skeptical of out-of-sample gains for volatility-managed portfolios (e.g., Cederburg, O'Doherty, Wang & Yan, *JFE* 2020; Liu, Tang & Zhou 2019). Harvey et al. (2018) find the main benefit is left-tail reduction, not Sharpe. |

**Net vs gross (from your output):**

| | Gross (full) | Net (full) |
|---|---|---|
| CAGR | 11.37 | 10.37 |
| Sharpe | 0.79 | 0.73 |
| t-stat | 3.70 | 3.42 |

The drag is about 1.0 pp/yr, which matches 9.0× turnover × 10 bps. Costs alone eat roughly an eighth of the Sharpe on what should be a slow-moving overlay.

**Hold-out vs full:**

| | Strategy vs SPY, full | Strategy vs SPY, hold-out |
|---|---|---|
| Sharpe | +0.10 | −0.10 |
| CAGR | −0.26 pp | −3.11 pp |
| MaxDD | better | better |

---

## Top issues, ranked by severity

**1. No test of the actual claim: alpha vs SPY.**
- **Problem:** The reported t-stat (QL 108) is for Sharpe > 0. The question is whether time-varying exposure beats static exposure. A 0.10 Sharpe gap between two highly correlated series over 22 years can't be judged by eye.
- **Fix:** Regress strategy excess returns on SPY excess returns with a Newey–West t-stat on alpha. Do it full-sample, pre-split, and hold-out. Also compare against **SPY scaled to the same realized vol**, which is the honest benchmark for a 15%-vol strategy.

**2. Free leverage and uncredited cash.**
- **Problem:** At the 1.5× cap (VT 16, 21) you borrow 0.5× for free. With a 20-day EWMA, the cap likely binds through long calm stretches (2013–2019, 2017 especially). Several years of the sample had T-bill rates around 4–5%. Separately, every return is raw, not excess (QL 106).
- **Fix:** Add `held_t × r_t + (1 − held_t) × rf_t − max(held_t − 1, 0) × spread`. Use a broker spread of roughly 50–100 bps over rf. Compute Sharpe on excess returns. Also run `--max-lev 1.0`: if the edge survives without leverage, the financing question disappears.

**3. Same-close execution, exactly where the edge lives.**
- **Problem:** QL 87 lets you de-lever at the close of the crash day using that day's return (VT 20). For a 20-day EWMA on a quiet day, a one-day delay is noise. On a −7% day, that day's return dominates the vol update. The day after a crash is usually also huge, so being a day late matters there. The strategy's advantage is concentrated precisely on those days.
- **Fix:** Run with `backtest(..., lag=2)`. Alternatively, compute vol through *t−1* so it's knowable before the MOC cutoff. Also fix the docstring at QL 10 and 81–82: the engine does not do what it says.

**4. Edge likely concentrated in two in-sample crashes.**
- **Problem:** The hold-out starts 2020-05-11, just after COVID. Vol targeting's known failure mode is cutting exposure after a shock and missing V-shaped recoveries. That would be consistent with the hold-out CAGR gap. It's a hypothesis, not a measurement.
- **Fix:**
  - Rolling 3-year alpha.
  - Stats with Sep–Dec 2008 and Feb–Apr 2020 removed.
  - Per-calendar-year excess return vs vol-matched SPY.

**5. Cost model is inconsistent with the return model.**
- **Problem:** QL 89 computes returns as a daily-rebalanced constant-weight portfolio. QL 90 only charges for changes in target weight. At w=1.5, a 1% SPY move drifts the realized weight to about 1.49, which needs a trade that is never charged. Meanwhile 10 bps is too expensive for SPY (realistic is 1–2 bps all-in at retail size).
- **Fix:**
  - Drift-aware turnover: trade = |w_t − w_{t−1}(1+r_t)/(1+w_{t−1}r_t)|.
  - Sweep costs at 2, 10 and 20 bps.
  - Add a no-trade band (only rebalance when |Δw| > 0.10). The 9× turnover is mostly churn from re-estimating vol daily.

**6. Unmeasured gap risk.**
- **Problem:** The strategy is maximally levered right before vol spikes from a calm base.
- **Fix:** Report the worst day and worst week vs SPY. Check Feb 5 2018, Aug 5 2024 and early Apr 2025 specifically.

**7. Minor issues.**
- VT 20: no `min_periods`. The first weights come from 2–3 returns. Use `ewm(span=20, min_periods=20)`.
- The docstring cites M&M but implements a different rule. Either match the paper or stop citing it as the spec.

---

## The 3 tests to run next

**Test 1: Financing-adjusted alpha vs SPY (the decisive one).** New script `code/tests/vt_alpha_test.py`:
- Load SPY plus `^IRX` from yfinance as the risk-free rate (annualized %, so daily rf = IRX/100/252).
- Rebuild `held = w.shift(lag)` and apply rf on cash and rf + 75 bps on leverage. Use drift-aware turnover.
- Run 4 cells: `lag ∈ {1, 2}` × `max_lev ∈ {1.0, 1.5}`.
- For each cell, regress excess strategy returns on excess SPY returns. Report alpha (annualized), beta, and Newey–West t(alpha), for full, pre-2020-05-11, and hold-out.
- Also report Sharpe and MaxDD vs SPY scaled to equal realized vol.
- **Pass bar:** alpha t ≥ 2 full-sample **and** alpha > 0 in the hold-out, at `lag=2`. If it fails, this is a drawdown overlay, not alpha. Document it that way and judge it on tail metrics only.

**Test 2: Execution and cost realism.**
- Costs {2, 10, 20} bps × no-trade band {0, 0.05, 0.10} × rebalance {daily, weekly}, with drift-aware turnover.
- Report net Sharpe, alpha, and turnover.
- Aim: find out whether the 9× turnover buys anything.

**Test 3: Robustness and placebo.**
- Parameter grid: span {10, 20, 40, 63, 126} × target {10, 15, 20%} × cap {1.0, 1.5, 2.0}. Look for a plateau.
- Crash-exclusion and per-year attribution, as in issue 4.
- Re-run on EFA, EEM, TLT and GLD.
- **GARCH(1,1) synthetic placebo.** Clustered vol with *no* link between vol and future returns should give zero alpha. If it shows alpha, the engine is leaking.

Say the word and I'll write Test 1. I won't touch `qtlib.backtest` itself. The test will reconstruct `held` locally so the library stays unchanged until you decide to fix the timing semantics.