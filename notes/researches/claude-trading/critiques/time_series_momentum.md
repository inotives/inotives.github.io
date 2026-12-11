# /critique code/strategies/time_series_momentum.py (claude-opus-5-5, end_turn)

## stdout given

```
==============================================================================
 time-series momentum   |   avg annual turnover: 3.6x   |   hold-out starts 2021-07-21
==============================================================================
                                      years  CAGR %  Vol %  Sharpe  t-stat  MaxDD %  Hit rate %
time-series momentum (net, full)       17.9    1.61   5.18    0.33    1.42   -13.98        53.5
time-series momentum (net, last 30%)    5.4    3.59   5.39    0.68    1.58    -8.02        54.8
time-series momentum (gross, full)     17.9    1.98   5.18    0.40    1.71   -13.47        53.9
benchmark (full)                       17.9    7.14   9.27    0.79    3.34   -18.01        54.6
benchmark (last 30%)                    5.4    6.02   8.62    0.72    1.67   -15.82        53.5
------------------------------------------------------------------------------
 Sharpe needs roughly (2 / Sharpe)^2 years to be trusted. t-stat > 2 is the bare minimum.
 Ask Claude to stress-test this: https://github.com/RitOnchain/awesome-claude-trading/blob/main/backtesting/README.md
 More free quant tools: https://hft.md  ·  https://quants.md  ·  follow https://x.com/RitOnchain
```

## Critique

# Review: `code/strategies/time_series_momentum.py`

**Note on step 3:** I can't execute code here, so I did **not** run `--synthetic`. Every number below comes from the Yahoo output you pasted or is arithmetic on it, labelled as such. Run `python code/strategies/time_series_momentum.py --synthetic` yourself. I explain below why that test tells you little for this strategy.

---

## Verdict: **REJECT** (as a tradable strategy)

The code bugs are fixable, but fixing them won't save the result. The fixes mostly add costs or delay, which push net Sharpe *down*.

The numbers alone kill it:

| | Sharpe | t-stat | Vol |
|---|---|---|---|
| Strategy, net, full | **0.33** | **1.42** | 5.18% |
| Strategy, gross, full | 0.40 | 1.71 | 5.18% |
| Benchmark, full | 0.79 | 3.34 | 9.27% |
| Strategy, net, last 30% | 0.68 | 1.58 | 5.39% |
| Benchmark, last 30% | 0.72 | 1.67 | 8.62% |

- **The strategy fails its own repo's bar.** The t-stat is below 2 net, and below 2 *even before costs*.
- **It loses to its own benchmark on risk-adjusted terms in both windows.** That benchmark is a free, long-only, equal-weight basket of the same ETFs.
- **Costs are not the problem.** The gross-to-net gap is only ~37 bps/yr. The edge isn't there before costs either.

---

## The 12 pitfalls

