# /critique code/strategies/betting_against_beta.py (claude-opus-5-5, end_turn)

## stdout given

```
==============================================================================
 betting against beta   |   avg annual turnover: 3.8x   |   hold-out starts 2020-09-02
==============================================================================
                                      years  CAGR %  Vol %  Sharpe  t-stat  MaxDD %  Hit rate %
betting against beta (net, full)       20.8    1.30  17.30    0.16    0.74   -44.58        50.9
betting against beta (net, last 30%)    6.2   -0.07  21.44    0.10    0.26   -25.51        49.0
betting against beta (gross, full)     20.8    1.69  17.30    0.18    0.84   -44.24        51.0
benchmark (full)                       20.8   10.70  19.25    0.62    2.85   -55.19        54.9
benchmark (last 30%)                    6.2   13.75  16.94    0.85    2.11   -24.50        53.9
------------------------------------------------------------------------------
 Sharpe needs roughly (2 / Sharpe)^2 years to be trusted. t-stat > 2 is the bare minimum.
 Ask Claude to stress-test this: https://github.com/RitOnchain/awesome-claude-trading/blob/main/backtesting/README.md
 More free quant tools: https://hft.md  ·  https://quants.md  ·  follow https://x.com/RitOnchain
```

## Critique

# Review: `code/strategies/betting_against_beta.py`

## Verdict: **REJECT**

There is no edge here, gross or net, in-sample or out. The construction also doesn't do what its docstring claims (line 4: "portfolio's beta is ~0"), so this isn't even a fair test of BAB. Fixing the code is worthwhile only if you want a real test of the idea. Nothing in this output justifies capital.

**What I ran:** nothing. I can't execute code in this session, so I have **no `--synthetic` numbers** and won't make any up. Everything below uses the real Yahoo output you supplied (run 2026-12-11) plus a reading of the code.

---

## What the numbers say

| | Sharpe | t-stat | CAGR | Vol | MaxDD |
|---|---|---|---|---|---|
| BAB net, full (20.8y) | 0.16 | 0.74 | 1.30% | 17.30% | −44.58% |
| BAB net, hold-out (6.2y) | 0.10 | 0.26 | −0.07% | **21.44%** | −25.51% |
| BAB gross, full | 0.18 | 0.84 | 1.69% | 17.30% | −44.24% |
| SPY, hold-out | 0.85 | 2.11 | 13.75% | **16.94%** | −24.50% |

- **Net vs gross:** costs take about 0.39%/yr (3.8x turnover × 10 bps, which matches). Costs are not the problem. The gross t-stat is 0.84. There is nothing to protect from costs.
- **Hold-out vs full:** Sharpe goes from 0.16 to 0.10 and the hold-out CAGR is negative.
  - Rough arithmetic: full mean ≈ 0.16 × 17.3 ≈ 2.8%/yr and hold-out mean ≈ 0.10 × 21.4 ≈ 2.1%/yr.
  - So the first 70% can't be much above Sharpe ~0.2 either. It never worked, so this isn't decay.
- **The real red flag:** a supposedly beta-neutral long/short book ran at **21.4% vol in the hold-out, above SPY's 16.9%**, and drew down 44.6% over the full sample. Market-neutral portfolios don't do that. Something large and unhedged is in this book. Issues 1–3 below explain what it probably is.

---

## The 12 pitfalls

