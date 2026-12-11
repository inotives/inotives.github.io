# Prompt

Using the strategy page below as the spec, write a complete, runnable Python backtest of "Industry / sector momentum" with pandas and yfinance. Rules: signals use only past data, trades execute next bar, include 10 bps costs, report CAGR, Sharpe, max drawdown and turnover for the full sample and an untouched last-30% hold-out. Explain each block of code.

# Response (claude-opus-5-5)

# Sector momentum backtest with next-bar execution, 10 bps costs and a 30% hold-out

```python
#!/usr/bin/env python3
"""
Industry / sector momentum backtest (ETF version of Moskowitz & Grinblatt, 1999).

Strategy rules (from the strategy page):
  1. Universe: SPDR Select Sector ETFs. Nine exist from Dec-1998; XLRE was
     added in 2015 and XLC in 2018.
  2. At every month-end, rank the sectors by trailing 12-month total return.
     Hold the top 3 equally weighted. Rebalance monthly.
  3. Optional variant: any top-3 slot whose momentum is negative is moved to
     short-term Treasuries (SHY) instead.

Rules the backtest enforces:
  * Signals use month-end closes only, meaning data up to and including the
    signal day.
  * Trades fill at the close of the NEXT trading day. The new book starts
    earning on the day after the fill.
  * 10 bps cost on every unit of traded notional (buys + sells), including
    trades caused by weight drift between rebalances.
  * Metrics are reported for the full sample, the first 70% and the last 30%
    (the hold-out). All parameters are fixed below and must NOT be tuned by
    looking at the hold-out.

Usage:
    pip install pandas numpy yfinance
    python sector_momentum_backtest.py
"""

import sys
import warnings

import numpy as np
import pandas as pd

try:
    import yfinance as yf
except ImportError:
    sys.exit("This script needs yfinance:  pip install yfinance")

warnings.filterwarnings("ignore", category=FutureWarning)

# =============================================================================
# BLOCK 1 - CONFIGURATION (decided before looking at any results)
# =============================================================================
SECTORS = ["XLB", "XLE", "XLF", "XLI", "XLK", "XLP",
           "XLU", "XLV", "XLY", "XLRE", "XLC"]
CASH_ETF = "SHY"          # "cash/bonds" sleeve for the optional filter
BENCHMARK = "SPY"         # market benchmark
START = "1998-12-01"      # first full month of the sector ETFs
END = None                # None = up to today

LOOKBACK_M = 12           # momentum lookback in months (spec allows 6 or 12)
SKIP_M = 0                # months skipped before "now" (0 = plain 12-month return)
TOP_N = 3                 # number of sectors held
COST_BPS = 10.0           # cost per unit of traded notional, in basis points
EXEC_LAG = 1              # trading bars between signal close and fill close
HOLDOUT_FRAC = 0.30       # last 30% of the sample is the hold-out
TDAYS = 252               # trading days per year


# =============================================================================
# BLOCK 2 - DATA DOWNLOAD AND CLEANING
# =============================================================================
def download_prices(tickers, start, end=None):
    """Download dividend/split-adjusted daily closes, one column per ticker."""
    raw = yf.download(tickers, start=start, end=end, auto_adjust=True,
                      progress=False, group_by="column", threads=True)
    if raw is None or raw.empty:
        sys.exit("yfinance returned no data (network problem or rate limit?).")

    if isinstance(raw.columns, pd.MultiIndex):
        px = raw["Close"].copy()
    else:                                   # single-ticker edge case
        px = raw[["Close"]].copy()
        px.columns = tickers[:1]

    px.index = pd.to_datetime(px.index)
    if px.index.tz is not None:
        px.index = px.index.tz_localize(None)
    px = px.sort_index()
    px = px[~px.index.duplicated(keep="last")]

    missing = [t for t in tickers if t not in px.columns or px[t].isna().all()]
    if missing:
        print(f"WARNING: no data for {missing}; they are dropped.")
    px = px[[t for t in tickers if t not in missing]]
    px = px.dropna(how="all")

    # Forward-fill isolated missing prints. Leading NaNs (before an ETF existed)
    # stay NaN, so a fund can never be ranked before it actually traded.
    px = px.ffill()
    return px


# =============================================================================
# BLOCK 3 - SIGNAL: MONTH-END MOMENTUM SCORES (past data only)
# =============================================================================
def month_end_signal_dates(index):
    """Last trading day of each month in the data.

    The final month is dropped because it may be incomplete. Its 'last day'
    might be mid-month, which is not a real month-end signal.
    """
    s = pd.Series(index, index=index)
    month_ends = s.groupby(index.to_period("M")).max()
    return pd.DatetimeIndex(month_ends.iloc[:-1].values)


def momentum_scores(px, sectors, signal_dates, lookback_m, skip_m):
    """Trailing total return from month-end t-lookback to month-end t-skip.

    The score at row t uses only closes at or before t. A sector gets NaN
    (not eligible) until it has `lookback_m` months of history.
    """
    me_px = px.loc[signal_dates, sectors]
    return me_px.shift(skip_m) / me_px.shift(lookback_m) - 1.0


# =============================================================================
# BLOCK 4 - PORTFOLIO RULES: SIGNAL DATE -> TARGET WEIGHTS
# =============================================================================
def momentum_targets(scores, assets, top_n, abs_filter, cash):
    """Top-N equal weight. If abs_filter is on, negative-momentum slots go to cash."""
    targets = {}
    for dt, row in scores.iterrows():
        row = row.dropna()
        if len(row) < top_n:                # not enough eligible sectors yet
            continue
        w = pd.Series(0.0, index=assets)
        for tkr, m in row.nlargest(top_n).items():
            if abs_filter and m < 0:
                w[cash] += 1.0 / top_n
            else:
                w[tkr] += 1.0 / top_n
        targets[dt] = w
    return targets


def equal_weight_targets(scores, assets, min_n):
    """Benchmark: equal weight in every eligible sector, rebalanced monthly."""
    targets = {}
    for dt, row in scores.iterrows():
        elig = row.dropna().index
        if len(elig) < min_n:
            continue
        w = pd.Series(0.0, index=assets)
        w[elig] = 1.0 / len(elig)
        targets[dt] = w
    return targets


def buy_and_hold_targets(first_date, assets, ticker):
    """Benchmark: buy once, then never trade again."""
    w = pd.Series(0.0, index=assets)
    w[ticker] = 1.0
    return {first_date: w}


# =============================================================================
# BLOCK 5 - EVENT-DRIVEN SIMULATOR (next-bar execution, drift, costs)
# =============================================================================
def simulate(targets, rets, exec_lag, cost_bps):
    """Daily simulation of a portfolio driven by {signal_date: target_weights}.

    Timeline for a signal computed at the close of day t:
      * Fill at the close of day t+exec_lag. Costs are charged that day.
      * Day t+exec_lag's own return is still earned by the OLD book.
      * The new book earns from day t+exec_lag+1 onward.
    Between rebalances the weights drift with prices. The drift is included
    in the next trade, so turnover and costs are not understated.
    """
    idx, assets = rets.index, rets.columns
    exec_map = {}
    for sig_dt, w in targets.items():
        i = idx.get_loc(sig_dt) + exec_lag
        if i >= len(idx):                   # signal too recent to be filled yet
            continue
        exec_dt = idx[i]
        assert exec_dt > sig_dt, "look-ahead: fill must come after the signal"
        exec_map[exec_dt] = w.reindex(assets).fillna(0.0).to_numpy()

    R = rets.to_numpy()
    c = cost_bps / 1e4
    pos = np.zeros(len(assets))             # weights as fraction of NAV; the rest is idle cash
    net = np.zeros(len(idx))
    turn = np.zeros(len(idx))

    for i, dt in enumerate(idx):
        r = R[i]
        gross = float(pos @ r)              # earned by yesterday's book
        nav = 1.0 + gross
        pos = pos * (1.0 + r) / nav         # weights after drift
        tgt = exec_map.get(dt)
        if tgt is not None:                 # trade at today's close
            traded = float(np.abs(tgt - pos).sum())   # buys + sells, as fraction of NAV
            turn[i] = traded
            nav *= (1.0 - c * traded)
            pos = tgt.copy()
        net[i] = nav - 1.0

    return pd.DataFrame({"ret": net, "turnover": turn}, index=idx)


# =============================================================================
# BLOCK 6 - PERFORMANCE METRICS
# =============================================================================
def perf_stats(ret, turn, cost_bps):
    n = len(ret)
    if n < 2:
        return {k: np.nan for k in
                ["Years", "CAGR", "Vol", "Sharpe", "MaxDD", "Turnover/yr", "Cost/yr"]}
    years = n / TDAYS
    eq = (1.0 + ret).cumprod()              # equity rebased to 1 at segment start
    cagr = eq.iloc[-1] ** (1.0 / years) - 1.0
    vol = ret.std(ddof=1) * np.sqrt(TDAYS)
    sharpe = ret.mean() * TDAYS / vol if vol > 0 else np.nan   # rf = 0
    peak = np.maximum.accumulate(np.r_[1.0, eq.to_numpy()])[1:]
    mdd = (eq.to_numpy() / peak - 1.0).min()
    one_way_turnover = 0.5 * turn.sum() / years   # share of the book replaced per year
    cost_drag = turn.sum() * cost_bps / 1e4 / years
    return {"Years": years, "CAGR": cagr, "Vol": vol, "Sharpe": sharpe,
            "MaxDD": mdd, "Turnover/yr": one_way_turnover, "Cost/yr": cost_drag}


def print_table(title, stats_by_name):
    df = pd.DataFrame(stats_by_name).T
    out = pd.DataFrame(index=df.index)
    out["Years"] = df["Years"].map("{:.1f}".format)
    out["CAGR"] = df["CAGR"].map("{:.2%}".format)
    out["Vol"] = df["Vol"].map("{:.2%}".format)
    out["Sharpe"] = df["Sharpe"].map("{:.2f}".format)
    out["MaxDD"] = df["MaxDD"].map("{:.2%}".format)
    out["Turnover/yr"] = df["Turnover/yr"].map("{:.2f}x".format)
    out["Cost/yr"] = df["Cost/yr"].map("{:.3%}".format)
    print(f"\n{title}")
    print("-" * len(title))
    print(out.to_string())


# =============================================================================
# BLOCK 7 - MAIN: WIRE EVERYTHING TOGETHER, SPLIT, REPORT
# =============================================================================
def main():
    tickers = SECTORS + [CASH_ETF, BENCHMARK]
    px = download_prices(tickers, START, END)

    sectors = [s for s in SECTORS if s in px.columns]
    if BENCHMARK not in px.columns:
        sys.exit(f"Benchmark {BENCHMARK} missing; cannot continue.")
    if len(sectors) <= TOP_N:
        sys.exit("Too few sector ETFs downloaded to run a top-N ranking.")

    # Daily simple returns. NaN before inception -> 0 (never held then anyway).
    rets = px.pct_change(fill_method=None).fillna(0.0)
    cash = CASH_ETF if CASH_ETF in rets.columns else "CASH"
    if cash == "CASH":
        print("WARNING: cash ETF missing; the cash sleeve earns 0%.")
        rets["CASH"] = 0.0
    assets = list(rets.columns)

    # Signals
    sig_dates = month_end_signal_dates(px.index)
    scores = momentum_scores(px, sectors, sig_dates, LOOKBACK_M, SKIP_M)

    # Strategy targets
    tgt_core = momentum_targets(scores, assets, TOP_N, abs_filter=False, cash=cash)
    tgt_filt = momentum_targets(scores, assets, TOP_N, abs_filter=True, cash=cash)
    if not tgt_core:
        sys.exit("No valid signals; history too short for the lookback.")
    first_sig = min(tgt_core)

    # Benchmarks start on the same date and use the same eligibility, so the
    # comparison is apples to apples.
    tgt_ew = equal_weight_targets(scores.loc[first_sig:], assets, TOP_N)
    tgt_spy = buy_and_hold_targets(first_sig, assets, BENCHMARK)

    books = {
        f"SectorMom top{TOP_N}": tgt_core,
        f"SectorMom top{TOP_N} + cash filter": tgt_filt,
        "EW all sectors (monthly)": tgt_ew,
        f"{BENCHMARK} buy & hold": tgt_spy,
    }
    results = {name: simulate(t, rets, EXEC_LAG, COST_BPS) for name, t in books.items()}

    # Common evaluation window: starts on the first fill date
    start_dt = rets.index[rets.index.get_loc(first_sig) + EXEC_LAG]
    results = {k: v.loc[start_dt:] for k, v in results.items()}
    eval_idx = next(iter(results.values())).index

    # Chronological split: first 70% in-sample, last 30% hold-out
    split_i = int(np.floor(len(eval_idx) * (1.0 - HOLDOUT_FRAC)))
    holdout_start = eval_idx[split_i]

    print("=" * 78)
    print("Industry / sector momentum backtest")
    print("=" * 78)
    print(f"Universe          : {', '.join(sectors)}")
    print(f"Cash sleeve       : {cash}   Benchmark: {BENCHMARK}")
    print(f"Rule              : top {TOP_N} by {LOOKBACK_M}-month return "
          f"(skip {SKIP_M}), equal weight, monthly")
    print(f"Execution         : signal at month-end close, fill at close "
          f"+{EXEC_LAG} bar, cost {COST_BPS:.0f} bps per unit traded")
    print(f"Evaluation window : {eval_idx[0].date()} -> {eval_idx[-1].date()}")
    print(f"Hold-out (last {HOLDOUT_FRAC:.0%}) : {holdout_start.date()} -> "
          f"{eval_idx[-1].date()}")
    print("Sharpe uses rf = 0. Turnover = one-way, annualised (1.0x = whole "
          "book replaced once a year).")

    segments = {
        "FULL SAMPLE": (eval_idx[0], eval_idx[-1]),
        f"IN-SAMPLE (first {1 - HOLDOUT_FRAC:.0%})": (eval_idx[0], eval_idx[split_i - 1]),
        f"HOLD-OUT (last {HOLDOUT_FRAC:.0%}, untouched)": (holdout_start, eval_idx[-1]),
    }
    for title, (a, b) in segments.items():
        stats = {name: perf_stats(df.loc[a:b, "ret"], df.loc[a:b, "turnover"], COST_BPS)
                 for name, df in results.items()}
        print_table(f"{title}: {a.date()} -> {b.date()}", stats)

    # Current signal (for information only; it would be filled on the next bar)
    last_sig = scores.dropna(how="all").index[-1]
    ranked = scores.loc[last_sig].dropna().sort_values(ascending=False)
    print(f"\nLatest completed month-end signal ({last_sig.date()}):")
    for i, (tkr, m) in enumerate(ranked.items(), 1):
        flag = "  <- hold" if i <= TOP_N else ""
        print(f"  {i:2d}. {tkr:5s} {m:+.2%}{flag}")


if __name__ == "__main__":
    main()
```

