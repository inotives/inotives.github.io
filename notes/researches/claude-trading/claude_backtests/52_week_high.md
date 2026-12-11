# Prompt

Using the strategy page below as the spec, write a complete, runnable Python backtest of "52-week-high momentum" with pandas and yfinance. Rules: signals use only past data, trades execute next bar, include 10 bps costs, report CAGR, Sharpe, max drawdown and turnover for the full sample and an untouched last-30% hold-out. Explain each block of code.

# Response (claude-opus-5-5)

# 52-Week-High Momentum Backtest (pandas + yfinance)

The script below implements the strategy page's rules:

- **Signal:** score = price / highest price over the past 252 days, computed from split- and dividend-adjusted prices.
- **Portfolio:** long the top 30% of stocks by score, short the bottom 30%, rebalanced monthly.
- **Timing:** each signal is formed at a month-end close and executed on the next bar.
- **Costs:** 10 bps are charged on every dollar traded.
- **Reporting:** CAGR, Sharpe, max drawdown and turnover for the full sample, the first 70% (in-sample) and an untouched last-30% hold-out.

```python
"""
52-week-high momentum backtest  (after George & Hwang, 2004, J. Finance)
=========================================================================
Rules (from the strategy spec):
  1. Score = today's adjusted price / highest adjusted price over the past 252 days.
  2. Long the top 30%, short the bottom 30%, rebalance monthly.

Backtest hygiene:
  * Signals use only data up to and including the signal-date close.
  * Trades execute on the NEXT bar (the close of the following trading day),
    so a month-end signal starts earning returns two closes later.
  * 10 bps cost per unit of notional traded (|delta weight|), both legs.
  * Weights drift with prices between rebalances, so turnover is realistic.
  * Results: full sample, in-sample (first 70%), untouched hold-out (last 30%).

Requirements:  pip install pandas numpy yfinance
"""

import numpy as np
import pandas as pd
import yfinance as yf

# =============================================================================
# 1. CONFIGURATION
# -----------------------------------------------------------------------------
# Every tunable number lives here. Decide them BEFORE looking at the hold-out.
# NOTE: this universe is today's large caps, i.e. survivors. That biases
# results (dead/delisted losers are missing). For research-grade results use
# point-in-time index membership (e.g. CRSP).
# =============================================================================
TICKERS = [
    # Tech
    "AAPL", "MSFT", "AMZN", "NVDA", "INTC", "CSCO", "ORCL", "IBM", "TXN",
    "QCOM", "ADBE", "AMD", "MU", "AMAT",
    # Financials
    "JPM", "BAC", "WFC", "C", "GS", "MS", "AXP", "USB", "BK",
    # Health care
    "JNJ", "PFE", "MRK", "ABT", "BMY", "LLY", "AMGN", "GILD", "UNH", "CVS", "MDT",
    # Consumer
    "PG", "KO", "PEP", "WMT", "COST", "HD", "LOW", "TGT", "MCD", "SBUX",
    "NKE", "CL", "KMB", "MO", "DIS",
    # Energy
    "XOM", "CVX", "COP", "OXY", "SLB",
    # Industrials
    "BA", "CAT", "DE", "MMM", "GE", "HON", "LMT", "UPS", "UNP", "EMR", "F",
    # Telecom / utilities
    "T", "VZ", "DUK", "SO", "NEE", "D", "AEP",
]

START = "2000-01-01"
END = None                 # None = up to today
LOOKBACK = 252             # trading days in the "52-week" window
QUANTILE = 0.30            # top/bottom 30%
LEG_GROSS = 1.0            # $1 long and $1 short per $1 of capital (gross 2x)
COST_BPS = 10.0            # cost per unit of notional traded
MIN_NAMES = 10             # skip a rebalance if fewer names have a valid score
HOLDOUT_FRAC = 0.30        # last 30% of the evaluation period = hold-out
TRADING_DAYS = 252


# =============================================================================
# 2. DATA LOADING
# -----------------------------------------------------------------------------
# auto_adjust=True gives split- AND dividend-adjusted prices. The spec warns
# that unadjusted prices make the 52-week high meaningless after a split.
# Small gaps (<= 5 days) are forward-filled; this only uses past data.
# =============================================================================
def load_prices(tickers, start, end):
    raw = yf.download(tickers, start=start, end=end, auto_adjust=True,
                      progress=False, threads=True)
    if raw is None or raw.empty:
        raise RuntimeError("yfinance returned no data - check tickers/network.")
    close = raw["Close"]
    if isinstance(close, pd.Series):                 # single-ticker edge case
        close = close.to_frame(tickers[0])
    close = close.sort_index()
    close = close.dropna(axis=1, how="all")          # drop tickers with no data
    close = close.where(close > 0)                   # guard against bad ticks
    close = close.ffill(limit=5)                     # bridge short gaps only
    missing = sorted(set(tickers) - set(close.columns))
    if missing:
        print(f"[warn] no data for: {missing}")
    return close


# =============================================================================
# 3. SIGNAL: distance from the 52-week high
# -----------------------------------------------------------------------------
# rolling(...).max() is backward-looking: the high at date t uses closes
# t-251 ... t only. min_periods=LOOKBACK means a stock needs a full year of
# history before it can be ranked. Score is in (0, 1]; 1.0 = at its high.
# =============================================================================
def compute_score(prices, lookback=LOOKBACK):
    high_52w = prices.rolling(lookback, min_periods=lookback).max()
    return prices / high_52w


# =============================================================================
# 4. REBALANCE CALENDAR
# -----------------------------------------------------------------------------
# Signal dates are the last trading day of each month (actual trading days,
# not calendar month-ends). Execution is the next trading day; a signal with
# no next bar (end of data) is simply dropped.
# =============================================================================
def month_end_dates(index):
    s = pd.Series(index, index=index)
    return pd.DatetimeIndex(s.groupby(index.to_period("M")).max().values)


# =============================================================================
# 5. TARGET PORTFOLIOS
# -----------------------------------------------------------------------------
# For each signal date, rank stocks with a valid score and build the target
# weights. The weights are keyed by the EXECUTION bar (signal bar + 1).
#   long_short   : +LEG_GROSS/k on top 30%, -LEG_GROSS/k on bottom 30% (spec)
#   long_only    : 1/k on top 30% (diagnostic: is the long leg doing the work?)
#   equal_weight : 1/n on every rankable stock (benchmark, same universe)
# =============================================================================
def build_targets(score, signal_dates, kind):
    idx = score.index
    cols = score.columns
    targets = {}
    for sd in signal_dates:
        pos = idx.get_loc(sd)
        exec_pos = pos + 1                       # NEXT bar execution
        if exec_pos >= len(idx):
            continue
        assert exec_pos > pos                    # explicit no-same-bar trading

        s = score.loc[sd].dropna()               # only info known at sd close
        if len(s) < MIN_NAMES:
            continue
        k = int(np.floor(len(s) * QUANTILE))
        if k < 1:
            continue
        ranked = s.sort_values(kind="mergesort")
        losers, winners = ranked.index[:k], ranked.index[-k:]

        w = pd.Series(0.0, index=cols)
        if kind == "long_short":
            w[winners] = LEG_GROSS / k
            w[losers] = -LEG_GROSS / k
        elif kind == "long_only":
            w[winners] = 1.0 / k
        elif kind == "equal_weight":
            w[s.index] = 1.0 / len(s)
        else:
            raise ValueError(kind)
        targets[exec_pos] = w.to_numpy()
    return targets


# =============================================================================
# 6. LOOK-AHEAD SANITY CHECK
# -----------------------------------------------------------------------------
# Recompute the score using ONLY prices up to a signal date and confirm it
# matches the full-history score on that date. If the signal leaked future
# data, these would differ.
# =============================================================================
def check_no_lookahead(prices, score, signal_dates, n_checks=5, seed=0):
    rng = np.random.default_rng(seed)
    valid = [d for d in signal_dates if score.loc[d].notna().sum() >= MIN_NAMES]
    for d in rng.choice(valid, size=min(n_checks, len(valid)), replace=False):
        d = pd.Timestamp(d)
        truncated = compute_score(prices.loc[:d]).iloc[-1]
        full = score.loc[d]
        both = truncated.notna() & full.notna()
        assert np.allclose(truncated[both], full[both]), f"look-ahead at {d}"
    print(f"[ok] look-ahead check passed on {min(n_checks, len(valid))} dates")


# =============================================================================
# 7. BACKTEST ENGINE (daily, weights drift between rebalances)
# -----------------------------------------------------------------------------
# For each day t:
#   a) earn today's return on the weights held from yesterday's close
#   b) let weights drift: w_i <- w_i (1 + r_i) / (1 + r_p)
#   c) if t is an execution bar, trade from drifted weights to target at
#      today's close and pay COST * sum|delta w|
# Net return = (1 + r_p) * (1 - cost) - 1.
# Weights are fractions of NAV. Short proceeds sit in cash earning 0%
# (no borrow fee and no interest rebate modelled).
# =============================================================================
def run_backtest(rets, targets, cost_rate):
    R = rets.fillna(0.0).to_numpy()
    T, N = R.shape
    w = np.zeros(N)
    gross = np.zeros(T)
    net = np.zeros(T)
    turn = np.zeros(T)

    for t in range(T):
        rp = float(w @ R[t])                          # (a)
        gross[t] = rp
        denom = 1.0 + rp                              # (b)
        w = w * (1.0 + R[t]) / denom if denom > 0 else np.zeros(N)

        tr = 0.0                                      # (c)
        tgt = targets.get(t)
        if tgt is not None:
            tr = float(np.abs(tgt - w).sum())
            w = tgt.copy()
        turn[t] = tr
        net[t] = (1.0 + rp) * (1.0 - tr * cost_rate) - 1.0

    return pd.DataFrame({"gross": gross, "net": net, "turnover": turn},
                        index=rets.index)


# =============================================================================
# 8. PERFORMANCE METRICS
# -----------------------------------------------------------------------------
# CAGR        : geometric annual growth of the net equity curve
# Sharpe      : annualised mean / stdev of daily net returns (rf = 0)
# Max DD      : worst peak-to-trough of the equity curve (peak starts at 1.0)
# Turnover    : sum |delta w| per year as a multiple of NAV
#               (fully replacing a $1 long + $1 short book costs 4.0x)
# Each period is evaluated on its own equity curve starting at 1.0.
# =============================================================================
def performance(bt):
    net = bt["net"]
    years = len(net) / TRADING_DAYS
    equity = (1.0 + net).cumprod()
    final = equity.iloc[-1]
    cagr = final ** (1.0 / years) - 1.0 if final > 0 else -1.0
    sd = net.std(ddof=1)
    sharpe = net.mean() / sd * np.sqrt(TRADING_DAYS) if sd > 0 else np.nan
    peak = equity.cummax().clip(lower=1.0)
    max_dd = (equity / peak - 1.0).min()
    rebals = int((bt["turnover"] > 0).sum())
    return {
        "CAGR": cagr,
        "Ann.Vol": sd * np.sqrt(TRADING_DAYS),
        "Sharpe": sharpe,
        "MaxDD": max_dd,
        "Turnover/yr": bt["turnover"].sum() / years,
        "Turnover/rebal": bt["turnover"].sum() / rebals if rebals else 0.0,
        "Rebalances": rebals,
        "Years": years,
    }


def format_table(rows):
    df = pd.DataFrame(rows).T
    out = df.copy().astype(object)
    for c in ["CAGR", "Ann.Vol", "MaxDD"]:
        out[c] = df[c].map(lambda x: f"{x:8.2%}")
    out["Sharpe"] = df["Sharpe"].map(lambda x: f"{x:6.2f}")
    out["Turnover/yr"] = df["Turnover/yr"].map(lambda x: f"{x:6.2f}x")
    out["Turnover/rebal"] = df["Turnover/rebal"].map(lambda x: f"{x:6.2f}x")
    out["Rebalances"] = df["Rebalances"].map(lambda x: f"{int(x):d}")
    out["Years"] = df["Years"].map(lambda x: f"{x:5.1f}")
    return out.to_string()


# =============================================================================
# 9. MAIN: run everything, split full / in-sample / hold-out, report
# -----------------------------------------------------------------------------
# The evaluation window starts at the first execution bar (after the 1-year
# warm-up). The last 30% of that window is the hold-out. Nothing in the
# strategy is fitted, so the split is honest as long as you do NOT go back
# and change the parameters in section 1 after reading the hold-out numbers.
# =============================================================================
def main():
    prices = load_prices(TICKERS, START, END)
    print(f"Loaded {prices.shape[1]} tickers, {prices.index[0].date()} "
          f"to {prices.index[-1].date()}")

    rets = prices.pct_change(fill_method=None)
    score = compute_score(prices)
    signal_dates = month_end_dates(prices.index)
    check_no_lookahead(prices, score, signal_dates)

    cost_rate = COST_BPS / 1e4
    strategies = {
        "52wk L/S (spec)": "long_short",
        "52wk long-only top30": "long_only",
        "EW universe (bench)": "equal_weight",
    }
    results, first_exec = {}, None
    for name, kind in strategies.items():
        targets = build_targets(score, signal_dates, kind)
        if not targets:
            raise RuntimeError(f"No valid rebalances for {name}.")
        if kind == "long_short":
            first_exec = min(targets)
        results[name] = run_backtest(rets, targets, cost_rate)

    # Common evaluation window for all strategies
    eval_index = prices.index[first_exec:]
    cut = eval_index[int(len(eval_index) * (1 - HOLDOUT_FRAC))]
    periods = {
        "FULL SAMPLE": (eval_index[0], eval_index[-1]),
        "IN-SAMPLE (first 70%)": (eval_index[0], eval_index[eval_index < cut][-1]),
        "HOLD-OUT (last 30%, untouched)": (cut, eval_index[-1]),
    }

    print(f"\nCosts: {COST_BPS:.0f} bps per unit traded | execution: next bar close")
    for label, (a, b) in periods.items():
        rows = {name: performance(bt.loc[a:b]) for name, bt in results.items()}
        print(f"\n=== {label}: {a.date()} to {b.date()} ===")
        print(format_table(rows))

    # Cost drag for the spec strategy, full sample
    ls = results["52wk L/S (spec)"].loc[eval_index[0]:]
    drag = (ls["gross"].mean() - ls["net"].mean()) * TRADING_DAYS
    print(f"\nApprox. annual cost drag (L/S, full sample): {drag:.2%}")


if __name__ == "__main__":
    main()
```

