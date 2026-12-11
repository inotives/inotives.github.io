# /critique code/strategies/short_term_reversal.py (claude-opus-5-5, end_turn)

## stdout given

```
==============================================================================
 weekly reversal   |   avg annual turnover: 157.0x   |   hold-out starts 2022-06-16
==============================================================================
                                 years  CAGR %  Vol %  Sharpe  t-stat  MaxDD %  Hit rate %
weekly reversal (net, full)       14.9  -15.48  21.41   -0.68   -2.62   -92.75        47.6
weekly reversal (net, last 30%)    4.5  -23.16  26.73   -0.85   -1.80   -77.24        48.3
weekly reversal (gross, full)     14.9   -1.08  21.30    0.06    0.21   -65.73        50.0
benchmark (full)                  14.9   17.85  15.77    1.12    4.32   -30.45        56.0
benchmark (last 30%)               4.5   18.82  14.41    1.27    2.68   -17.01        54.4
------------------------------------------------------------------------------
 Sharpe needs roughly (2 / Sharpe)^2 years to be trusted. t-stat > 2 is the bare minimum.
 Ask Claude to stress-test this: https://github.com/RitOnchain/awesome-claude-trading/blob/main/backtesting/README.md
 More free quant tools: https://hft.md  ·  https://quants.md  ·  follow https://x.com/RitOnchain
```

## Critique

# Review: `code/strategies/short_term_reversal.py`

**I ran nothing.** I can't execute code in this session, so I did not run `--synthetic`. The only numbers below come from the Yahoo output you pasted, or from arithmetic on that output, which I label as such.

---

## Verdict: **REJECT**

There is no edge to fix. Before costs the strategy makes nothing: gross Sharpe is 0.06 with a t-stat of 0.21 over 14.9 years. After costs it is a reliable way to lose money: net CAGR is −15.5%, net t-stat is −2.62, and max drawdown is −92.75%. The hold-out (last 30%) is worse than the full sample on every net metric. The engine has two biases that flatter a reversal strategy, so the true result is probably worse than shown.

The docstring (line 4) says "try --cost-bps 0, 10 and 30 and watch the edge vanish." That framing is wrong. Costs are not killing an edge. There was no edge to begin with.

---

## What the output actually says

| | Net full | Net hold-out | Gross full | Benchmark full |
|---|---|---|---|---|
| CAGR % | −15.48 | −23.16 | −1.08 | 17.85 |
| Sharpe | −0.68 | −0.85 | **0.06** | 1.12 |
| t-stat | −2.62 | −1.80 | **0.21** | 4.32 |
| MaxDD % | −92.75 | −77.24 | −65.73 | −30.45 |

Arithmetic from these numbers (not new results):
- **Cost drag.** 157× turnover × 10 bps ≈ 15.7%/yr. The observed gap between gross and net CAGR is about 14.4 points, which is consistent.
- **Gross mean return** ≈ Sharpe × vol = 0.06 × 21.3% ≈ **1.3%/yr**.
- **Break-even cost** ≈ 1.3% / 157 ≈ **0.8 bps per unit of turnover**. No one trades a 5-names-per-side book that cheaply, not even in mega caps.
- **Volatility is too high for a hedged book.** A "dollar-neutral" strategy runs at 21% vol, above the long-only benchmark's 15.8%. That points to concentration or unhedged factor exposure, not a hedged book.
- **Missing number.** Gross hold-out is not reported (`qtlib.py` lines 124–128 print gross for the full sample only). So you can't tell whether the gross edge decayed or was never there.

---

## The 12 pitfalls

