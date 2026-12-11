# /critique code/strategies/pairs_trading.py (claude-opus-5-5, end_turn)

## stdout given

```
==============================================================================
 pairs KO/PEP   |   avg annual turnover: 4.5x   |   hold-out starts 2022-03-07
==============================================================================
                              years  CAGR %  Vol %  Sharpe  t-stat  MaxDD %  Hit rate %
pairs KO/PEP (net, full)       15.8   -2.53   6.31   -0.37   -1.49   -34.18        18.4
pairs KO/PEP (net, last 30%)    4.7   -2.12   7.80   -0.24   -0.51   -14.52        20.8
pairs KO/PEP (gross, full)     15.8   -2.09   6.31   -0.30   -1.20   -29.65        18.4
------------------------------------------------------------------------------
 Sharpe needs roughly (2 / Sharpe)^2 years to be trusted. t-stat > 2 is the bare minimum.
 Ask Claude to stress-test this: https://github.com/RitOnchain/awesome-claude-trading/blob/main/backtesting/README.md
 More free quant tools: https://hft.md  ·  https://quants.md  ·  follow https://x.com/RitOnchain
```

## Critique

# Review: `code/strategies/pairs_trading.py` (KO/PEP rolling z-score pairs)

**About the numbers:** I can't execute code in this conversation, so I did **not** run `--synthetic`. Every number below comes from the Yahoo run you pasted, or is arithmetic on it. Anything that needs a run is listed as a command with no result attached.

```
python code/strategies/pairs_trading.py --synthetic
```

---

## Verdict: **REJECT**

This isn't "fix the costs and ship". The strategy loses money **before costs**, in the full sample and in the hold-out. On top of that, the engine flatters it with same-close fills. Fixing the honesty problems can only make the numbers worse.

### What the output says

| | Sharpe | t-stat | CAGR | MaxDD |
|---|---|---|---|---|
| Net, full (15.8y) | −0.37 | −1.49 | −2.53% | −34.18% |
| Net, hold-out (4.7y) | −0.24 | −0.51 | −2.12% | −14.52% |
| **Gross**, full | **−0.30** | −1.20 | −2.09% | −29.65% |

- **Costs are not the problem.** Gross minus net is about 0.44%/yr. That matches 4.5x turnover × 10 bps. Doubling costs is irrelevant when gross is already negative.
- **The drawdown is a slow bleed, not a crash.**
  - 0.9747^15.8 ≈ 0.67, a 33% cumulative loss. MaxDD is −34%.
  - So the equity curve peaks near the start and ends near its low.
  - There is no "good regime" hiding in there.
- **The hold-out confirms the full sample.** It's negative, though statistically it's noise (t = −0.51).
- **The strategy is not significantly negative either** (gross t = −1.20). The honest reading is "no detectable edge, slight negative drift, and you pay to find that out."

---

## Top issues, ranked by severity

### 1. No edge (verdict driver)
- Gross Sharpe is −0.30 and hold-out Sharpe is −0.24.
- No code fix creates alpha. Every fix below removes optimism.
- **Fix:** don't tune this into shape. Either answer test #3 (is there mean reversion to trade at all?) or drop it.

### 2. The engine trades at the signal's own close, contradicting its stated rule (`qtlib.py` L10, L82, L87–89)
- L10 says signals on day t are "traded at the close of day t+1". L82 says the first return earned is "t+lag → t+lag+1".
- The code does something different:
  - L87 sets `held[t+1] = weights[t]`.
  - L88–89 multiply that by `pct_change()[t+1]`, which is the close(t)→close(t+1) return.
- So a weight computed from **close t** earns the return starting **at close t**. That means it was filled at the same price that generated the signal.
- `pitfalls.md` #1 explicitly calls "today's close to trade at today's close" look-ahead.
- For a z-score mean-reversion signal, this is the most flattering possible assumption. You capture the first day of reversion and any closing-print noise.
- This affects **every script in the repo**, not just this one.
- **Fix:**
  - Either use `lag=2` to get the documented behaviour, or rewrite L82 and L10 to say what the code actually does.
  - Expose `--lag` in `base_args`.

### 3. The z-score is built on a spread you never hold (L23–25, L37)
- L24 computes `spread[s] = ly[s] − beta[s]·lx[s]` with a **different beta each day**.
- L25 then takes the rolling mean and std of that series. So the z-score history mixes 120 different hedge ratios.
- Meanwhile L37 rebalances the hedge daily to the current beta. The P&L you earn is not the P&L of the spread your signal measures.
- Beta drift alone can trigger entries and exits.
- Also:
  - L23 is OLS on **log price levels** of two non-stationary series, with no cointegration test. This is spurious regression unless proven otherwise.
  - If the rolling beta goes ≤ 0, L37 puts both legs on the same side. That is an outright directional bet labelled as a pair.
- **Fix:**
  - Freeze beta at entry, or recompute the window's spread history with today's beta (`ly[w] − β_t·lx[w]`).
  - Don't trade when beta ≤ 0 or the window fails an ADF/Engle-Granger test.

