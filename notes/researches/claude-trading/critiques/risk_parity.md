# /critique code/strategies/risk_parity.py (claude-opus-5-5, end_turn)

## stdout given

```
==============================================================================
 inverse-vol risk parity   |   avg annual turnover: 0.5x   |   hold-out starts 2021-02-16
==============================================================================
                                         years  CAGR %  Vol %  Sharpe  t-stat  MaxDD %  Hit rate %
inverse-vol risk parity (net, full)       19.3    5.74   7.08    0.82    3.62   -17.98        54.0
inverse-vol risk parity (net, last 30%)    5.8    4.51   7.95    0.59    1.43   -17.98        53.2
inverse-vol risk parity (gross, full)     19.3    5.80   7.08    0.83    3.66   -17.96        54.0
benchmark (full)                          19.3    8.24  11.34    0.75    3.32   -31.39        55.1
benchmark (last 30%)                       5.8    7.14  10.78    0.69    1.67   -21.02        53.0
------------------------------------------------------------------------------
 Sharpe needs roughly (2 / Sharpe)^2 years to be trusted. t-stat > 2 is the bare minimum.
 Ask Claude to stress-test this: https://github.com/RitOnchain/awesome-claude-trading/blob/main/backtesting/README.md
 More free quant tools: https://hft.md  ·  https://quants.md  ·  follow https://x.com/RitOnchain
```

## Critique

# Review: `code/strategies/risk_parity.py`

**I could not run anything.** I have no code execution here, so I have **no `--synthetic` numbers**. Everything below comes from reading the code and from the Yahoo run you pasted. Where I derive a number from your output, I show the arithmetic and label it approximate.

---

## Verdict: **FIX**, and reject the headline claim for now

The claim this script implies is "inverse-vol risk parity beats 60/40." Your own output does not support it:

- **Full-sample edge is small.** Sharpe is 0.82 vs 0.75.
- **The edge reverses in the hold-out.** Sharpe is 0.59 vs 0.69.
- **The edge sits in the first 70%.** Backing it out from your numbers (approximate):
  - In-sample: RP Sharpe ≈ 0.94 vs 60/40 ≈ 0.78.
  - Hold-out: 0.59 vs 0.69.
- **The worst drawdown is recent.** RP's −17.98% is the same in the full sample and the hold-out, so its worst loss happened after Feb 2021, not in 2008. That fits stocks and bonds falling together in 2022, though the output doesn't show the date.
- **Per unit of risk, it drew down more than 60/40 in the hold-out.** Drawdown divided by vol: RP 17.98 / 7.95 ≈ 2.3 vs 60/40 21.02 / 10.78 ≈ 1.9.
- **The metrics favor low-vol portfolios.** Sharpe ignores the cash rate, and the comparison is at unequal volatility.

Why not reject outright: the code is cheap, has few parameters, uses liquid ETFs, and has no fatal look-ahead. The backtest just cannot answer the question yet.

---

## The 12 pitfalls

| # | Pitfall | Status | Where / why |
|---|---|---|---|
| 1 | Look-ahead | ⚠️ Minor here, real in the library | `qtlib.py` L87–89. With `lag=1`, `held[t] = w[t-1]` earns `P[t]/P[t-1]-1`. A weight computed from close *t−1* is therefore filled *at close t−1*. The docstrings at L10 and L82 claim "traded at close of t+1" and "first return is t+lag → t+lag+1". Both are wrong by one bar: this is same-close execution, which pitfalls.md #1 names explicitly. Impact on a monthly 126-day inverse-vol signal is tiny. Every faster strategy in the repo inherits it. |
| 2 | Survivorship / selection | ⚠️ | `risk_parity.py` L13: five ETFs hand-picked with hindsight. GLD is in, after a decade where gold carried the diversifier role. There is no point-in-time universe question for ETFs, but there is a "why these five?" question. |
| 3 | Transaction costs | ✅ Mostly | 10 bps per unit of turnover is conservative for SPY, TLT, IEF and GLD. Gross minus net is about 6 bps/yr, so doubling costs adds about 6 bps more drag. That is irrelevant. |
| 4 | Fills / capacity | ✅ | Liquid ETFs, monthly rebalance. |
| 5 | Data snooping | ⚠️ Low | Window 126 and monthly rebalance are defaults. `--window` (L14) invites tuning, and no neighbouring windows are reported. |
| 6 | Overfitting | ✅ | Effectively zero fitted parameters. |
| 7 | Out-of-sample | ❌ Fails | Hold-out Sharpe is 0.59 (t = 1.43) and below the benchmark's 0.69. Full-sample t = 3.62 tests "return ≠ 0", which is not the claim. |
| 8 | Short / one-regime sample | ❌ | Most of 2007–2020 had falling rates, a structural tailwind for a bond-heavy book. The hold-out is the first rate-up regime, and it is where the strategy loses. |
| 9 | Bad data | ⚠️ Minor | `qtlib.py` L69 drops only all-NaN rows. `pct_change()` (L17, and qtlib L88) uses pandas' default fill, so a missing day in one ETF becomes a silent stale price. If a window ever has zero std, `1/std` (L18) gives `inf`. |
| 10 | Ignoring risk | ⚠️ | The drawdown is reported, but RP's worst drawdown is a recent stock-bond co-crash. "Lower drawdown than 60/40" is partly just "lower vol." |
| 11 | Hidden leverage / beta | ❌ Inverted | The issue is hidden **duration**, not leverage; see issue 2. Also, AFP 2012's result depends on *levering* risk parity. This version is unlevered, so it does not test the paper. |
| 12 | Past repeats | ❌ | The economic story (leverage aversion, betting against beta) needs leverage. Without leverage, there is no edge story. What remains is a low-vol, bond-heavy allocation that worked while bonds rallied. |

