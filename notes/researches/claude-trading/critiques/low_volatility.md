# /critique code/strategies/low_volatility.py (claude-opus-5-5, end_turn)

## stdout given

```
==============================================================================
 low volatility   |   avg annual turnover: 1.4x   |   hold-out starts 2020-09-02
==============================================================================
                                years  CAGR %  Vol %  Sharpe  t-stat  MaxDD %  Hit rate %
low volatility (net, full)       20.8   10.50  14.33    0.77    3.51   -36.53        54.1
low volatility (net, last 30%)    6.2    8.96  12.56    0.75    1.87   -15.37        52.6
low volatility (gross, full)     20.8   10.65  14.33    0.78    3.55   -36.41        54.1
benchmark (full)                 20.8   13.69  17.85    0.81    3.69   -44.85        55.1
benchmark (last 30%)              6.2   14.96  13.84    1.08    2.69   -20.41        53.5
------------------------------------------------------------------------------
 Sharpe needs roughly (2 / Sharpe)^2 years to be trusted. t-stat > 2 is the bare minimum.
 Ask Claude to stress-test this: https://github.com/RitOnchain/awesome-claude-trading/blob/main/backtesting/README.md
 More free quant tools: https://hft.md  ·  https://quants.md  ·  follow https://x.com/RitOnchain
```

## Critique

# Review: `code/strategies/low_volatility.py`

**I could not execute code in this session.** The only numbers below come from the Yahoo run you pasted. I have **not** run `--synthetic`, so I report no synthetic results. Every other figure is arithmetic on your output or reasoning from the code, and is labelled that way.

---

## Verdict: **REJECT** (as evidence of an edge)

There are two independent reasons. Either one is enough.

1. **The strategy loses to its own benchmark on the metric the anomaly is about.**
   - Sharpe: 0.77 vs 0.81 over the full sample, and 0.75 vs 1.08 in the hold-out.
   - CAGR: 3.2 pp/yr behind over the full sample and 6.0 pp/yr behind in the hold-out.
   - Hold-out t-stat is 1.87, below the repo's own bar of 2.
2. **The test cannot answer the question.** The universe is 30 names picked in hindsight (line 12). That invalidates the comparison in both directions.

The engine also has a timing bug (`qtlib.py` 87–89) that contradicts its own documentation. That bug matters more for the rest of the repo than for this strategy.

---

## What the numbers actually say

| | Full | Hold-out (2020-09 →) |
|---|---|---|
| CAGR gap vs benchmark | 10.50 − 13.69 = **−3.19 pp** | 8.96 − 14.96 = **−6.00 pp** |
| Sharpe gap | 0.77 vs 0.81 | 0.75 vs 1.08 |
| Vol ratio (strat/bench) | 14.33/17.85 = **0.80** | 12.56/13.84 = 0.91 |
| MaxDD ratio | 36.53/44.85 = **0.81** | 15.37/20.41 = 0.75 |
| Gross − net CAGR | 0.15 pp ≈ 1.4× turnover × 10 bps | — |

**This is a beta-reduction product, not alpha.** Over the full sample, the vol ratio (0.80) and drawdown ratio (0.81) are nearly identical. The strategy cuts risk and return proportionally and adds no extra crash protection.

