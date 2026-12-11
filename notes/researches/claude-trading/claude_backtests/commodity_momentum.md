# Prompt

Using the strategy page below as the spec, write a complete, runnable Python backtest of "Commodity momentum" with pandas and yfinance. Rules: signals use only past data, trades execute next bar, include 10 bps costs, report CAGR, Sharpe, max drawdown and turnover for the full sample and an untouched last-30% hold-out. Explain each block of code.

# Response (claude-opus-5-5)

# Commodity Momentum Backtest (12-month, long top third / short bottom third, inverse-vol weights)

```python
"""
Commodity momentum: toy ETF backtest
====================================
Spec (Erb & Harvey 2006 style):
  1. Signal: trailing 12-month total return of each commodity.
  2. Long the top third, short the bottom third, equal-risk (inverse-vol)
     weights inside each leg, rebalanced monthly.

Implementation rules:
  * Signals use only data available at the signal-date close.
  * Trades are filled at the close of the NEXT trading day.
  * 10 bps cost on every unit of traded notional.
  * Report CAGR, Sharpe, max drawdown and turnover for the full sample and
    for an untouched hold-out made of the last 30% of the live period.

Requirements: pip install pandas numpy yfinance
"""

import warnings
import numpy as np
import pandas as pd
import yfinance as yf

# ----------------------------------------------------------------------------
# 1. CONFIGURATION
# ----------------------------------------------------------------------------
TICKERS = {
    # Energy
    "USO": "WTI crude oil",
    "BNO": "Brent crude oil",
    "UNG": "Natural gas",
    "UGA": "Gasoline",
    # Precious metals
    "GLD": "Gold",
    "SLV": "Silver",
    "PPLT": "Platinum",
    "PALL": "Palladium",
    # Industrial metals
    "CPER": "Copper",
    "DBB": "Base metals basket",
    # Agriculture / softs
    "CORN": "Corn",
    "WEAT": "Wheat",
    "SOYB": "Soybeans",
    "CANE": "Sugar",
    "DBA": "Agriculture basket",
}

START = "2006-01-01"
END = None            # None = up to today
LOOKBACK = 252        # 12-month momentum, in trading days
SKIP = 0              # 0 = plain 12m return (the spec); 21 = common "12-1" variant
VOL_WINDOW = 63       # ~3 months of daily returns for the risk weights
MIN_ASSETS = 6        # stay flat unless at least this many assets can be ranked
GROSS = 1.0           # total gross exposure: 50% long + 50% short
COST_BPS = 10.0       # cost per unit of one-way traded notional
HOLDOUT_FRAC = 0.30   # last 30% of the live period is the hold-out
ANN = 252             # trading days per year


# ----------------------------------------------------------------------------
# 2. DATA DOWNLOAD
# ----------------------------------------------------------------------------
def download_prices(tickers, start, end=None) -> pd.DataFrame:
    """Download split/dividend-adjusted daily closes from Yahoo Finance."""
    raw = yf.download(tickers, start=start, end=end, auto_adjust=True,
                      progress=False, group_by="column")
    if raw is None or raw.empty:
        raise RuntimeError("yfinance returned no data, check tickers / connection.")

    if isinstance(raw.columns, pd.MultiIndex):
        px = raw["Close"].copy()
    else:  # single-ticker edge case
        px = raw[["Close"]].rename(columns={"Close": tickers[0]})

    px = px.reindex(columns=tickers)
    dead = px.columns[px.isna().all()]
    if len(dead):
        warnings.warn(f"No data for {list(dead)}; dropping them.")
        px = px.drop(columns=dead)

    px.index = pd.to_datetime(px.index)
    if px.index.tz is not None:
        px.index = px.index.tz_localize(None)
    return px.sort_index().dropna(how="all")


# ----------------------------------------------------------------------------
# 3. SIGNALS (only use information up to and including each row's date)
# ----------------------------------------------------------------------------
def compute_signals(px: pd.DataFrame):
    """Return cleaned prices, daily returns, momentum and volatility tables.
    Every value in row t depends only on prices at dates <= t."""
    prices = px.ffill(limit=5)                    # bridge short data gaps only, never backfill
    rets = prices.pct_change(fill_method=None)    # close-to-close returns
    mom = prices.shift(SKIP) / prices.shift(LOOKBACK) - 1.0
    vol = rets.rolling(VOL_WINDOW, min_periods=VOL_WINDOW).std() * np.sqrt(ANN)
    return prices, rets, mom, vol


# ----------------------------------------------------------------------------
# 4. PORTFOLIO CONSTRUCTION: top/bottom third, inverse-vol inside each leg
# ----------------------------------------------------------------------------
def target_weights(mom_row: pd.Series, vol_row: pd.Series) -> pd.Series:
    w = pd.Series(0.0, index=mom_row.index)
    ok = mom_row.notna() & vol_row.notna() & (vol_row > 0)
    ranked = mom_row[ok].sort_values()            # ascending: losers first
    n = len(ranked)
    if n < MIN_ASSETS:
        return w                                  # not enough assets: stay flat

    k = n // 3                                    # size of each third
    losers, winners = ranked.index[:k], ranked.index[-k:]
    inv_vol = 1.0 / vol_row[ok]

    w[winners] = inv_vol[winners] / inv_vol[winners].sum() * (GROSS / 2)
    w[losers] = -inv_vol[losers] / inv_vol[losers].sum() * (GROSS / 2)
    return w


def build_schedule(prices, mom, vol):
    """Signal at each month's last trading day -> fill on the next trading day."""
    idx = prices.index
    month_ends = idx.to_series().groupby(idx.to_period("M")).max()

    schedule = {}          # execution row position -> target weight vector
    targets = {}           # signal date -> target weights (for inspection)
    for sig_date in month_ends:
        pos = idx.get_loc(sig_date)
        if pos + 1 >= len(idx):                   # no next bar to trade on yet
            continue
        tgt = target_weights(mom.loc[sig_date], vol.loc[sig_date])
        schedule[pos + 1] = tgt.to_numpy()
        targets[sig_date] = tgt
    return schedule, pd.DataFrame(targets).T, month_ends


# ----------------------------------------------------------------------------
# 5. SIMULATION: drifting weights, next-bar fills, transaction costs
# ----------------------------------------------------------------------------
def simulate(rets: pd.DataFrame, schedule: dict):
    R = rets.fillna(0.0).to_numpy()
    n_days, n_assets = R.shape
    w = np.zeros(n_assets)                        # weights held going INTO day i

    net = np.zeros(n_days)
    gross = np.zeros(n_days)
    turnover = np.zeros(n_days)
    costs = np.zeros(n_days)
    w_hist = np.zeros((n_days, n_assets))

    for i in range(n_days):
        r = R[i]
        pr = float(w @ r)                         # P&L of positions held from close i-1 to close i
        gross[i] = pr
        if 1.0 + pr > 0:                          # let weights drift with prices
            w = w * (1.0 + r) / (1.0 + pr)

        if i in schedule:                         # rebalance at the close of day i
            tgt = schedule[i]
            turnover[i] = np.abs(tgt - w).sum()   # one-way traded notional / NAV
            costs[i] = turnover[i] * COST_BPS / 1e4
            w = tgt.copy()

        net[i] = (1.0 + pr) * (1.0 - costs[i]) - 1.0
        w_hist[i] = w

    idx = rets.index
    return pd.DataFrame(
        {"net": net, "gross": gross, "turnover": turnover, "cost": costs}, index=idx
    ), pd.DataFrame(w_hist, index=idx, columns=rets.columns)


# ----------------------------------------------------------------------------
# 6. PERFORMANCE METRICS
# ----------------------------------------------------------------------------
def perf_stats(seg: pd.DataFrame) -> dict:
    r = seg["net"]
    years = len(r) / ANN
    equity = (1.0 + r).cumprod()
    cagr = equity.iloc[-1] ** (1.0 / years) - 1.0
    sd = r.std()
    sharpe = r.mean() / sd * np.sqrt(ANN) if sd > 0 else np.nan
    peak = equity.cummax().clip(lower=1.0)        # segment starts at 1.0
    max_dd = (equity / peak - 1.0).min()
    return {
        "Start": r.index[0].date(),
        "End": r.index[-1].date(),
        "Years": round(years, 2),
        "CAGR": cagr,
        "Ann. vol": sd * np.sqrt(ANN),
        "Sharpe (rf=0)": sharpe,
        "Max drawdown": max_dd,
        "Turnover / yr (x NAV, one-way)": seg["turnover"].sum() / years,
        "Cost drag / yr": seg["cost"].sum() / years,
    }


def format_table(stats: dict) -> pd.DataFrame:
    df = pd.DataFrame(stats).T
    pct = ["CAGR", "Ann. vol", "Max drawdown", "Cost drag / yr"]
    for c in pct:
        df[c] = df[c].map(lambda x: f"{x:7.2%}")
    df["Sharpe (rf=0)"] = df["Sharpe (rf=0)"].map(lambda x: f"{x:5.2f}")
    df["Turnover / yr (x NAV, one-way)"] = df["Turnover / yr (x NAV, one-way)"].map(
        lambda x: f"{x:5.2f}")
    return df.T


# ----------------------------------------------------------------------------
# 7. LOOK-AHEAD SANITY CHECK (truncation test)
# ----------------------------------------------------------------------------
def truncation_test(px: pd.DataFrame, month_ends: pd.Series, targets: pd.DataFrame):
    """Recompute a mid-sample signal using ONLY data up to that date.
    If the weights differ from the full-history run, something is peeking ahead."""
    live = targets[targets.abs().sum(axis=1) > 0]
    if live.empty:
        return
    test_date = live.index[len(live) // 2]
    _, _, mom_t, vol_t = compute_signals(px.loc[:test_date])
    w_trunc = target_weights(mom_t.loc[test_date], vol_t.loc[test_date])
    assert np.allclose(w_trunc.to_numpy(), targets.loc[test_date].to_numpy()), \
        "Look-ahead detected: weights change when future data is removed!"
    print(f"Truncation test passed (signal date {test_date.date()}): no look-ahead.\n")


# ----------------------------------------------------------------------------
# 8. MAIN
# ----------------------------------------------------------------------------
def main():
    tickers = list(TICKERS)
    px = download_prices(tickers, START, END)
    print(f"Downloaded {px.shape[1]} ETFs, {px.index[0].date()} -> {px.index[-1].date()}")
    print("First valid date per ETF:")
    print(px.apply(pd.Series.first_valid_index).dt.date.to_string(), "\n")

    prices, rets, mom, vol = compute_signals(px)
    schedule, targets, month_ends = build_schedule(prices, mom, vol)
    truncation_test(px, month_ends, targets)

    res, weights = simulate(rets, schedule)

    # Live period starts on the first day a non-zero portfolio is filled
    live_pos = [p for p, t in schedule.items() if np.abs(t).sum() > 0]
    if not live_pos:
        raise RuntimeError("Never enough assets to trade, lower MIN_ASSETS.")
    live = res.iloc[min(live_pos):]

    # Chronological split: first 70% = in-sample, last 30% = untouched hold-out
    split = int(len(live) * (1 - HOLDOUT_FRAC))
    segments = {
        "Full sample": live,
        "In-sample (first 70%)": live.iloc[:split],
        "Hold-out (last 30%)": live.iloc[split:],
    }
    stats = {name: perf_stats(seg) for name, seg in segments.items()}

    print("=" * 78)
    print("COMMODITY MOMENTUM: 12m signal, long top 1/3, short bottom 1/3, inv-vol")
    print(f"Costs: {COST_BPS:.0f} bps per unit traded | fills: next-day close | "
          f"gross exposure: {GROSS:.1f}x")
    print("=" * 78)
    print(format_table(stats).to_string())
    print(f"\nHold-out begins {live.index[split].date()}. Do NOT tune parameters "
          f"after looking at it, or it stops being out-of-sample.")

    # Sanity info: gross vs net, latest book
    g = live["gross"]
    print(f"\nFull-sample Sharpe before costs: {g.mean() / g.std() * np.sqrt(ANN):.2f}")
    last_sig = targets.index[-1]
    book = targets.loc[last_sig]
    book = book[book != 0].sort_values(ascending=False)
    print(f"\nLatest target book (signal {last_sig.date()}):")
    for t, wt in book.items():
        print(f"  {t:5s} {TICKERS.get(t, ''):20s} {wt:+.3f}   12m mom {mom.loc[last_sig, t]:+.1%}")


if __name__ == "__main__":
    main()
```