| # | Pitfall | Status | Where |
|---|---|---|---|
| 1 | Look-ahead | **FAIL (documentation lies)** | `qtlib.py` L87 vs L10, L82 |
| 2 | Survivorship | **FAIL** | `short_term_reversal.py` L13 |
| 3 | Transaction costs | **FAIL (partly uncharged)** | `qtlib.py` L87–91 |
| 4 | Fills / capacity | Minor | close fills assumed, no borrow |
| 5 | Data snooping | Watch | L17 exposes `--lookback` |
| 6 | Overfitting | N/A | no fitted parameters, nothing to overfit |
| 7 | Out-of-sample | Pass (mechanically) / FAIL (result) | hold-out exists, and it's worse |
| 8 | Short / one-regime sample | Weak | 2012–2026, a mega-cap-leadership regime |
| 9 | Bad data | Unchecked | `qtlib.py` L65, L88 |
| 10 | Risk | **FAIL** | −92.75% MaxDD, no sizing or vol control |
| 11 | Hidden beta | **Unchecked, wrong benchmark** | `short_term_reversal.py` L25 |
| 12 | Past repeats | **FAIL** | a 1990 anomaly, largely decayed in large caps |

---

## Top issues, ranked by severity

### 1. No gross edge in this universe (fatal)
Gross t-stat is 0.21. Nothing about costs, timing, or sizing matters if the signal has no predictive power before costs.

**Fix:** none at the code level. Either kill it, or write a *new* hypothesis before testing, for example "market- and sector-residual reversal in a broad point-in-time universe." Treat that as a new test with its own variant count, not a tweak of this one.

### 2. Turnover is structurally unaffordable (fatal on its own)
At 157×/yr, you need more than 15% gross alpha at 10 bps, or more than 4.7% at 3 bps. The gross alpha here is 1.3%.

**Fix (only if issue 1 is ever solved):**
- Trade only names crossing into or out of the extreme buckets, using no-trade bands.
- Use staggered or overlapping holding periods.
- Compute and print break-even cost on every run.

### 3. Execution timing contradicts its own documentation (look-ahead, pitfall #1)
- The `qtlib.py` header (L10) says signals are "traded at the close of day t+1."
- The docstring (L82) says the first return earned is "t+lag → t+lag+1."
- The code (L87, `held = weights.shift(lag)` with `lag=1`) actually earns the close t → close t+1 return on a signal computed *at close t*.

That is same-close execution: you trade at the very price your signal was built from. For a reversal signal this is the worst case, because closing-print noise and bid-ask bounce create mechanical negative autocorrelation you can't capture in real life. The bias flatters the strategy, and it still loses.

**Fix:** run with `lag=2` (true next-close execution), or trade at the t+1 open via `load_prices(..., with_open=True)`. Also correct the docstrings in `qtlib.py` L10 and L82, because every other strategy in the repo inherits this lie.

### 4. The engine gives away free daily reversal trades (pitfall #3)
In `qtlib.py`, L89 computes `held * asset_rets` with weights that stay constant between rebalances. That implicitly rebalances every name back to target *every day*, which means buying each day's losers and selling its winners within each leg. Costs (L90) are charged only on changes in the *target* weight, so those daily trades are free.

For a reversal strategy, that is a hidden, uncosted contrarian overlay, and it biases the result upward.

**Fix:** let holdings drift with prices between Fridays and charge costs on actual trades: `|target − drifted weights|` on rebalance days.

### 5. Universe chosen with hindsight and far too concentrated (pitfall #2)
L13 is 25 of *today's* mega caps (NVDA, META, AAPL, and so on), picked knowing they survived and thrived. With `top=0.2`, the book is 5 names long and 5 names short. Shorting last week's winners in a list chosen *because* those names compounded for a decade builds in a loss. The direction of the survivorship bias here is unusual, but the test is invalid either way.

The concentration also explains the 21% vol: idiosyncratic noise from 10 names swamps any signal.

**Fix:** use a point-in-time universe of at least several hundred names (index constituents as of each date, delisted names included) and decile portfolios.

**Side bug:** before META's IPO (May 2012) there are 24 valid names. `rank_long_short` (`qtlib.py` L164–165, `r > 0.8` vs `r <= 0.2`) then selects 5 longs and 4 shorts. It's still dollar-neutral, but the legs are asymmetric.