## How each block works

**Block 1: Configuration.**
- **Universe:** the 11 SPDR sector ETFs. That sits inside the spec's 10–15 range, but only 9 existed before 2015.
- **Signal:** 12-month lookback with no skip month, top 3 holdings and 10 bps costs.
- **Execution:** `EXEC_LAG = 1` means "fill on the next bar."
- **Hold-out:** the last 30% of the sample.
- **Why it's fixed up front:** every parameter is set here before any results exist. This is what keeps the hold-out honest. If you change `LOOKBACK_M` to 6 after seeing hold-out numbers, the hold-out is no longer untouched.

**Block 2: Data.**
- **Download:** adjusted closes from yfinance (`auto_adjust=True`), so returns include dividends. The function handles the MultiIndex column format, strips timezones and removes duplicate rows.
- **Missing tickers:** any ticker that fails to download is dropped loudly, with a warning.
- **Forward-fill:** this only fills gaps *after* a fund's first price. Before XLRE (2015) or XLC (2018) existed, their prices stay NaN, so they cannot be ranked before they were tradable.

**Block 3: Signals.**
- **Signal dates:** the last trading day of each month. The final month in the data is dropped because it may still be in progress.
- **Score:** each sector's score is `price[t - skip] / price[t - lookback] - 1`, built from month-end closes at or before `t`. No future data can enter.
- **Eligibility:** sectors without 12 months of history get NaN and are excluded from the ranking.