## How each block works

**1. Configuration.** All the settings live in one place.
- **Universe:** 15 commodity ETFs, which is the toy version the spec allows. Each one holds futures, so its total return already includes roll yield. That makes the adjusted close a reasonable stand-in for a roll-adjusted futures series.
- **Strategy settings:** `LOOKBACK=252` is the 12-month signal. `SKIP=0` follows the spec literally; set it to 21 to try the 12-1 variant.
- **Risk weights:** `VOL_WINDOW` sets how much history the risk weights use.
- **Exposure:** `GROSS=1.0` means 50% long and 50% short.
- **Costs and hold-out:** `COST_BPS=10` and `HOLDOUT_FRAC=0.30` match your rules.

**2. Data download.**
- **Prices:** pulls split- and dividend-adjusted closes (`auto_adjust=True`) and handles yfinance's MultiIndex columns.
- **Dropped tickers:** any ticker with no data is removed with a warning.
- **Timezones:** strips timezone info so date lookups work cleanly.
- **Listing dates:** prints each ETF's first available date. The funds listed at different times, so the universe grows over the sample.

**3. Signals.** Every value in row *t* uses only prices at or before *t*.
- **Price gaps:** `ffill(limit=5)` bridges short gaps. There is no back-fill, so a fund never gets a price before it existed.
- **Momentum:** `price[t-SKIP] / price[t-252] - 1`. An asset is only rankable once it has a full 12 months of history.
- **Volatility:** a 63-day rolling standard deviation, annualised, used for the risk weights.