### 6. Wrong benchmark, beta never measured (pitfall #11)
L25 benchmarks a dollar-neutral long/short book against an equal-weight long-only basket that is rebalanced daily and pays no costs. The comparison is meaningless.

Dollar-neutral is also not beta-neutral. Last week's losers in a selloff tend to be higher-beta, and in a mega-cap momentum regime this book is structurally short momentum. The −15%/yr may be mostly an anti-momentum factor bet, not "reversal failing."

**Fix:**
- Benchmark against zero (or cash).
- Regress net returns on market and a 12-1 momentum long/short built from the same universe.
- Report alpha, beta, and their t-stats.
- If the hypothesis is reopened, beta-neutralize and sector-neutralize.

### 7. Risk is unmanaged (pitfall #10)
- No vol targeting, position caps, or kill switch.
- A −92.75% drawdown means the strategy is effectively dead.
- No financing or borrow is modeled: no short rebate, no borrow fee (small for mega caps, but nonzero).

**Fix:** vol-target the book, and write drawdown and daily-loss kill rules *before* any re-test.

### 8. Minor issues
- **Holiday Fridays (L22).** If Friday is a market holiday (Good Friday, some July 4ths and Christmases), there's no row, so that week isn't rebalanced and positions are held two weeks. Use the last trading day of each week instead of `dayofweek == 4`.
- **No data checks (pitfall #9).** `qtlib.py` L88 fills missing returns with 0. A gap followed by a catch-up jump becomes a fake one-day move that feeds the reversal signal directly. Check for one-day moves above 30% that reverse, and check corporate actions (for example, T's 2022 WarnerMedia spin-off) against Yahoo's adjusted series.
- **Parameter sweeps (L17).** `--lookback` is exposed. If anyone sweeps it, log every variant and require t > 3.
- **Literature decay (pitfall #12).** Classic 1-week reversal is a published 1990 anomaly concentrated in small, illiquid names. No economic story is given for why it would survive in the 25 most liquid stocks on earth in 2012–2026, or who would be on the other side.

---

## The 3 tests to run next

**First, the sanity check I could not run:**
```
python code/strategies/short_term_reversal.py --synthetic
```
What to expect, by reasoning only and not as a result: the synthetic generator has *positive* lag-1 autocorrelation (`qtlib.py` L47, `0.03 * rets[t-1]`), which means built-in momentum. A reversal strategy should therefore show **negative gross** on synthetic data. If gross comes out positive on synthetic, the engine has a bug.

**Test 1: timing × cost grid with break-even cost.**
- Run `lag ∈ {1, 2}` × `cost_bps ∈ {0, 2, 5, 10}`.
- For each cell, print gross and net Sharpe and t-stat, **gross hold-out** stats (currently missing), annual turnover, and break-even bps (gross annual mean / annual turnover).
- Run it on both Yahoo and synthetic data.

This answers the two questions that decide whether issue 1 is final: does any gross edge exist under honest next-close execution, and what cost level would it need?

**Test 2: placebo / null distribution.**
Build 500 random long/short books on the same universe with the same weekly schedule, the same 5×5 structure, and roughly the same turnover. Plot where the strategy's gross Sharpe (0.06) falls in that distribution. If it sits mid-distribution, the "signal" is indistinguishable from picking names at random.

**Test 3: factor attribution plus a residual-reversal re-spec.**
- Regress daily net returns on the market (EW basket) and a 12-1 momentum long/short from the same universe, and report alpha and betas with t-stats.
- Then, as a separately pre-registered hypothesis, rank on *market-residual* 5-day returns instead of raw returns.

This tells you whether the losses are "reversal doesn't work" or "you were short momentum during a decade of persistent mega-cap leadership."

---

Do you want me to write Test 1? It would add a `--lag` flag to `short_term_reversal.py`, a small grid runner that calls `backtest()` and `stats()`, and a gross hold-out plus break-even column. I'd also fix the `qtlib.py` docstrings at L10 and L82 so they match what the code does. I can't run it here, so you'd need to paste the output back.