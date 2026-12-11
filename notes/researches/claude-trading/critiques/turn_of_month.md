# /critique code/strategies/turn_of_month.py (claude-opus-5-5, end_turn)

## stdout given

```
==============================================================================
 turn of month   |   avg annual turnover: 24.1x   |   hold-out starts 2017-05-08
==============================================================================
                               years  CAGR %  Vol %  Sharpe  t-stat  MaxDD %  Hit rate %
turn of month (net, full)       31.9    1.39   8.07    0.21    1.20   -21.41        10.2
turn of month (net, last 30%)    9.6    1.28   7.69    0.20    0.63   -13.72        10.5
turn of month (gross, full)     31.9    3.87   8.04    0.51    2.89   -18.36        10.5
benchmark (full)                31.9   10.95  18.95    0.64    3.63   -55.19        54.3
benchmark (last 30%)             9.6   14.00  18.49    0.80    2.48   -33.72        55.2
------------------------------------------------------------------------------
 Sharpe needs roughly (2 / Sharpe)^2 years to be trusted. t-stat > 2 is the bare minimum.
 Ask Claude to stress-test this: https://github.com/RitOnchain/awesome-claude-trading/blob/main/backtesting/README.md
 More free quant tools: https://hft.md  ·  https://quants.md  ·  follow https://x.com/RitOnchain
```

## Critique

# Review: `code/strategies/turn_of_month.py`

**I could not run any code in this conversation.** I have not seen `--synthetic` output, and I have no numbers beyond your one real-data run. Every figure below is either copied from that output or is back-of-envelope arithmetic on it, and is labelled that way. Please run `python code/strategies/turn_of_month.py --synthetic` and paste the result.

---

## Verdict: **FIX**, with a strong prior that it ends at **REJECT as a standalone strategy**

The code mechanically does what the docstring says. It owns the SPY returns of day −1 and days +1, +2, +3. The problem is the evaluation: neither the net row nor the gross row answers the real question.

- **The net row is biased against the strategy.** Costs are too high for SPY, and cash earns 0%.
- **The gross row is biased for it.** The t-stat tests "mean > 0", not "turn-of-month days beat other days". A strategy that is long SPY about 19% of the time makes money from equity drift alone.

From your printed numbers, the turn-of-month increment over random exposure is about **1.8%/yr with t ≈ 1.3–1.4**. That is not a strategy. It might be an execution-timing tilt for flows you already have.

---

## Pitfall-by-pitfall

| # | Pitfall | Status | Where / why |
|---|---|---|---|
| 1 | Look-ahead | **Pass for this file**, engine caveat | The signal is calendar-only and known before the close, so trading at that close (MOC) is legitimate. **But** `qtlib.py` L10 and L82 claim signals are traded at close t+1. L87–89 actually earn close t → close t+1 for a weight decided at close t. That is same-close execution. Harmless here, dangerous for every price-based script in the repo. The strategy's own comment (L22) repeats the wrong timing. |
| 2 | Survivorship | N/A | Single tradable ETF. |
| 3 | Costs | **Mis-specified** | 10 bps/side (`base_args` default) on 24.1x turnover = ~2.4%/yr drag, matching the 3.87% → 1.39% CAGR gap. That is roughly 5–10x too high for SPY MOC or ES futures. With this much turnover, cost is *the* deciding variable and is never swept. Taxable accounts also face short-term gains on every trade. |
| 4 | Fills/capacity | Pass | SPY via MOC orders. Capacity is not a concern at any realistic size. |
| 5 | Data snooping | **Risk** | `--days-after` (L15) invites window tuning. Calendar anomalies are the textbook data-mining family (Sullivan, Timmermann & White, *J. Econometrics* 2001). Lock the window at −1..+3 from Lakonishok & Smidt and never touch it. |
| 6 | Overfitting | Low | Two parameters, both from the literature. No neighbouring-window check (plateau vs spike). |
| 7 | Out-of-sample | **Fails on t** | Net t = 1.20 on the full sample, 0.63 on the hold-out. `report()` (qtlib L124–128) omits **gross hold-out**, so you can't separate decay from costs. The real out-of-sample test is that all of 1995–2026 postdates the 1987/88 papers. That is the good part of this test, and it still comes in under t = 2. |
| 8 | Sample length | Pass | 31.9 years, covering 2000–02, 2008, 2020 and 2022. Only one split is shown, with no per-decade breakdown. |
| 9 | Bad data | **Bugs** | L21 counts days per month from the realized index: (a) the **final partial month** (December 2026, ~9 days to Dec 11) gets fake "last two days" flags, putting on a spurious position and charging a cost; (b) a missing Yahoo row shifts every day count in that month; (c) `end=None` can pull a partial intraday bar if run during market hours. Live trading needs an exchange calendar, not realized data. |
| 10 | Risk | Weak | MaxDD −21.4% on ~19% time-in-market. "Hit rate %" (qtlib L116) counts flat cash days as misses, so 10.2% is meaningless. On invested days it's about 10.5/19 ≈ 55%, versus 54.3% for SPY: no edge in hit rate. |
| 11 | Hidden beta | **FAIL (top issue)** | The strategy is long SPY on 4 of ~21 days. Its returns are mostly drift, not turn-of-month effect. See issue 1. |
| 12 | Past repeats | Plausible story, likely decay | Month-end flows (payroll, 401(k) and pension contributions, rebalancing) are a credible "who's on the other side". The anomaly has been public for about 38 years. The rough hold-out increment (below) is smaller than the full sample's. |

