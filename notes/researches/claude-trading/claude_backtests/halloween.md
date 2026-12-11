# Prompt

Using the strategy page below as the spec, write a complete, runnable Python backtest of "Halloween effect (“Sell in May”)" with pandas and yfinance. Rules: signals use only past data, trades execute next bar, include 10 bps costs, report CAGR, Sharpe, max drawdown and turnover for the full sample and an untouched last-30% hold-out. Explain each block of code.

# Response (claude-opus-5-5)

# Halloween Effect ("Sell in May") Backtest with pandas and yfinance

This script implements the rule from the strategy page: **hold equities from November to April, and hold cash (or bonds) from May to October.** It follows the conventions you asked for:

- Signals use only past data.
- Trades execute on the next bar.
- Every dollar traded costs 10 bps.
- CAGR, Sharpe, max drawdown and turnover are reported for the full sample and for an untouched last-30% hold-out.
- Buy-and-hold is reported alongside for comparison.

Install the dependencies with `pip install yfinance pandas numpy`.

```python
#!/usr/bin/env python3
"""
Halloween effect ("Sell in May and go away") backtest.

Spec  : Long equities 1 Nov -> 30 Apr; cash/bonds 1 May -> 31 Oct.
Source: Bouman & Jacobsen (2002), "The Halloween Indicator", AER 92(5).

Conventions
  * Daily bars. The signal is computed from information available at the
    close of bar t-1 and applied to the return of bar t (next-bar execution).
  * 10 bps charged on every dollar traded (sum of |weight change|).
  * Metrics for the full sample, the first 70% (in-sample) and the untouched
    last 30% (hold-out). The rules are fixed ex-ante; nothing is tuned.

Educational only - not financial advice.
"""

import numpy as np
import pandas as pd
import yfinance as yf

# =============================================================================
# 1. CONFIGURATION
# =============================================================================
EQUITY_TICKER = "SPY"        # equity index proxy (total return via auto_adjust)
OFF_ASSET     = "CASH"       # "CASH" (T-bills via ^IRX) or a ticker, e.g. "IEF", "SHY"
RATE_TICKER   = "^IRX"       # 13-week T-bill yield (in %), used for cash & Sharpe
START         = "1993-02-01" # SPY inception
END           = None         # None = up to today
IN_MONTHS     = {11, 12, 1, 2, 3, 4}   # Nov..Apr = invested in equities
COST_BPS      = 10.0         # cost per unit of notional traded
HOLDOUT_FRAC  = 0.30         # last 30% of bars = untouched hold-out
TDAYS         = 252          # trading days per year

IS_CASH = OFF_ASSET.upper() == "CASH"


# =============================================================================
# 2. DATA DOWNLOAD
# =============================================================================
def download_close(tickers, start, end):
    """Download adjusted close prices for a list of tickers -> DataFrame."""
    raw = yf.download(tickers, start=start, end=end, auto_adjust=True,
                      progress=False, group_by="column")
    if raw is None or raw.empty:
        raise RuntimeError(f"yfinance returned no data for {tickers}")

    if isinstance(raw.columns, pd.MultiIndex):        # modern yfinance
        close = raw["Close"].copy()
    else:                                             # old yfinance, 1 ticker
        close = raw[["Close"]].rename(columns={"Close": tickers[0]})

    close.index = pd.to_datetime(close.index)
    if close.index.tz is not None:
        close.index = close.index.tz_localize(None)

    missing = [t for t in tickers if t not in close.columns]
    if missing:
        raise RuntimeError(f"Missing tickers in download: {missing}")
    return close[tickers].sort_index()


def load_returns():
    """Build a daily return panel: EQ (equity), OFF (off-season asset), RF (cash)."""
    tickers = [EQUITY_TICKER, RATE_TICKER] + ([] if IS_CASH else [OFF_ASSET])
    px = download_close(tickers, START, END)

    # Use the equity market's trading calendar as the master clock.
    px = px[px[EQUITY_TICKER].notna()]

    # ^IRX is an annualised yield in percent. The rate observed at the close of
    # t-1 is what you earn on day t (no look-ahead).
    rate = px[RATE_TICKER].ffill().clip(lower=0.0)

    rets = pd.DataFrame(index=px.index)
    rets["EQ"] = px[EQUITY_TICKER].pct_change(fill_method=None)
    rets["RF"] = rate.shift(1) / 100.0 / TDAYS
    rets["OFF"] = rets["RF"] if IS_CASH else px[OFF_ASSET].pct_change(fill_method=None)

    return rets.dropna()


# =============================================================================
# 3. SIGNAL, POSITIONS, COSTS
# =============================================================================
def run_backtest(rets):
    idx = rets.index

    # Raw signal on bar t: 1 if bar t's date falls in Nov..Apr, else 0.
    # It depends only on the date of bar t, so it is known at t's close.
    signal = pd.Series(np.isin(idx.month, list(IN_MONTHS)).astype(float), index=idx)

    # Next-bar execution: the decision made at close t-1 earns bar t's return.
    w_eq = signal.shift(1).fillna(0.0)
    w = pd.DataFrame({"EQ": w_eq, "OFF": 1.0 - w_eq}, index=idx)

    # Weights held before each rebalance. The book starts 100% in uninvested cash.
    w_prev = w.shift(1)
    w_prev.iloc[0] = 0.0

    # Turnover = notional traded as a fraction of NAV. Moving into or out of
    # T-bill "cash" is not a separate trade; moving into or out of a bond ETF is.
    traded_cols = ["EQ"] if IS_CASH else ["EQ", "OFF"]
    turnover = (w - w_prev).abs()[traded_cols].sum(axis=1)
    cost = turnover * COST_BPS / 1e4

    gross = w["EQ"] * rets["EQ"] + w["OFF"] * rets["OFF"]
    net = gross - cost

    # Benchmark: buy-and-hold equity, paying the cost once on the initial buy.
    bh_turn = pd.Series(0.0, index=idx)
    bh_turn.iloc[0] = 1.0
    bh_net = rets["EQ"] - bh_turn * COST_BPS / 1e4

    return pd.DataFrame({
        "strat_ret": net, "strat_gross": gross, "strat_turn": turnover,
        "strat_expo": w["EQ"],
        "bh_ret": bh_net, "bh_turn": bh_turn,
        "bh_expo": pd.Series(1.0, index=idx),
        "rf": rets["RF"], "eq_ret": rets["EQ"],
    })


# =============================================================================
# 4. PERFORMANCE METRICS
# =============================================================================
def perf_stats(r, rf, turnover, exposure):
    """CAGR, vol, Sharpe (excess of T-bills), max drawdown, annual turnover."""
    years = len(r) / TDAYS
    equity = (1.0 + r).cumprod()

    cagr = equity.iloc[-1] ** (1.0 / years) - 1.0
    vol = r.std(ddof=1) * np.sqrt(TDAYS)

    ex = r - rf
    sd = ex.std(ddof=1)
    sharpe = ex.mean() / sd * np.sqrt(TDAYS) if sd > 0 else np.nan

    peak = np.maximum(equity.cummax(), 1.0)          # include starting NAV of 1
    max_dd = (equity / peak - 1.0).min()

    return {
        "Years": years,
        "CAGR": cagr,
        "Vol": vol,
        "Sharpe": sharpe,
        "MaxDD": max_dd,
        "Turnover/yr": turnover.sum() / years,       # x NAV traded per year
        "Trades": int((turnover > 0).sum()),
        "Exposure": exposure.mean(),
    }


def seasonal_t_test(eq_ret, rf):
    """Welch t-test: mean monthly excess return, Nov-Apr vs May-Oct."""
    per = eq_ret.index.to_period("M")
    m_eq = (1 + eq_ret).groupby(per).prod() - 1
    m_rf = (1 + rf).groupby(per).prod() - 1
    ex = m_eq - m_rf

    in_mask = np.isin(ex.index.month, list(IN_MONTHS))
    a, b = ex[in_mask], ex[~in_mask]
    se = np.sqrt(a.var(ddof=1) / len(a) + b.var(ddof=1) / len(b))
    t = (a.mean() - b.mean()) / se if se > 0 else np.nan
    return a.mean(), b.mean(), t, len(a), len(b)


# =============================================================================
# 5. FULL SAMPLE vs HOLD-OUT REPORT
# =============================================================================
def fmt_row(name, s):
    return (f"{name:<16}{s['Years']:>6.1f}{s['CAGR']:>9.2%}{s['Vol']:>9.2%}"
            f"{s['Sharpe']:>8.2f}{s['MaxDD']:>9.2%}{s['Turnover/yr']:>11.2f}"
            f"{s['Trades']:>8d}{s['Exposure']:>10.1%}")


def main():
    rets = load_returns()
    bt = run_backtest(rets)

    # Split by bar count. The hold-out is a slice of ONE continuous run, so the
    # position and any trade at the boundary are exactly what a live trader had.
    split_i = int(len(bt) * (1 - HOLDOUT_FRAC))
    split_date = bt.index[split_i]
    segments = {
        "FULL SAMPLE": bt.index >= bt.index[0],
        "IN-SAMPLE (first 70%)": bt.index < split_date,
        "HOLD-OUT (last 30%)": bt.index >= split_date,
    }

    off_label = "T-bills (^IRX)" if IS_CASH else OFF_ASSET
    print("=" * 84)
    print(f"Halloween effect | equity: {EQUITY_TICKER} | off-season: {off_label} "
          f"| cost: {COST_BPS:.0f} bps")
    print(f"Data: {bt.index[0].date()} -> {bt.index[-1].date()}  "
          f"({len(bt)} bars); hold-out starts {split_date.date()}")
    print("=" * 84)

    header = (f"{'':<16}{'Years':>6}{'CAGR':>9}{'Vol':>9}{'Sharpe':>8}"
              f"{'MaxDD':>9}{'Turn/yr':>11}{'Trades':>8}{'Exposure':>10}")

    for seg_name, mask in segments.items():
        d = bt.loc[mask]
        s_strat = perf_stats(d["strat_ret"], d["rf"], d["strat_turn"], d["strat_expo"])
        s_bh = perf_stats(d["bh_ret"], d["rf"], d["bh_turn"], d["bh_expo"])

        print(f"\n{seg_name}  [{d.index[0].date()} -> {d.index[-1].date()}]")
        print(header)
        print(fmt_row("Halloween", s_strat))
        print(fmt_row("Buy & hold", s_bh))

        win, summ, t, n_in, n_out = seasonal_t_test(d["eq_ret"], d["rf"])
        print(f"  Seasonality check: mean monthly excess return Nov-Apr {win:.2%} "
              f"(n={n_in}) vs May-Oct {summ:.2%} (n={n_out}); Welch t = {t:.2f}")

    cost_drag = (bt["strat_gross"] - bt["strat_ret"]).sum() / (len(bt) / TDAYS)
    print("\nNotes:")
    print(f"  * Approx. annual cost drag of the strategy: {cost_drag:.3%}")
    print("  * Turnover/yr = notional traded per year as a multiple of NAV.")
    print("  * Sharpe is computed on returns in excess of T-bills.")
    print("  * ~2 switches per year means few independent observations; "
          "treat |t| < 2 as 'no evidence'.")


if __name__ == "__main__":
    main()
```