| # | Pitfall | Status | Where / why |
|---|---|---|---|
| 1 | Look-ahead | **Pass** on signal timing | Beta uses data through *t* (line 24). Month-end weights (line 32) are shifted 1 bar (`qtlib.py` line 87). Universe choice is hindsight, see #2. |
| 2 | Survivorship | **Fail** | Line 14: 30 hand-picked names that are mega-caps *today* (NVDA, AMZN, UNH, AAPL). |
| 3 | Costs | **Partial** | 10 bps is fine for mega-caps. No short borrow, no financing of the net-long leg, and free implicit daily rebalancing (`qtlib.py` 86–91). |
| 4 | Fills / capacity | Pass | Mega-caps, trades at the close. Realistic. |
| 5 | Data snooping | Mostly pass | Round parameters (252-day window, 30/70 splits). Line 18 exposes `--window`, so count every variant you try. Unknown how many universes were tried. |
| 6 | Overfitting | N/A | Few parameters, and nothing was found to overfit. |
| 7 | Out-of-sample | **Fail** | Hold-out t = 0.26. |
| 8 | Sample length | Pass on length | 20.8 years includes 2008, 2020 and 2022. No sub-period table beyond the single split. |
| 9 | Bad data | **Unverified** | Spin-offs in this universe (see issue 6). |
| 10 | Risk | **Fail** | −44.6% drawdown and market-level vol for a "neutral" book. Time under water not reported. |
| 11 | Hidden beta / leverage | **Fail (untested claim)** | Line 4 claims beta ~0. Nothing measures it, and the vol says otherwise. |
| 12 | Past repeats | Weak | The leverage-constraint story is real. But the hold-out (2020-09 onward) is entirely post-publication (2014) and shows nothing. |

---

## Top issues, ranked by severity

### 1. "Beta ~0" is asserted, never checked, and probably false (lines 24, 28–29, 31)

**The problem:**
- Line 24 uses raw, unshrunk 252-day OLS betas.
- Estimated betas mean-revert. Low-beta estimates are biased low and high-beta estimates are biased high.
- Line 29 levers the long leg by 1/b_low. If b_low is 0.5 ex-ante but 0.7 realized, the long leg carries about 1.4 beta, not 1.
- The short leg is under-hedged for the mirror-image reason.
- Line 31 rescales gross to 2. That preserves the ex-ante beta of zero, but it also preserves the ex-post error.

The 17–21% vol is consistent with leftover market exposure. I can't tell you the sign or size without running a regression, which is test 1 below.

**Fix:**
- Shrink betas the way Frazzini–Pedersen do: β_shrunk = 0.6·β̂ + 0.4·1. Ideally, also use their estimator: correlation from 5 years of overlapping 3-day returns, times the 1-year vol ratio.
- Then verify ex-post: regress `res["net"]` on SPY, both full-sample and on a rolling 252-day window.

### 2. It is a sector bet, not a beta bet (line 14 combined with line 26)

**The problem:**
- With this universe, the bottom 30% by beta will mostly be KO, PG, PEP, JNJ, WMT, MCD, VZ, T, PFE.
- The top 30% will mostly be NVDA, AMZN, AAPL, MSFT, INTC, BA, BAC, JPM, CAT.
- The result is "long staples/telecom/pharma, short tech/banks." From 2020 to 2026 that means being short the mega-cap tech rally. That alone could explain the hold-out vol.
- This is my hypothesis, not a measured fact.

**Fix:**
- Rank betas within sector, or at least print the sector net exposure of each leg.
- Regress the returns on market, size, value, momentum and quality factors, not just SPY.

### 3. Nine names per leg in a hindsight universe (line 14, lines 26–27)

**The problem:**
- 30% of 30 stocks is 9 longs and 9 shorts. One short position in NVDA can swamp the whole beta effect.
- The universe is today's survivors. Dead high-beta names (Lehman, Countrywide, WaMu, AIG's collapse) are missing, and those are exactly what BAB would have shorted.
- Known future winners like NVDA and AMZN are present on the short side.
- So the bias here likely runs *against* BAB. That doesn't rescue the strategy. It means the test can't tell you anything either way.

**Fix:**
- Use point-in-time S&P 500 or Russell 1000 constituents with delisting returns (CRSP or similar).
- If you can't get that data, state openly that this universe cannot test BAB.

### 4. Financing and borrow costs are missing (line 29; `qtlib.py` 88–91, 106)

**The problem:**
- By construction the book is **net long dollars**, because 1/b_low > 1/b_high.
- Example: betas of 0.6 and 1.4 scaled to gross 2 give about 1.4 long and 0.6 short.
- If your broker doesn't credit short proceeds, the long leg exceeds capital and must be financed. At hold-out-era rates of 4–5%, that is a real drag.
- Short borrow is also not charged.
- Separately, Sharpe (`qtlib.py` line 106) is computed on raw returns, not excess returns.