**4. Portfolio construction.**
- **Ranking:** at each signal date, rank the assets that have both a momentum and a volatility value. If fewer than `MIN_ASSETS` qualify, stay flat. This matters early on, when few ETFs existed.
- **Legs:** the top third (`n // 3`) goes long and the bottom third goes short.
- **Equal risk weights:** within each leg, weights are proportional to 1/volatility. Each leg is scaled to `GROSS/2`, so a quiet asset like gold gets more notional than natural gas, but roughly the same risk.

**5. Simulation.** This is where the "trades execute next bar" rule is enforced.
- **Timing:** the signal is computed at the close of the month's last trading day *t*. The trade fills at the close of day *t+1*. The new book first earns returns on day *t+2*.
- **Daily loop:**
  1. Earn the day's return on the existing holdings.
  2. Let the weights drift with prices.
  3. If it is an execution day, trade to the target, record turnover as `Σ|target − drifted|`, and charge 10 bps on it.
- **Why model drift:** it means turnover and costs reflect what you would actually trade. A naive constant-weight model rebalances every day for free without showing it.

**6. Metrics.** Each segment's equity curve starts at 1.0.
- **CAGR:** compounded growth per year, using 252 trading days per year.
- **Sharpe:** annualised mean return divided by annualised volatility, with the risk-free rate set to 0. There is no cash yield on collateral, so this roughly reads as an excess-return Sharpe.
- **Max drawdown:** the largest peak-to-trough fall.
- **Turnover:** annual one-way traded notional as a multiple of NAV.
- **Cost drag:** included so you can see what the 10 bps actually costs per year.