---

## Block-by-block explanation

### 1. Configuration
Every assumption is a named constant at the top of the file:

- **`EQUITY_TICKER = "SPY"`** gives roughly 30 years of history. `auto_adjust=True` means prices include reinvested dividends, so these are total returns.
- **`OFF_ASSET`** controls where the money goes from May to October:
  - `"CASH"` earns the T-bill rate.
  - A ticker such as `"IEF"` uses a bond ETF instead. The sample then starts at that ETF's inception (IEF begins in 2002).
- **`IN_MONTHS`** is the rule from the spec, written as data.

The rules come from the 2002 paper and are not optimised, so there is nothing to tune. This is what keeps the hold-out honest.

### 2. Data download
`download_close` handles the differences between yfinance versions:

- Newer versions return MultiIndex columns; older versions return flat columns for a single ticker. The function handles both.
- It strips timezones.
- It fails loudly if any ticker is missing.

`load_returns` then builds the daily return panel:

- **Master calendar:** the equity's trading days are the clock for everything else.
- **Cash return:** `^IRX` is an annualised yield in percent. It is converted to a daily return and **lagged by one day**, so on day *t* you earn the rate that was known at the close of *t-1*. This is a slight approximation, because ^IRX is quoted as a discount yield.
- **Gaps:** rows with missing data are dropped.