**Block 4: Portfolio rules.**
- **Core strategy (spec rules 1–2):** take the 3 highest scores and give each 1/3.
- **Filter variant (spec rule 3):**
  - Any of the top 3 with negative momentum has its 1/3 slot moved to SHY.
  - This is applied per slot, so you can be 1/3 or 2/3 in bonds.
  - Before SHY existed (mid-2002), that slot earns 0%.
- **Two benchmarks:**
  - Equal weight across all eligible sectors. This is the most important comparison because it isolates whether the *ranking* adds value beyond simply owning sectors.
  - SPY buy-and-hold.

**Block 5: Simulator.** This block enforces the timing rules.
- **Fill timing:** a signal computed at the close of month-end day `t` is filled at the close of day `t+1`. On the fill day the old book still earns that day's return. The new book earns from `t+2` onward.
- **No same-close fills:** this is stricter than the common `weights.shift(1)` shortcut, which implicitly fills at the same close used to compute the signal.
- **Look-ahead check:** an `assert` stops the script if any fill is not strictly after its signal.
- **Drift:** each day, weights drift with prices.
- **Costs:** on fill days, the traded amount is `sum(|target - drifted weights|)`, which counts both buys and sells. NAV is reduced by 10 bps times that amount. The first trade (building from cash) is charged too.