**7. Look-ahead test.**
- **Method:** recomputes one mid-sample signal using data truncated at that signal date. It then checks that the weights are identical to the full-history run.
- **Why it works:** if any calculation peeked at future data, cutting off the future would change the result and the assertion would fail.

**8. Main.**
- **Live period:** starts on the first day a non-empty book is filled, so the warm-up months don't flatter or dilute the stats.
- **Split:** the live period is split by date. The first 70% is in-sample and the last 30% is the hold-out.
- **Report:** prints all three segments, the Sharpe before costs (to show how much costs matter), and the latest target book with each asset's momentum.
- **Hold-out discipline:** the hold-out is only untouched if you don't change parameters after seeing it.

## Caveats to keep in mind
- **Small universe:** about 15 ETFs, which is fewer than the ~25 commodity futures in the papers. With roughly 5 names per leg, results are noisy, and one asset (natural gas, oil in 2020) can dominate a year.
- **Survivorship bias:** only ETFs still listed today are included. Delisted commodity ETNs, which were often the losers, are missing.
- **Costs not modelled:** short-borrow fees, interest on cash collateral, and ETF expense ratios beyond what is already in the price.
- **ETFs are not pure futures:** their roll schedules (for example, USO's 2020 restructuring) differ from the academic series. Treat the result as a teaching backtest, not evidence for the published premium.