## How each block works

**1. Configuration.** All parameters are fixed up front: 252-day window, 30% quantiles, 10 bps costs and a 30% hold-out.
- They must not be changed after you look at the hold-out. Otherwise it stops being "untouched".
- The ticker list is a convenience universe of current large caps. That is survivorship-biased, which is a known limitation (see caveats below).

**2. Data loading.** The script downloads adjusted closes from yfinance.
- Prices are split- and dividend-adjusted (`auto_adjust=True`), as the spec requires.
- Only gaps of up to 5 days are forward-filled. Forward-filling only ever uses past values, so it cannot leak the future.

**3. Signal.** `price / rolling 252-day max` is the George & Hwang ratio.
- A rolling max in pandas only looks backward.
- `min_periods=252` excludes stocks with less than a year of history, so newly listed names aren't ranked on a partial "high".

**4. Rebalance calendar.** The signal date is the last actual trading day of each month. If the data ends mid-month, that final signal has no next bar and is discarded.

**5. Target portfolios.** Valid scores are ranked on the signal date only, and the weights are stored under the execution bar (signal + 1).
- **Spec strategy:** equal-weight +$1 long the winners and −$1 short the losers.
- **Two comparison books:**
  - long-only top 30%, which tells you whether the long leg does the work;
  - an equal-weight benchmark on the same universe, which tells you what the stock list alone would have earned.