---

## Top issues, ranked

### 1. The comparison flatters risk parity (fatal for the conclusion)

- **Sharpe excludes the risk-free rate.** In `qtlib.py` L106, Sharpe is `rets.mean()/rets.std()` with no cash rate subtracted.
  - That inflates low-vol strategies more. Ignoring an average T-bill rate of *c* inflates Sharpe by about *c*/vol: roughly 1.4× more for RP (7% vol) than for 60/40 (11%).
  - Hold-out: RP's arithmetic mean ≈ 0.59 × 7.95% ≈ 4.7%/yr. T-bills over Feb 2021–Dec 2026 were very likely several percent a year (verify with `^IRX` or BIL). Its excess return over cash in the hold-out may be close to zero.
- **The volatilities differ.** RP runs at 7.1% vol and 60/40 at 11.3%, so CAGR, drawdown and t-stat are not comparable.
- **The Sharpe gap is noise.** 0.07 over 19 years is not significant (rough standard error of a Sharpe *difference* between correlated portfolios is ≈ 0.1–0.2).
- **Fix:**
  - Compute excess-return Sharpe against T-bills.
  - Scale RP to the benchmark's vol, with financing at T-bill + a spread.
  - Test the Sharpe difference (Ledoit-Wolf / Memmel test or block bootstrap).

### 2. It isn't risk parity; it's a duration bet

- **The weights ignore correlation.** `risk_parity.py` L18–19 sets weights to 1/σ only.
- **The two bond ETFs double-count.** TLT and IEF are both Treasuries and highly correlated, so duration gets two seats.
- **IEF dominates.** It has the lowest vol, so it gets the largest weight. With typical vols (illustrative, not measured), Treasuries end up around half the book.
- **The docstring is wrong.** L4 says "each contributes roughly the same risk." That is false whenever correlations are unequal.
- **Fix:**
  - Print realized risk contributions (wᵢ·(Σw)ᵢ / w'Σw).
  - Implement equal-risk-contribution with a rolling covariance, or drop one of TLT/IEF.

### 3. Regime dependence

- **The evidence:** the edge sits in the falling-rate years, and the worst drawdown is in the hold-out.
- **Fix:** split results by the sign of the rolling stock-bond correlation and by rate direction. That tells you whether this is a strategy or a 2008–2020 artifact.

### 4. Execution timing bug in qtlib (library-wide)

- **The bug:** `qtlib.py` L87–89 vs the docstrings at L10 and L82, as described in pitfall 1.
- **Fix:** set the default `lag=2`, or add open-price execution. Then rerun every strategy in the repo. This one will barely move; the short-term reversal script might not survive.

### 5. Free daily rebalancing and understated turnover

- **The problem:** in `qtlib.py` L86–90, weights are held constant between month-ends. The gross return is therefore a *daily-rebalanced* constant-weight portfolio, with no cost charged and no drift.
  - Real holdings drift, and the month-end trade back to target is never charged.
  - The reported 0.5×/yr turnover is understated.
- **Impact:** small at 10 bps, but it also gives a free rebalancing bonus.
- **Fix:** drift weights by asset returns between rebalances and charge turnover against the drifted weights.

### 6. Fragile, costless benchmark

- **Positional tickers:** `risk_parity.py` L21 hard-codes `a.tickers[0]` and `a.tickers[2]`. Pass `--tickers` in another order and the benchmark silently becomes nonsense.
- **Unequal treatment:** the benchmark is rebalanced daily with zero costs.
- **Fix:** name the benchmark tickers explicitly and run 60/40 through `backtest()` with the same rebalance schedule and costs.

### 7. The `--synthetic` check is nearly vacuous here

- **Why:** in `qtlib.py` L41–43, every synthetic asset has the same vol (common 0.8% + idio 1.2%). Inverse-vol then collapses to about 1/N.
- **What it still tells you:** it tests plumbing, not the idea. Run it anyway and paste the output:

```
python code/strategies/risk_parity.py --synthetic
```

- **What to check:** RP vs "benchmark" should be indistinguishable apart from drift luck.

---

## The 3 tests to run next

1. **Excess-of-cash, vol-matched comparison with a significance test.** This decides whether there is anything here at all.
   - Pull T-bill returns (`^IRX`, or BIL as a tradable proxy).
   - Compute excess-return Sharpe for both portfolios.
   - Lever RP to 60/40's realized vol (ex-ante, from trailing vol, to avoid look-ahead) with financing at T-bill + 50 bps.
   - Report the Sharpe difference with a block-bootstrap p-value, for the full sample and the hold-out.

2. **Risk-contribution diagnostics plus an ERC variant.**
   - Log average weights and risk contributions per asset.
   - Add a correlation-aware equal-risk-contribution version, and a no-IEF variant.
   - Report windows 63, 126 and 252 **all together** (count them as 3+ variants, so require t > 3).

3. **Regime and execution robustness.**
   - Split performance by the sign of the 36-month SPY/IEF correlation, and by 2007–2020 vs 2021–now.
   - Rerun with `lag=2` and drifting weights to confirm the qtlib fixes don't change the story.

Say the word and I'll implement test 1 as a standalone script (`code/strategies/risk_parity_excess.py`). It will leave qtlib untouched, so you can diff it against the current output. You'll need to run it and paste the results, since I can't execute it here.