| # | Pitfall | Status | Where |
|---|---|---|---|
| 1 | Look-ahead | ⚠️ **Execution timing doesn't match the docs** | qtlib L87–89, script L23/26/28–29 |
| 2 | Survivorship | ⚠️ Mild. Hand-picked ETFs that exist today | script L13 |
| 3 | Costs | ⚠️ 10 bps is fine for these ETFs. No borrow on shorts, no cash yield | qtlib L89–91 |
| 4 | Fills/capacity | ✅ Liquid ETFs. A MOC fill is assumed (see #1) | — |
| 5 | Data snooping | ✅ Literature defaults (252d, monthly). Lookback variants must be counted | script L17–18 |
| 6 | Overfitting | ✅ Few parameters. No plateau check done yet | — |
| 7 | Out-of-sample | ⚠️ Hold-out exists but is dominated by one regime (2022) | qtlib L123 |
| 8 | Short / one-regime sample | ❌ **Trading starts ~2009 and misses 2008.** t = 1.42 | script L16, L23 |
| 9 | Bad data | ⚠️ No checks at all. `pct_change` on gaps | script L22, qtlib L69, L88 |
| 10 | Ignoring risk | ⚠️ Inverse-vol sizing ignores correlation. Gross leverage and time under water unreported | script L26–28 |
| 11 | Hidden beta | ❓ Untested. Likely long-biased over 2009–2021 | — |
| 12 | Past repeats | ⚠️ Economic story is OK, but 10 ETFs ≠ 58 futures | script L13 |

---

## Top issues, ranked by severity

### 1. No detectable edge, and it underperforms passive exposure (fatal)

- **Evidence:** net t = 1.42, gross t = 1.71. Sharpe is 0.33 vs 0.79 for the free long-only basket.
- **Fix:** none in code. Either the universe and implementation change materially (see #6), or this is a reject.
- **Don't be fooled by CAGR either.** The 1.61% vs 7.14% comparison is vol-mismatched (5.2% vs 9.3%). But the strategy loses on Sharpe too, so the mismatch doesn't rescue it.

### 2. The hold-out "improvement" is one year, and the in-sample segment is worse than headline

The hold-out (from 2021-07-21) contains 2022, the best trend-following year in a decade: rates, the dollar and commodities all trended hard.

Back-of-envelope estimate of the first 70%, using annual mean ≈ Sharpe × vol:
- Full sample: 0.33 × 5.18% ≈ 1.71%/yr over 17.9 yrs.
- Hold-out: 0.68 × 5.39% ≈ 3.67%/yr over 5.4 yrs.
- Implied first 12.5 years: (17.9×1.71 − 5.4×3.67) / 12.5 ≈ **0.86%/yr**, or a **Sharpe of roughly 0.15–0.2**.

That is twelve years of nearly nothing, followed by one good regime.

Separately, the start date is `"2008-01-01"` (script L16) plus a 252-day lookback (L23). So the first position is around Jan 2009, and the sample **excludes 2008**, the defining crisis-alpha year for trend. The "crisis alpha" claim that justifies TSMOM is essentially untested here, apart from 2020 and 2022.

- **Fix:** report results by calendar year, and drop the 2022 year to show what remains. Get pre-2009 coverage via futures or longer-history proxies (index/mutual-fund series) so 2008 is included.

### 3. Execution timing contradicts the library's own docstring (pitfall #1)

- qtlib L10 claims signals are "traded at the close of day t+1", and L82 says the first return earned is "t+lag → t+lag+1".
- The code does something different. L87 sets `held[t+1] = w[t]` and L89 multiplies by `asset_rets[t+1] = p[t+1]/p[t] − 1`.
- So weights computed from the **close of day t** (script L23, L26) earn the return **from that same close**. That is execution at the signal bar's close, which is exactly the definition in pitfalls.md #1.
- For a monthly 12-month signal the damage is probably small, but that is unverified.
- **Fix:** pass `lag=2` to get the documented behaviour, or correct the docstring and state the MOC assumption explicitly. Expose `--lag` in `base_args`.

### 4. Risk allocation is not what the docstring says (pitfall #10)

- **Inverse vol per asset ignores correlation** (L26–27). Five of ten assets (SPY, EFA, EEM, VNQ, HYG) are equity risk, and TLT/IEF is one duration bet twice. You have ~4 independent bets, not 10, and equity beta gets half the risk budget.
- **The vol target is not hit.** Docstring L4 says "10% annual volatility". L27 divides by N, so the portfolio realizes 5.18%.
- **The leverage clip is dead code.** `clip(-1, 1)` (L28) never binds at these vols, so there is no gross-leverage cap, and gross exposure is never reported.
- **Fix:**
  - Allocate risk by asset-class bucket, or scale the whole book to a portfolio-level vol target using a rolling covariance.
  - Report gross and net exposure over time.
  - Cap gross explicitly.

### 5. Missing financing terms; Sharpe on total, not excess, returns (pitfalls #3, #11)

- **No borrow cost on shorts.** HYG and EEM shorts can carry real borrow fees at times, and none are charged.
- **Cash earns 0%.** Unallocated weight earns nothing (qtlib L89), which matters in 2023–2026.
- **Sharpe uses total returns** (qtlib L106), with no risk-free subtraction, for both strategy and benchmark.
- **The benchmark is cost-free** (qtlib L130).
- **Fix:**
  - Add a T-bill series. Credit `(1 − Σw⁺)` × rf, charge borrow on `Σw⁻`, and compute Sharpe on excess returns.
  - Done properly, this won't rescue the Sharpe: the rf credit and the rf subtraction roughly cancel, and borrow adds cost.

### 6. Universe is narrow and chosen in hindsight (pitfalls #2, #12)

- Moskowitz–Ooi–Pedersen used ~58 futures. TSMOM Sharpe comes from **breadth**, and 10 correlated ETFs can't reproduce it.
- The list at L13 is today's survivors. Why not USO, which blew up in 2020, or VXX?
- **Fix:** test on a futures universe, or at least a wider, rules-based ETF universe defined by criteria rather than names.

### 7. Constant weights between rebalances (minor)

- qtlib L86 forward-fills target weights, so the book is implicitly rebalanced *daily* to constant weights at zero cost.
- Real holdings drift. Reported turnover (3.6x) is understated.
- **Fix:** drift the weights with returns between rebalances, and charge the true rebalance trade.

### 8. Data hygiene (minor)

- There are no checks for bad ticks, stale prints or gaps (qtlib L65–69).
- `pct_change()` (script L22, qtlib L88) uses pandas' default fill behaviour on NaNs, which can hide stale data.
- **Fix:** assert there are no |daily return| > 25% that reverse the next day, and log NaN counts per ticker.

### 9. The last partial month counts as a month-end (trivial)

- qtlib L148–150 takes the last date of each calendar month, including the current incomplete one.
- This triggers a spurious final rebalance. It's cosmetic, but sloppy.

### Why `--synthetic` is weak evidence here

- **The generator has positive drift on every asset** (qtlib L43: up to ~12%/yr). A long-biased trend rule will look fine on it for the wrong reason.
- **The daily AR coefficient of 0.03** (L47) gives a 12-month signal almost nothing real to find.
- **Both outcomes are uninformative.** A "good" synthetic result proves nothing, and a "bad" one proves little.
- **Better null:** sign-randomized or block-bootstrapped real returns (test 3 below).

---

## The 3 tests to run next

### 1. Alpha/beta regression with HAC t-stats (decides if anything is here)

- **What:** regress daily net returns on (a) the equal-weight benchmark, then (b) SPY, TLT, GLD and UUP. Do it on the full sample, the hold-out, and with 2022 excluded. Use Newey-West standard errors with ~10 lags.
- **Pass:** alpha t ≥ 2 with beta near 0.
- **Fail:** if beta > 0 and alpha t < 2, the 0.33 Sharpe is diluted long exposure, and you're paying turnover to own a worse version of the benchmark.

### 2. Robustness grid with every variant counted

- **Grid:** lookback {63, 126, 252} × lag {1, 2} × cost {10, 20 bps}, giving 12 variants. Report all of them, not the best.
- **Pass:** a plateau of t > 2 across lookbacks at lag 2 and double costs. Since 12 variants were tried, the repo's own rule says t > 3 for the best one.
- **Fail:** a spike at one lookback, or a collapse at lag 2.
- This grid also directly tests issue #3.

### 3. Null distribution via sign randomization

- **What:** keep the real returns and the real vol-scaled sizing, but flip each asset-month's signal sign at random, 1,000 times.
- **Pass:** the real 0.33 Sharpe sits above the 95th percentile of the null.
- **Fail:** if it sits around the 70th–85th percentile, it's indistinguishable from luck.

### Proposed implementation for test 1

- **New file:** `code/strategies/tsmom_regression.py`. It reuses `load_prices` and `backtest` and reproduces the exact same `res["net"]`.
- **Factors:** downloads SPY, TLT, GLD and UUP.
- **Regression:** OLS with Newey-West standard errors. Uses `statsmodels` if installed; otherwise a ~15-line numpy HAC implementation, so no new dependency is required.
- **Output:** annualized alpha, alpha t-stat, betas and R² for the three windows (full, hold-out, ex-2022).
- **No changes** to `qtlib.py` or the original script.

Want me to write it? If so, say whether you'd rather I also add the `--lag` flag to `base_args` now, which is needed for test 2 and is a one-line change to qtlib plus one to the script.