**6. Look-ahead check.** For random signal dates, the score is recomputed using only prices up to that date and compared with the full-history score. Any mismatch means future data leaked, and the script stops.

**7. Engine.** This is a daily loop that:
- earns today's return on yesterday's holdings;
- drifts the weights with prices;
- trades to target at the execution-bar close, charging 10 bps × |Δw|.

Because weights drift between rebalances, the turnover figure reflects real trading rather than an idealised fixed-weight book. A signal at month-end close *t* is traded at close *t+1* and earns from *t+2* onward, which is conservative.

**8. Metrics.** Every period gets its own equity curve starting at 1.0.
- **CAGR** is geometric.
- **Sharpe** is annualised with a risk-free rate of 0.
- **Max drawdown** is measured against a running peak that starts at 1.0.
- **Turnover** is reported two ways:
  - per year, as a multiple of NAV;
  - per rebalance, where fully replacing both legs = 4.0×.

**9. Main.** The script loads data, builds signals, runs the look-ahead check, runs all three books and prints three tables (full / in-sample / hold-out) over a common window. It also prints the estimated annual cost drag.

## Caveats to keep in mind when reading the output

- **Survivorship bias.** Today's survivors make losers look less bad and inflate the long leg. Use point-in-time index membership for real research.
- **Missing financing and fees.** The model has no short-borrow fees and no interest on cash. Shorting costs and margin would reduce the long-short returns.
- **Small universe.** About 70 stocks gives roughly 20 names per leg. That is far noisier than the paper's broad universe.
- **Crash risk.** The strategy shares momentum's crash risk, as the spec warns. Check how the long-short book behaved around 2009 and 2020 in the daily `results` output before trusting a good Sharpe ratio.