**Block 6: Metrics.**
- **CAGR:** geometric, using 252 trading days per year.
- **Sharpe:** annualised mean over annualised volatility of daily returns, with the risk-free rate set to 0. Subtract a T-bill return if you want excess-return Sharpe.
- **Max drawdown:** measured on equity rebased to 1 at the start of each segment. A loss starting on day 1 therefore counts.
- **Turnover:** one-way and annualised (half of buys + sells). "1.0x" means the whole book was replaced once a year.
- **Cost/yr:** the annual cost drag.

**Block 7: Main.**
- **Wiring:** downloads data, builds signals and targets, and runs all four books through the same simulator.
- **Common window:** every book starts on the strategy's first fill date.
- **Split:** the window is split chronologically 70/30.
- **Hold-out treatment:** the portfolio is not restarted at the split. The hold-out is simply the last 30% of one continuous, realistic track record.
- **Output:**
  - Tables for the full sample, the in-sample period and the hold-out.
  - The most recent ranking, with the sectors that would be bought on the next bar marked.

## Caveats to keep in mind

- **The sector list was chosen in hindsight**, and results depend heavily on it, as the strategy page warns.
- **The universe changes size:** it grows from 9 to 11 sectors over the sample.
- **GICS reclassification:** in 2018, large names moved from XLK and XLY into XLC, which changed what "tech" momentum meant.
- **Small universe, large tracking error:** with 3 of ~10 assets, expect big deviations from SPY. Judge the strategy mainly against the equal-weight sector benchmark.
- **Read the in-sample table first.** Treat the hold-out as a one-shot check, not a tuning tool.