**Fix:**
- Compute the F&P definition: r_BAB = (1/β_L)(r_L − rf) − (1/β_H)(r_H − rf).
- Charge rf on financed notional and a borrow fee on short notional.
- Print the average and range of net dollar exposure.

### 5. Turnover is understated (`qtlib.py` 86–91)

**The problem:**
- Weights are held constant between month-ends and multiplied by daily returns. That simulates **free daily rebalancing** back to target.
- A real portfolio drifts. So the reported 3.8x turnover is too low, and the simulated returns are from a portfolio you aren't actually trading.
- This is minor next to issues 1–4, but it affects every strategy built on `qtlib`.

**Fix:** let weights drift with returns between rebalance dates, and charge the turnover needed to get back to target.

### 6. Spin-off adjustments are unverified (`qtlib.py` 65–69)

**The problem:** this universe has several spin-offs, and Yahoo's adjustment for them is inconsistent:
- GE: GEHC 2023, GEV 2024
- T: WBD 2022
- MRK: Organon 2021
- PFE: Viatris 2020
- IBM: Kyndryl 2021
- JNJ: Kenvue 2023

A single unadjusted spin-off shows up as a fake −20% to −50% day and corrupts the beta estimates.

**Fix:** flag any daily return with |r| > 20% and eyeball each one. I haven't checked these, so this is a risk, not a finding.

### 7. Fragile market definition and the wrong benchmark (lines 20, 35)

**The problem:**
- Line 20 sets `mkt = a.tickers[0]`. Pass `--tickers AAPL ...` and AAPL silently becomes "the market."
- Line 35 compares a neutral strategy against SPY's total return, which is the wrong yardstick. The right yardstick is zero (or cash), plus a regression on SPY.

**Fix:**
- Add a separate `--market` argument.
- Report alpha and beta instead of a side-by-side with SPY.

### Note on `--synthetic` for this strategy

The synthetic generator (`qtlib.py` 41–44) gives every asset the **same** loading on the common factor, and "SPY" is just another random series. There is no true beta dispersion to find. A synthetic run is a pure-noise null and should come out near Sharpe 0. It's worth running, but it can't validate the beta-ranking logic.

---

## The 3 tests to run next

### 1. Ex-post exposure audit (do this first)

On the existing `res` and `w`, compute:
- Full-sample OLS of `res["net"]` on SPY daily returns: alpha (annualized), beta, t-stats.
- The same regression for the in-sample 70% and the hold-out 30% separately.
- A rolling 252-day beta, with its min, median and max.
- Net dollar exposure `w.sum(axis=1)` and the per-leg gross over time.
- Sector net exposure of each leg at each rebalance, using a hard-coded sector map.

This tests the one claim the strategy makes. If the realized beta is materially non-zero, every number above is mostly a market or sector bet, and issues 1–2 are confirmed.

### 2. Rebuild it as actual BAB, one change at a time, counting every variant

The changes, in order:
1. Shrunk betas.
2. Excess returns with rf financing and borrow costs.
3. Sector-neutral ranking.
4. Drift-aware turnover.

Re-check ex-post beta after each change. Ideally use a point-in-time universe. If you can't get one, write down that this universe can't answer the question.

### 3. Placebo and sub-period robustness

- **Placebo:** randomly permute the beta ranks across stocks at each month-end, about 500 times. See where Sharpe 0.16 falls in that distribution. With 9 names per leg, I'd expect it to sit comfortably inside the noise.
- **Sub-periods:** add a non-overlapping 3-year Sharpe table and a run with doubled costs.
- Run `--synthetic` across 20 seeds as a sanity null.

**Want me to implement test 1?** It's a self-contained addition to `betting_against_beta.py`, behind an `--audit` flag, with no changes to `qtlib.py`. You'd run it and paste the output back. I won't report numbers I haven't seen.

<sub>Educational review only, not investment advice.</sub>