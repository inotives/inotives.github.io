# /critique code/strategies/overnight_vs_intraday.py (claude-opus-5-5, end_turn)

## stdout given

```
years  CAGR %  Vol %  Sharpe  t-stat  MaxDD %  Hit rate %
overnight (close->open)   26.9    7.20  11.20    0.68    3.51   -32.79        55.1
intraday (open->close)    26.9    0.70  15.46    0.12    0.64   -57.04        53.0
buy & hold                26.9    8.03  19.27    0.50    2.58   -55.19        54.4

Note: trading this twice a day costs 2 spreads + commissions daily. Test with real costs!
Free quant lessons: https://hft.md · follow https://x.com/RitOnchain
```

## Critique

# Review: `code/strategies/overnight_vs_intraday.py`

**I did not run anything.** I can't execute code in this conversation, so step 3 isn't done. Every number below is either from your Yahoo run or derived by arithmetic from it, and derived figures are labelled. The script has no net, gross or hold-out output to compare, which is itself a finding.

---

## Verdict: **FIX** (as research). The trade it implies is a likely **REJECT** above about 1.5 bps per side.

As a decomposition, the script is mostly honest: no look-ahead, and the data covers 26.9 years with three crashes. But it sits in `strategies/` and readers will treat the 0.68 Sharpe / 3.51 t-stat as a tradeable result. It isn't one. The script skips every safeguard `qtlib` provides: no costs, no hold-out, no turnover. It also silently ignores the flags that suggest otherwise.

---

## What your numbers actually say (derived, not run)

| | Overnight | Intraday | B&H |
|---|---|---|---|
| CAGR | 7.20% | 0.70% | 8.03% |
| Arithmetic mean ≈ Sharpe × Vol | **7.6%/yr ≈ 3.0 bps/day** | 1.9% | 9.6% |

- **Turnover:** buy at the close and sell at the open is 2 units of turnover per day, about **504× per year**.
- **Break-even cost:** 3.0 bps/day ÷ 2 ≈ **1.5 bps per unit of turnover**.
- **At qtlib's default `--cost-bps 10`:** 7.6% − 50.4% ≈ **−43%/yr**.
- **At 1 bp per side:** about 2.6%/yr, Sharpe ≈ 0.23, t ≈ 1.2. That fails the checklist.
- **At 0.5 bp per side:** about 5.1%/yr, Sharpe ≈ 0.45, t ≈ 2.4. It only clears t > 2, not t > 3.

**The edge disappears within a fraction of a basis point.** These are first-order arithmetic approximations. The real cost sweep is test #1 below.

**Reconciliation problem.** By construction, (1 + overnight)(1 + intraday) = 1 + B&H, day by day. Your CAGRs give 1.0720 × 1.0070 = **1.0795, against 1.0803 for B&H**. Rounding to 2 decimal places can't explain 0.08 pp/yr. Two candidates:
- line 19 includes day 0 (`c0/o0`), which neither other leg has;
- NaN or missing opens drop days from both legs but not from B&H.

The gap is small, but it means the legs aren't measured on the same days. Find out why before trusting the split.

---

## The 12 pitfalls

| # | Pitfall | Status | Where / why |
|---|---|---|---|
| 1 | Look-ahead | **Pass** | L18 `o / c.shift(1)` and L19 `c / o` use only data known at execution. The position (always long overnight) needs no signal. |
| 2 | Survivorship | **N/A** | A single surviving ETF. It becomes live if you extend this to single stocks. |
| 3 | Transaction costs | **FAIL, fatal** | L18–22 call `stats()` directly and bypass `backtest()`, so costs are zero. 504×/yr turnover with a ~1.5 bp break-even. The L24 "test with real costs!" note is not a substitute for doing it. |
| 4 | Fills / capacity | **Fail** | Yahoo's SPY "Open" is not guaranteed to be the opening-auction print you'd get on a market-on-open (MOO) order. Pre-decimalization (2000 to early 2001), SPY ticks were 1/16 of a dollar, so spreads were several bps and the early sample is badly mis-costed. |
| 5 | Data snooping | **Warn** | No parameters, but the effect was chosen because it is famous. It was published on data overlapping yours, so you are re-reading the paper's in-sample. |
| 6 | Overfitting | **Pass** | Nothing to fit. |
| 7 | No out-of-sample | **FAIL** | `report()` is never called, so there is no last-30% split. The only true out-of-sample here is post-publication data. |
| 8 | Short / one-regime sample | **Partial** | 2000–2026 covers dot-com, the GFC, COVID and 2022, which is good. But there are no sub-period stats, so you can't tell whether the effect is stable or comes from one era. |
| 9 | Bad data | **Fail** | L16: Yahoo opens are reindexed onto close dates with no NaN, zero or stale-open checks. The decomposition also fails to reconcile (see above). Dividends are credited entirely to the overnight leg through `auto_adjust=True`. That is correct accounting, but it inflates the overnight-vs-intraday contrast by roughly SPY's dividend yield. That yield figure is my estimate, not measured here; test #2 measures it. |
| 10 | Ignoring risk | **Partial** | MaxDD is shown (−32.8% overnight). Overnight is pure gap risk: you can't stop out. Time under water and worst month are not shown. |
| 11 | Hidden beta | **Fail** | The comparison is wrong. Overnight is 100% long SPY while held, so it is beta, not alpha. Compare it to B&H scaled to the same 11.2% vol: 0.50 × 11.2 ≈ 5.6%/yr arithmetic against 7.6%. The real gross edge is about **2%/yr**, before costs and before stripping out dividends. |
| 12 | Past repeats | **Warn** | A published, widely known anomaly. Crowding and decay are the base case. |