### 4. Exits by forgetting, with no stop (L25, L32–34)
- The only exit is |z| < 0.5. The mean and std are rolling.
- If the relationship breaks, the window absorbs the new level and z drifts back toward 0. The trade "converges" at a loss.
- The code books that as a normal exit, so a structural break looks like successful mean reversion.
- There is no stop-loss and no time stop.
- **Fix:** add a max holding period (e.g. about 2× the estimated half-life) and a z-stop (e.g. |z| > 4). Fix both **before** looking at results, and count them as variants.

### 5. Pair chosen with hindsight (L15)
- KO/PEP is the textbook pair. It was picked because both companies are famous survivors today.
- That is survivorship (#2) and snooping (#5) baked into the default.
- Gatev-Goetzmann-Rouwenhorst is a **universe method**: pairs are selected in a formation period and traded out-of-sample.
- One pair with about 2 round trips a year gives you a few dozen trades over 16 years, which is almost no statistical power.
- **Fix:** test #3.

### 6. Reported stats are diluted by flat days (`qtlib.py` L105–106, L116)
- Days with zero position count as zero-return days in vol, Sharpe and hit rate.
- The 18.4% hit rate is mostly a measure of time out of the market. As a rough inference (not measured), if the in-trade hit rate is about 50%, the strategy is in a position only about a third of the time.
- Vol of 6.3% understates in-trade risk, and there is no trade count.
- **Fix:** add trade-level stats (test #2).

### 7. Not dollar-neutral or market-neutral (L37)
- Net dollar exposure is `pos·(1−β)/(1+|β|)`. That is zero only when β = 1.
- Nothing regresses returns on SPY (pitfall #11).
- **Fix:** report the market beta of strategy returns, or size the legs dollar-neutral.

### 8. Missing and understated costs (`qtlib.py` L90)
- There is no borrow fee on the short leg.
- Turnover only counts target-weight changes. It ignores the daily rebalancing needed to hold constant weights as prices drift.
- Both effects are small here, and both point the same way: the true result is worse than reported.

### 9. NaN handling bug (L30–31)
- On a NaN z, the position goes flat but `state` is **not reset**.
- When data resumes, the old position is re-entered without passing the entry condition.
- KO/PEP data is clean, so this probably has no effect here, but it's a latent bug.
- **Fix:** set `state = 0.0` on the NaN branch.

---

## The 12 pitfalls

| # | Pitfall | Status | Where |
|---|---|---|---|
| 1 | Look-ahead | **FAIL**: same-close execution despite docs | qtlib L10, L82, L87–89 |
| 2 | Survivorship | **FAIL**: hand-picked surviving pair | L15 |
| 3 | Costs | Partial: 10 bps fine for KO/PEP; no borrow; drift turnover ignored | qtlib L90 |
| 4 | Fills/capacity | N/A at this size (mega-cap liquidity) | |
| 5 | Snooping | **FAIL**: pair selection; params are textbook (120/2/0.5), which is OK | L15–18 |
| 6 | Overfitting | Low: few params, no plateau check done | L16–18 |
| 7 | Out-of-sample | Weak: hold-out exists but there's no formation/trading split | qtlib `report` |
| 8 | Short/one-regime | Pass: about 16y including 2020 and 2022 | |
| 9 | Bad data | Minor: NaN state bug | L30–31 |
| 10 | Risk | **FAIL**: MaxDD ≈ entire cumulative loss; vol diluted by flat days | qtlib L105–106 |
| 11 | Hidden beta | **Unchecked**: net exposure ≠ 0 unless β = 1 | L37 |
| 12 | Past repeats | **FAIL**: no economic story for why KO/PEP mispricing persists or who pays you; the result shows no edge in this sample | |

---

## The 3 tests to run next

### 1. Execution-honesty plus noise baseline (implement first)
- Add `--lag` to `base_args` and pass it through on L38: `backtest(px, w, a.cost_bps, lag=a.lag)`.
- Fix the `qtlib` docstrings L10 and L82 so they describe what the code does.
- Run a 2×2 grid, reading gross and net for each:

| | `--lag 1` | `--lag 2` |
|---|---|---|
| Real data | | |
| `--synthetic` | | |

- What to expect:
  - On synthetic data, KO and PEP get independent idiosyncratic random walks, so they are **not** cointegrated. Positive Sharpe there means a bug.
  - On real data, if lag 2 is materially worse than lag 1, the engine bias was propping the numbers up. That repo-wide finding matters more than this strategy.

### 2. Trade-level autopsy
For every trade, log:
- entry and exit date, holding days
- z at entry and exit
- beta at entry and exit
- P&L

Then check:
- How many exits happened because the rolling mean or std moved rather than the spread reverting.
- Whether a pre-committed time stop and z-stop change the sign. Fix those values first and don't tune them.

### 3. Is there anything to trade?
- Run rolling Engle-Granger/ADF on the formation window and estimate the spread half-life.
- Trade only when the pair is cointegrated, with beta frozen at entry.
- If the answer is "rarely cointegrated", stop. If it is, scale to a GGR-style universe: point-in-time sector members, formation then trading periods, and a count of every variant tried.

**Want me to implement test #1?** That means the `--lag` flag in `qtlib.base_args`, the pass-through on L38, and the docstring corrections in `qtlib.py` L10 and L82. It won't change any default behaviour until you decide whether `lag=2` should become the repo default.