### 3. Signal, positions, costs
This block is where look-ahead bias is prevented.

- **Signal:** `signal[t]` depends only on the month of bar *t*'s own date, which is known at *t*'s close.
- **Next-bar execution:** `w_eq = signal.shift(1)` means the decision made at close *t-1* earns bar *t*'s return. In practice, the strategy enters at the close of the **first** trading day of November and exits at the close of the first trading day of May.
  - This is one day later than the literal calendar rule. It is a conservative choice that satisfies the "next bar" requirement.
  - Because the calendar is known in advance, you could argue for trading at the close of the last day of October. The difference is small.
- **Turnover** is the sum of `|Δweight|` across traded assets:
  - Switching SPY to T-bill cash counts as 1.0 (selling SPY), so the strategy shows about 2× NAV per year.
  - Switching SPY to IEF counts as 2.0 (sell one, buy the other), so it shows about 4× per year.
- **Costs:** each unit of turnover costs 10 bps and is deducted from that bar's return.
- **Benchmark:** buy-and-hold SPY, which pays 10 bps once on the first purchase.

### 4. Performance metrics
- **CAGR:** geometric annual growth, using 252 bars per year.
- **Sharpe:** annualised mean over standard deviation of **returns in excess of T-bills**. Without this adjustment, a strategy that sits in cash half the time would get credit for the risk-free rate.
- **Max drawdown:** the worst fall from a running peak. The starting value of 1.0 is included as a peak, so an immediate loss is counted.
- **Turnover/yr:** total notional traded divided by the number of years.
- **Trades and Exposure:** the number of rebalances and the average fraction of time invested in equities.

`seasonal_t_test` tests the hypothesis directly. It runs a Welch t-test on monthly excess returns for Nov–Apr versus May–Oct. The strategy page warns that statistical confidence is weak, and this number shows how weak.

### 5. Full sample vs hold-out
- **The split** is by bar count: the first 70% of bars are in-sample and the last 30% are the hold-out.
- **The hold-out is a slice of one continuous run.** It is not a fresh restart, so there is no artificial "first buy" trade at the boundary. The position you hold on the split date is the one a live trader would actually have held.
- **The output** is a table of strategy versus buy-and-hold for each segment, followed by the seasonality t-stat for that segment.

---

## How to read the results
- **Lower volatility and drawdown are expected.** The strategy is out of equities about half the time, so lower Vol and smaller MaxDD than buy-and-hold are mostly mechanical. **Compare Sharpe ratios, not raw CAGR.**
- **Sample size is tiny.** A 30% hold-out of roughly 32 years is only about 9–10 winter/summer cycles. A hold-out t-stat below 2 is the normal outcome, even if the effect is real.
- **Costs are not the risk here.** Two switches a year cost about 2 × 10 bps = 0.2% per year. The real risk is a regime problem: missing strong summer rallies, as in some recent years.