---

## Top issues, ranked

**1. Wrong null hypothesis (pitfall 11). Severity: decides the verdict.**

Back-of-envelope from your output (rough; assumes i.i.d. daily returns):

- **Exposure:** 24.1x turnover ≈ 12 round trips/yr × 4 days ≈ 48 days/yr, about 19% of days. Strategy vol of 8.04% ≈ √0.19 × 18.95% confirms this.
- **Arithmetic return, gross strategy:** 0.51 × 8.04 ≈ 4.1%/yr.
- **Same exposure on random days:** 0.19 × (0.64 × 18.95) ≈ 2.3%/yr.
  - Its Sharpe would be ≈ 0.28, giving t ≈ 1.6 on pure drift.
  - So most of the gross t of 2.89 is just being long equities.
- **Turn-of-month increment:** ≈ 1.8%/yr. That is about 0.085%/day on turn-of-month days versus 0.039%/day on other days, a difference with **t ≈ 1.35**.
- **Hold-out increment:** ≈ 1.1%/yr, inferred from net + cost versus 0.19 × benchmark. Too short to be significant.
- **Gross Sharpe vs buy-and-hold:** 0.51 gross is below SPY's 0.64, on the same raw-return basis.

**Fix:** test turn-of-month days against the rest, not against zero. Regress daily SPY return on a turn-of-month dummy with HAC standard errors. Add a placebo: the same 4-day window slid to every other offset in the month. This is test #1 below.

**2. Cost model doesn't match the instrument (pitfall 3).**

- Breakeven cost for the turn-of-month increment ≈ 1.8% / 24.1 ≈ **7 bps per side**.
- At 10 bps, the strategy's excess over random exposure is negative.
- At a realistic 1–2 bps, it survives in dollars but not in significance.

**Fix:** sweep 0 / 1 / 2 / 5 / 10 bps and report the breakeven cost. Use about 1–2 bps as the base case for SPY MOC.

**3. Cash earns 0% (qtlib L89; raw-return Sharpe at L106).**

The strategy sits in cash about 81% of the time, and T-bills over 1995–2026 were nowhere near zero on average. This understates net returns, and it distorts the Sharpe comparison with the benchmark.

**Fix:** credit the risk-free rate on `1 − gross exposure` (e.g. from `^IRX`), and compute Sharpe on excess returns for both strategy and benchmark.

**4. Calendar built from realized data (L19–21).** This produces the partial-month bug and the missing-row shift described under pitfall 9.

**Fix:**
- Derive day counts from `exchange_calendars` or `pandas_market_calendars`.
- Drop the trailing incomplete month in backtests.
- Pass `end=` as the last completed session.

**5. Timing contract is wrong in the docs and only accidentally right in the code.**

- qtlib L10, L82 and strategy L22 describe t+1 execution. The engine actually earns close t → close t+1 for a weight decided at close t.
- The flag `(day_no == days_in - 1)` on L24 works only because of the engine's real behaviour.
- If someone "fixes" the engine to match its docstring, this strategy silently shifts to owning days +1..+4.

**Fix:** correct the docstrings and add an assertion test that the owned days are exactly {−1, +1, +2, +3}.

**6. Snooping surface (L15).** Remove `--days-after` from the default workflow, or log every value tried.

**7. Reporting gaps (qtlib L116, L124–128).**

**Fix:**
- Add gross hold-out.
- Add time-in-market %.
- Add mean return per invested day.
- Compute hit rate on invested days only.

**8. Minor (qtlib L90).** `held.diff().abs().sum(axis=1)` already returns 0, not NaN, on the first row, so the `fillna` is dead code and the initial entry is never charged. Irrelevant here, but it is a bug.

---

## Note on the `--synthetic` sanity test

This is a prediction, not a result. `synthetic_prices` (qtlib L43) gives each series a positive drift, so **any long-only strategy should look profitable on noise**. The "if it looks good on random data, it's a bug" test in `pitfalls.md` therefore cannot catch issue 1 for long-only strategies. The test that works on synthetic data is the placebo below: on noise, the turn-of-month window should rank in the middle of the placebo distribution.

---

## The 3 tests to run next

1. **Exposure-matched null + placebo** (implement first, if you agree).
   - Regress SPY daily returns on a turn-of-month dummy with Newey-West standard errors, on the full sample and the hold-out.
   - Placebo: slide the same 4-day window through every offset in the month, and report the turn-of-month window's rank and empirical p-value among the placebos.
   - Run it on real data and `--synthetic`. On synthetic data it must come out null, or the test itself is broken.
   - Pass bar: HAC t ≥ 3 (calendar-anomaly multiple testing) and a top placebo rank, including in the hold-out.
2. **Realistic cost + cash.**
   - Cost sweep of 0 / 1 / 2 / 5 / 10 bps, with the risk-free rate on idle cash and Sharpe on excess returns.
   - Output: net t versus cost, and the breakeven bps.
3. **Decay and replication.**
   - The turn-of-month minus other-days spread by decade and on a rolling 5-year window.
   - The same frozen −1..+3 window on independent indices (e.g. EFA, EWJ, IWM).
   - The window stays frozen: no re-tuning.

**Do you want me to implement test #1?** It would be a standalone script, `code/strategies/turn_of_month_placebo.py`, reusing `load_prices`. It would include the realized-calendar fix (drop the partial final month) and an assertion on the owned days. You'd need to run it and paste the output; I won't quote numbers I haven't seen.