---

## Top issues, ranked

**1. Zero costs on a 504×-turnover trade (L18–22).**
- **Fix:** compute `overnight_net = overnight - 2 * a.cost_bps / 1e4`.
- Print it alongside gross.
- Sweep costs from 0 to 10 bps.

`backtest()` works close-to-close, so it can't represent an intraday round-trip. Do this one manually.

**2. CLI flags lie (L14, L16).**
- `base_args` adds `--cost-bps` and `--plot`, and both are silently ignored. A user who passes `--cost-bps 2` will believe costs were applied.
- `a.tickers[:1]` silently drops every ticker after the first.
- **Fix:** use the flags, or raise an error if they are set. Warn if more than one ticker is passed.

**3. No hold-out or post-publication split (L20–22).**
- **Fix:** report the full sample, the last 30%, and post-2019. Use `report()`-style output or replicate it.

**4. Wrong benchmark (L22).**
- B&H at 19% vol against overnight at 11% vol is not a comparison.
- **Fix:** add a vol-matched B&H row and the excess over it.

**5. Decomposition doesn't reconcile, and dividends are lumped into overnight (L16–19).**
- **Fix:** align all three series to a common index with `dropna` across all three.
- Assert `(1+on)*(1+id) ≈ 1+bh` to within 1e-10.
- Rerun with `auto_adjust=False` to separate price from dividends.

**6. Early-sample costs and taxes.**
- Pre-2001 spreads were several bps.
- Dividends earned from one-night holds don't meet the qualified-dividend holding period, and all gains are short-term.
- After-tax for a taxable account is worse again.
- **Fix:** cost the early years separately, or start in 2002.

---

## What `--synthetic` should show (run it yourself)

In `synthetic_prices`, the open is `close.shift(1) * exp(gap)` with `gap ~ N(0, 0.004)`, independent of everything else. If the code is correct, a run should show:

- **Overnight:** CAGR ≈ 0, vol ≈ 0.004 × √252 ≈ **6.4%**, Sharpe ≈ 0.
- **Intraday:** carries all of the synthetic drift.

If overnight shows a meaningful Sharpe on synthetic data, there's a bug in L18. This tests the mechanics only. It says nothing about whether the real effect is real.

---

## The 3 tests to run next

**1. Cost sweep × sample split** (I'll implement this if you agree). Net overnight stats at 0, 0.25, 0.5, 1, 1.5, 2, 5 and 10 bps per side, each for:
- the full sample,
- the last 30%,
- post-2019,
- 2002 onward (post-decimalization).

It will also print a vol-matched B&H row, the break-even bps, and the t-stat for each case. It will honour `--cost-bps`. **Kill criterion:** if net t < 2 at 1 bp in the hold-out, reject.

**2. Data integrity and dividend attribution.**
- Assert the daily product identity.
- Count NaN, zero and stale opens (open == previous close).
- Flag gaps over 5% that reverse.
- Rerun with `auto_adjust=False` to show how much of the overnight edge is just dividends.

**3. Stability.**
- Rolling 3-year overnight-minus-intraday Sharpe.
- Calendar-year table.
- The same decomposition on QQQ and IWM.

A real effect should look like a plateau across time and across indices. A spike in one era or one ticker is the paper's sample talking.

Say yes and I'll write test #1 as a drop-in replacement for `main()` (or a separate script, if you'd rather keep the decomposition pure).