**Is there any alpha at all?** This is analytic, not measured. With rf = 0 (which matches qtlib's Sharpe), alpha > 0 only if Sharpe_strat > ρ × Sharpe_bench, where ρ is the correlation between strategy and benchmark returns.

- **Full sample:** alpha is positive only if ρ < 0.77/0.81 = 0.95. A 9-name large-cap low-vol basket against an equal-weight basket of the same 30 names is typically below that, so there may be a small positive alpha.
- **Hold-out:** alpha is positive only if ρ < 0.75/1.08 = 0.69. That is implausibly low for these baskets, so **hold-out alpha is very likely negative.** Test #1 settles this.

**The t-stat of 3.51 is meaningless here.** It tests mean return against zero (`qtlib.py` 108), not against the benchmark. The benchmark itself scores 3.69. You are looking at the equity premium.

**Costs are not the problem.** Net and gross differ by 15 bps/yr, and doubling costs would not change the verdict. But see issue #4: the turnover itself is understated.

---

## The 12 pitfalls

| # | Pitfall | Status | Where |
|---|---|---|---|
| 1 | Look-ahead | **FAIL (engine)**: trades at the same close the signal uses | `qtlib.py` 87–89; docs at 10, 81–82 |
| 2 | Survivorship | **FAIL**: 30 names chosen in 2026, all survivors | line 12 |
| 3 | Costs | Weak pass: 10 bps is fine for mega-caps, but intra-month rebalancing is free | `qtlib.py` 86–90 |
| 4 | Fills/capacity | Pass: mega-caps, monthly | — |
| 5 | Data snooping | Flag: `top=0.3` vs library default 0.2 | line 20 |
| 6 | Overfitting | Unknown: no parameter plateau shown | line 16, 20 |
| 7 | Out-of-sample | **Weak**: hold-out is printed on every run, so it is not untouched | `qtlib.py` 123–127 |
| 8 | Regime | Flag: low-vol here means staples/telecom/pharma, i.e. bond proxies. Hold-out spans the 2022 rate shock | line 12 |
| 9 | Bad data | **Verify**: spin-offs in exactly the low-vol names | line 18 → `qtlib.py` 65 |
| 10 | Risk | Reported, but drawdown reduction is just proportional to vol | — |
| 11 | Hidden beta | **FAIL**: no beta/alpha anywhere; Sharpe ignores rf | line 22; `qtlib.py` 106 |
| 12 | Decay | Flag: published 2006/2011; min-vol ETFs (USMV, 2011) crowd it | — |

---

## Top issues, ranked by severity

### 1. Hindsight universe makes the test uninformative (critical), line 12

`AAPL, MSFT, AMZN, UNH` are in the list *because* they became giants. In 2006–2009, AAPL and AMZN were high-vol names. The strategy excludes them, and the benchmark (line 22) owns them. Meanwhile the high-vol names that died or shrank out of relevance are absent. The anomaly's claim is that high-vol stocks underperform, and a universe selected for high-vol winners mechanically refutes it.

On top of that, a 9-stock basket out of 30 is a concentration bet, not a factor.

- **Fix:** freeze a universe from information available in 2005 (for example, the 2005 S&P 100 list). Accept and document that dead tickers missing from Yahoo still bias the result, or use CRSP. As a sanity anchor, compare against a published low-vol/BAB factor return series.

### 2. No beta adjustment, no risk-free rate (critical), line 22 and `qtlib.py` 106, 108

The whole hypothesis is risk-adjusted outperformance, yet nothing in the report measures it.

- Sharpe is computed as mean/std with no rf. That **flatters the lower-vol strategy**, because subtracting rf costs it more Sharpe per unit of vol. With T-bills at 4–5% in the hold-out, this is not negligible.
- Levering the strategy to benchmark vol gives the same Sharpe, which is already lower, and then you pay financing on top.
- **Fix:** regress excess returns on benchmark excess returns (and SPY). Report alpha, beta, and a Newey-West t-stat for full, hold-out, and sub-periods. This is test #1.

### 3. Engine trades at the signal close, contrary to its docs (high for the repo, low for this file), `qtlib.py` 87–89

Trace the alignment:
- `held[t+1] = weights[t]` (line 87).
- `asset_rets[t+1] = P[t+1]/P[t] − 1` (line 88).
- So the weight decided from close *t* earns close *t* → close *t+1*. **You are filled at the same close you computed the signal from.**

The header ("traded at the close of day t+1", line 10) and the docstring ("first return it earns is t+lag → t+lag+1", line 82) are both false. `pitfalls.md` #1 names this exact error.

For a 252-day vol signal rebalanced monthly, the impact is probably tiny. For the reversal strategies in this repo, it could manufacture the edge.

- **Fix:** change line 87 to `held = weights.shift(lag + 1)`, or set default `lag=2`. Then fix the docs and rerun every strategy in the repo.

### 4. Costs are charged on monthly target changes, but the simulation rebalances daily (medium), `qtlib.py` 86–90

Weights are forward-filled (line 86) and multiplied against daily returns (line 89). That is a **daily rebalance back to equal weight**. Line 90 only charges the month-end target changes, so the daily rebalancing is free.

The benchmark (line 22) is also daily-rebalanced and also pays no costs. As a result, the reported 1.4× turnover understates real trading, and within-month P&L includes an untradeable daily-rebalancing (mild reversal) effect.

- **Fix:** drift weights between rebalances, `w ← w·(1+r)/(1+r_p)`, and charge `|target − drifted|` on rebalance days.

### 5. Hold-out is not untouched (medium), `qtlib.py` 123–127; line 20

Every run prints hold-out stats, so anyone iterating has already looked at it. Also, `top=0.3` differs from the library default of 0.2.

- **Fix:** tell me how many variants were tried. Add a `--no-holdout` flag for development, then evaluate the hold-out once.

### 6. Spin-off adjustments in the low-vol names (medium, unverified), `qtlib.py` 65

The names that land in the low-vol bucket had spin-offs during the sample: PFE→Viatris (2020), MRK→Organon (2021), T→WarnerMedia (2022), GE→GEHC/GEV (2023–24), MMM→Solventum (2024). Yahoo's handling of spin-offs in adjusted close is inconsistent, and an unadjusted spin-off shows up as a fake loss.

I am **not** claiming the data is wrong, only that it is unchecked. Note the direction: if wrong, this would *understate* low-vol returns.

- **Fix:** flag daily moves beyond ±15% on the spin-off dates and compare against a second source.

### 7. Regime and rate exposure (low–medium)

A hold-out starting 2020-09 is a mega-cap-tech, rising-rate regime, which is the worst case for bond-proxy equities. That explains the underperformance but does not excuse it. You need to know the strategy's rate beta before sizing it.

- **Fix:** run sub-period stats and add a regression term on a duration proxy such as TLT returns.

---

## On `--synthetic`: please run it; I couldn't

```
python code/strategies/low_volatility.py --synthetic
```

**What to expect (from reading the generator, not from running it):** `synthetic_prices` (`qtlib.py` 41–44) gives every asset the same vol process, with drift drawn independently of vol. The low-vol ranking is therefore picking estimation noise, which makes it a clean null.

- **Expected result:** Sharpe roughly equal to the benchmark's minus costs, with turnover probably higher than in the real run.
- **Red flag:** if it beats the benchmark materially, that points to a bug.
- **Limitation:** this run tests the plumbing only. It cannot catch issue #3, because the generator's persistence (0.03) is too weak. Test #2 does that.

---

## The 3 tests to run next

**1. Alpha/beta regression (decides whether any edge exists).**
- Regress daily excess returns (rf from `^IRX`) of the net strategy on benchmark excess returns and on SPY.
- Report α (annualised), β, and Newey-West t(α).
- Cover four windows: full, hold-out, and the sub-periods 2006–09, 2010–14, 2015–19, 2020–26.
- Add a beta-matched comparison: benchmark scaled to the strategy's β.
- **Pass:** t(α) > 2 full sample, positive α in the hold-out, and same sign in at least 3 of the 4 sub-periods. I expect this to fail in the hold-out.

**2. Execution and cost honesty.**
- Rerun with genuine next-close execution (`lag=2`), plus drifted weights with drift turnover charged.
- **Pass:** Sharpe moves by less than about 0.02. A larger move means the signal or cost model is leaking. Run the same check on the reversal and momentum scripts.

**3. Hindsight-free universe plus parameter plateau.**
- Use a universe frozen at 2005 (documenting the missing dead names).
- Run a grid over `window ∈ {126, 252, 504}` × `top ∈ {0.2, 0.3, 0.5}`, and count all 9 variants.
- **Pass:** a plateau of positive α, not a single spike at (252, 0.3).

**Say the word and I'll implement test #1.** It will be an `alpha_beta(result, benchmark, rf)` helper in `qtlib.py` plus a call in this script, with no changes to existing behavior. Then you run it and paste the output, since I can't execute it here.