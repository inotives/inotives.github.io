# Prompt

Using the strategy page below as the spec, write a complete, runnable Python backtest of "Currency momentum" with pandas and yfinance. Rules: signals use only past data, trades execute next bar, include 10 bps costs, report CAGR, Sharpe, max drawdown and turnover for the full sample and an untouched last-30% hold-out. Explain each block of code.

# Response (claude-opus-5-5)

Below is a single-file backtest of the "Currency momentum" strategy. It follows the spec:

- **Signal:** each currency's past excess return (spot move plus interest carry).
- **Trades:** long the top third, short the bottom third, rebalanced monthly.
- **Your constraints:** signals use only past data, fills happen on the next bar, costs are 10 bps of traded notional, and stats are reported for the full sample and an untouched last-30% hold-out.

```python
#!/usr/bin/env python3
"""
Currency momentum backtest
--------------------------
Spec: rank currencies by their past 1-12 month EXCESS return (spot move + carry),
go long the top third, short the bottom third, rebalance monthly.
Reference: Menkhoff, Sarno, Schmeling & Schrimpf (2012), "Currency Momentum Strategies", JFE.

Rules enforced here
  * signals use only data available at the signal date
  * trades execute on the NEXT bar (next daily close after the month-end signal)
  * 10 bps cost per unit of notional traded
  * CAGR, Sharpe, max drawdown, turnover for full sample / in-sample / untouched 30% hold-out

pip install pandas numpy yfinance
"""

import warnings
import numpy as np
import pandas as pd
import yfinance as yf

warnings.filterwarnings("ignore", category=FutureWarning)

# =============================================================================
# 1. CONFIGURATION  -- fix these BEFORE looking at results; never tune on the hold-out
# =============================================================================
START = "2004-01-01"            # yfinance FX history is patchy before ~2004
END = None                      # None = up to today
LOOKBACK_MONTHS = 3             # formation period (spec allows 1-12; paper's headline is 1)
COST_BPS = 10.0                 # cost per unit of notional traded (10 bps)
LEG_GROSS = 0.5                 # long leg = +50% of capital, short leg = -50% (gross 100%)
MIN_CURRENCIES = 6              # need at least this many ranked currencies to trade
HOLDOUT_FRAC = 0.30             # last 30% of the backtest = untouched hold-out
INCLUDE_EM = False              # EM adds return historically but also cost/liquidity risk
USE_FRED_RATES = True           # pull 3m interbank rates from FRED for the carry component
RATE_PUBLICATION_LAG = pd.Timedelta(days=45)  # monthly-average rates are only known after month end
MAX_RATE_AGE_DAYS = 120         # ignore a rate observation that is older than this (discontinued series)
CLEAN_SPIKES = True             # remove one-day bad ticks in yfinance FX data
SPIKE_THRESHOLD = 0.10          # |daily move| > 10% that fully reverses next day = bad tick
SAVE_CSV = "currency_momentum_daily.csv"

# Currency -> (yfinance ticker, invert?)  We want every series as USD per 1 unit of foreign
# currency, so that a rising price = foreign currency appreciating vs USD.
G10 = {
    "EUR": ("EURUSD=X", False),
    "GBP": ("GBPUSD=X", False),
    "AUD": ("AUDUSD=X", False),
    "NZD": ("NZDUSD=X", False),
    "JPY": ("JPY=X", True),      # quoted JPY per USD -> invert
    "CHF": ("CHF=X", True),
    "CAD": ("CAD=X", True),
    "SEK": ("SEK=X", True),
    "NOK": ("NOK=X", True),
}
EM = {
    "MXN": ("MXN=X", True),
    "ZAR": ("ZAR=X", True),
    "PLN": ("PLN=X", True),
    "KRW": ("KRW=X", True),
    "INR": ("INR=X", True),
    "SGD": ("SGD=X", True),
    "BRL": ("BRL=X", True),
    "TRY": ("TRY=X", True),
}

# OECD 3-month interbank rates on FRED (monthly averages, % p.a.).
# Missing / failed series fall back to "same rate as USD" (zero carry differential).
FRED_3M = {
    "USD": "IR3TIB01USM156N",
    "EUR": "IR3TIB01EZM156N",
    "GBP": "IR3TIB01GBM156N",
    "AUD": "IR3TIB01AUM156N",
    "NZD": "IR3TIB01NZM156N",
    "JPY": "IR3TIB01JPM156N",
    "CHF": "IR3TIB01CHM156N",
    "CAD": "IR3TIB01CAM156N",
    "SEK": "IR3TIB01SEM156N",
    "NOK": "IR3TIB01NOM156N",
    "MXN": "IR3TIB01MXM156N",
    "ZAR": "IR3TIB01ZAM156N",
    "PLN": "IR3TIB01PLM156N",
    "KRW": "IR3TIB01KRM156N",
    "INR": "IR3TIB01INM156N",
}


# =============================================================================
# 2. SPOT DATA FROM YFINANCE
# =============================================================================
def download_spot(universe: dict) -> pd.DataFrame:
    """Daily closes, converted to USD per 1 unit of foreign currency."""
    tickers = [t for t, _ in universe.values()]
    raw = yf.download(tickers, start=START, end=END, auto_adjust=True,
                      progress=False, threads=True)
    if raw is None or raw.empty:
        raise RuntimeError("yfinance returned no data - check your internet connection.")
    close = raw["Close"]
    if isinstance(close, pd.Series):
        close = close.to_frame(tickers[0])

    idx = pd.to_datetime(close.index)
    if idx.tz is not None:
        idx = idx.tz_localize(None)
    close.index = idx.normalize()
    close = close[~close.index.duplicated(keep="last")]

    px = {}
    for ccy, (tkr, invert) in universe.items():
        if tkr not in close.columns or close[tkr].dropna().empty:
            print(f"   [warn] no data for {ccy} ({tkr}) - dropped")
            continue
        s = pd.to_numeric(close[tkr], errors="coerce")
        s = s.where(s > 0)
        px[ccy] = 1.0 / s if invert else s

    px = pd.DataFrame(px).sort_index()
    px = px[px.index.dayofweek < 5].dropna(how="all")   # drop weekend artefacts
    return px


def clean_spikes(px: pd.DataFrame, thr: float) -> pd.DataFrame:
    """Data hygiene: delete single-day prints that jump > thr and fully reverse next day.
    (These are bad ticks that never traded; this is NOT part of the trading signal.)"""
    r = px / px.shift(1) - 1
    r_next = r.shift(-1)
    spike = (r.abs() > thr) & (r_next.abs() > thr) & (np.sign(r) != np.sign(r_next))
    n = int(spike.sum().sum())
    if n:
        print(f"   removed {n} one-day spike(s): {spike.sum()[spike.sum() > 0].to_dict()}")
    return px.mask(spike)


# =============================================================================
# 3. INTEREST RATES (CARRY COMPONENT) FROM FRED
# =============================================================================
def fetch_fred(series_id: str) -> pd.Series:
    url = f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={series_id}"
    df = pd.read_csv(url, index_col=0, parse_dates=True)
    s = pd.to_numeric(df.iloc[:, 0], errors="coerce").dropna() / 100.0   # % -> decimal
    s.index = pd.to_datetime(s.index)
    return s


def to_daily(s: pd.Series, index: pd.DatetimeIndex, max_age_days: int) -> pd.Series:
    """Forward-fill a low-frequency series onto daily dates, but only while it is fresh."""
    u = s.index.union(index)
    val = s.reindex(u).ffill()
    last_obs = pd.Series(s.index, index=s.index).reindex(u).ffill()
    age_days = (pd.Series(u, index=u) - last_obs).dt.days
    return val.where(age_days <= max_age_days).reindex(index)


def build_rate_differentials(ccys: list, index: pd.DatetimeIndex) -> pd.DataFrame:
    """Annualised (foreign rate - USD rate), known as of each date (publication-lagged)."""
    zero = pd.DataFrame(0.0, index=index, columns=ccys)
    if not USE_FRED_RATES:
        print("   carry disabled -> excess return = spot return only")
        return zero

    rates = {}
    for c in ["USD"] + ccys:
        sid = FRED_3M.get(c)
        if sid is None:
            print(f"   [warn] no rate series mapped for {c}: carry differential set to 0")
            continue
        try:
            s = fetch_fred(sid)
        except Exception as e:
            print(f"   [warn] FRED download failed for {c} ({sid}): {e}")
            continue
        if s.empty:
            print(f"   [warn] FRED series {sid} empty for {c}")
            continue
        s.index = s.index + RATE_PUBLICATION_LAG          # only usable once published
        rates[c] = to_daily(s, index, MAX_RATE_AGE_DAYS)
        fv, lv = rates[c].first_valid_index(), rates[c].last_valid_index()
        print(f"   {c}: {sid}  usable {fv.date() if fv is not None else '-'} -> "
              f"{lv.date() if lv is not None else '-'}")

    if not any(c in rates for c in ccys):
        print("   [warn] no foreign rates available -> spot-only momentum")
        return zero

    # USD rate is common to every currency, so it cancels in both the cross-sectional
    # ranking and a dollar-neutral portfolio; filling gaps with 0 is harmless.
    usd = rates.get("USD", pd.Series(0.0, index=index)).fillna(0.0)
    diff = pd.DataFrame({c: rates[c] for c in ccys if c in rates}, index=index)
    return diff.sub(usd, axis=0).reindex(columns=ccys).fillna(0.0)


# =============================================================================
# 4. DAILY EXCESS RETURNS  (spot return + accrued interest differential)
# =============================================================================
def excess_returns(px: pd.DataFrame, diff: pd.DataFrame) -> pd.DataFrame:
    spot_ret = px / px.shift(1) - 1                                  # USD return of holding 1 FCU
    dt_years = px.index.to_series().diff().dt.days / 365.0          # weekends accrue carry too
    carry = diff.shift(1).mul(dt_years, axis=0)                     # rate known at start of day
    return spot_ret + carry.fillna(0.0)                              # NaN where spot is NaN


# =============================================================================
# 5. MONTHLY MOMENTUM SIGNAL  (uses only data up to each month-end close)
# =============================================================================
def month_end_dates(index: pd.DatetimeIndex) -> pd.DatetimeIndex:
    s = index.to_series()
    return pd.DatetimeIndex(s.groupby(index.to_period("M")).max().values)


def momentum_signal(xr: pd.DataFrame, lookback: int) -> pd.DataFrame:
    idx = (1 + xr.fillna(0.0)).cumprod().where(xr.notna())   # excess-return index, NaN if no data
    idx_m = idx.loc[month_end_dates(xr.index)]
    return idx_m / idx_m.shift(lookback) - 1                  # trailing L-month excess return


# =============================================================================
# 6. PORTFOLIO CONSTRUCTION  (long top third, short bottom third, equal weight)
# =============================================================================
def rank_weights(mom: pd.DataFrame) -> pd.DataFrame:
    w = pd.DataFrame(0.0, index=mom.index, columns=mom.columns)
    for dt, row in mom.iterrows():
        row = row.dropna()
        if len(row) < MIN_CURRENCIES:
            continue
        n = len(row) // 3
        ranked = row.sort_values(kind="mergesort")
        w.loc[dt, ranked.index[-n:]] = LEG_GROSS / n      # winners
        w.loc[dt, ranked.index[:n]] = -LEG_GROSS / n      # losers
    return w


def positions(xr: pd.DataFrame):
    """Return the daily position actually HELD at each close, plus the monthly targets."""
    mom = momentum_signal(xr, LOOKBACK_MONTHS)
    w_month = rank_weights(mom)                                        # decided at month-end close t
    target = w_month.reindex(xr.index).ffill().fillna(0.0)
    held = target.shift(1).fillna(0.0)                                 # filled at NEXT day's close
    return held, w_month


# =============================================================================
# 7. BACKTEST ENGINE  (returns, turnover, costs)
# =============================================================================
def backtest(held: pd.DataFrame, xr: pd.DataFrame) -> pd.DataFrame:
    gross = (held.shift(1) * xr.fillna(0.0)).sum(axis=1)     # earn from the bar AFTER the fill
    turnover = held.diff().abs().sum(axis=1)
    turnover.iloc[0] = held.iloc[0].abs().sum()
    cost = turnover * COST_BPS / 1e4
    return pd.DataFrame({"gross": gross, "net": gross - cost,
                         "turnover": turnover, "cost": cost})


# =============================================================================
# 8. PERFORMANCE STATISTICS
# =============================================================================
def perf_stats(df: pd.DataFrame) -> dict:
    r, g = df["net"], df["gross"]
    years = max((r.index[-1] - r.index[0]).days / 365.25, 1e-9)
    ppy = len(r) / years                                          # observed bars per year
    eq = (1 + r).cumprod()
    peak = np.maximum(eq.cummax(), 1.0)                           # include starting capital
    sd, gsd = r.std(), g.std()
    return {
        "Start": str(r.index[0].date()),
        "End": str(r.index[-1].date()),
        "Years": years,
        "CAGR": eq.iloc[-1] ** (1 / years) - 1,
        "Ann. vol": sd * np.sqrt(ppy),
        "Sharpe (net)": r.mean() / sd * np.sqrt(ppy) if sd > 0 else np.nan,
        "Sharpe (gross)": g.mean() / gsd * np.sqrt(ppy) if gsd > 0 else np.nan,
        "Max drawdown": (eq / peak - 1).min(),
        "Turnover / yr": df["turnover"].sum() / years,
        "Cost drag / yr": df["cost"].sum() / years,
    }


def print_table(blocks: dict) -> None:
    pct = {"CAGR", "Ann. vol", "Max drawdown", "Cost drag / yr"}
    out = {}
    for name, st in blocks.items():
        col = {}
        for k, v in st.items():
            if k in pct:
                col[k] = f"{v:.2%}"
            elif k == "Turnover / yr":
                col[k] = f"{v:.2f}x"
            elif isinstance(v, (float, np.floating)):
                col[k] = f"{v:.2f}"
            else:
                col[k] = v
        out[name] = col
    print(pd.DataFrame(out).to_string())


# =============================================================================
# 9. LOOK-AHEAD CHECK  (truncate the data; past positions must not change)
# =============================================================================
def lookahead_check(px: pd.DataFrame, diff: pd.DataFrame,
                    held_full: pd.DataFrame, cut: pd.Timestamp) -> bool:
    xr_cut = excess_returns(px.loc[:cut], diff.loc[:cut])
    held_cut, _ = positions(xr_cut)
    a = held_full.loc[:cut]
    b = held_cut.reindex(index=a.index, columns=a.columns).fillna(0.0)
    return bool(np.allclose(a.values, b.values, atol=1e-12))


# =============================================================================
# 10. MAIN
# =============================================================================
def main():
    universe = {**G10, **(EM if INCLUDE_EM else {})}

    print("1) Downloading spot FX from yfinance ...")
    px = download_spot(universe)
    if CLEAN_SPIKES:
        px = clean_spikes(px, SPIKE_THRESHOLD)
    px = px.ffill(limit=5)                       # bridge short holiday gaps only
    print(f"   {px.shape[1]} currencies, {px.index[0].date()} -> {px.index[-1].date()}")

    print("2) Building interest-rate differentials (carry) ...")
    diff = build_rate_differentials(list(px.columns), px.index)

    print("3) Signals, positions, backtest ...")
    xr = excess_returns(px, diff)
    held, w_month = positions(xr)
    res = backtest(held, xr)

    live = held.abs().sum(axis=1) > 0
    if not live.any():
        raise RuntimeError("Strategy never traded - not enough currencies/history.")
    res = res.loc[live.idxmax():]                # start on the first fill (entry cost included)

    k = int(len(res) * (1 - HOLDOUT_FRAC))
    split = res.index[k]
    in_sample, holdout = res.iloc[:k], res.iloc[k:]

    cut = res.index[len(res) // 2]
    ok = lookahead_check(px, diff, held, cut)
    print(f"   look-ahead check (truncate at {cut.date()}): {'PASSED' if ok else 'FAILED'}")

    print(f"\nCurrency momentum | lookback {LOOKBACK_MONTHS}m | top/bottom third | "
          f"{COST_BPS:.0f} bps costs | next-bar execution")
    print(f"Hold-out starts {split.date()} (last {HOLDOUT_FRAC:.0%} of sample, untouched)\n")
    print_table({
        "Full sample": perf_stats(res),
        "In-sample (70%)": perf_stats(in_sample),
        "Hold-out (30%)": perf_stats(holdout),
    })

    last = w_month.iloc[-1]
    print(f"\nLatest signal (as of {w_month.index[-1].date()}):")
    print("   LONG :", ", ".join(last[last > 0].index) or "-")
    print("   SHORT:", ", ".join(last[last < 0].index) or "-")

    if SAVE_CSV:
        out = res.copy()
        out["equity"] = (1 + out["net"]).cumprod()
        out["sample"] = np.where(out.index >= split, "holdout", "in_sample")
        out.to_csv(SAVE_CSV)
        print(f"\nDaily results saved to {SAVE_CSV}")


if __name__ == "__main__":
    main()
```

## What each block does

**1. Configuration.** All the settings live here.
- The lookback is 3 months, which sits inside the spec's 1–12 month range.
- Costs are 10 bps. Each leg is 50% of capital, so the portfolio is dollar-neutral with 100% gross exposure.
- The hold-out is the last 30% of the sample.
- The comment says it plainly: choose settings before running, and never adjust them after seeing hold-out numbers. If you want to use the paper's headline 1-month formation period, set it once and then leave it alone.
- The universe is G10 by default. The spec warns that much of the historical profit comes from illiquid emerging-market currencies with high costs. `INCLUDE_EM` lets you test that claim directly.

**2. Spot data (yfinance).**
- The script downloads daily closes and converts every pair to "USD per 1 unit of foreign currency." For example, `JPY=X` (yen per dollar) is inverted. After this, a rising series always means the foreign currency is appreciating.
- It removes timezone information and weekend rows.
- `clean_spikes` deletes single-day bad ticks: moves larger than 10% that fully reverse the next day, a known yfinance FX problem.
  - This step looks one day ahead, but only to repair bad data. It never feeds the signal. You can turn it off with `CLEAN_SPIKES = False`.
- Short gaps of 5 days or fewer are forward-filled. Longer gaps stay missing, so stale prices can't produce signals.

**3. Interest rates (carry).** The spec defines momentum on *excess* return, meaning spot move plus interest carry. yfinance has no foreign short-term rates, so the script pulls OECD 3-month interbank rates from FRED's public CSV endpoint using plain pandas.
- FRED monthly values are monthly averages dated the 1st of the month. They are shifted forward 45 days so they are only used after they would have been known.
- `to_daily` forward-fills each rate onto daily dates. It stops using an observation once it is more than 120 days old, which protects against discontinued series.
- Any currency without a rate gets a zero differential, with a printed warning. If every download fails, the strategy falls back to spot-only momentum.
- The USD rate is the same for every currency, so it cancels out of both the ranking and the dollar-neutral P&L.

**4. Daily excess returns.**
- Each day: spot return plus (foreign rate − USD rate) × (calendar days elapsed / 365).
- Weekends accrue carry, the same way FX forwards do.
- The rate used is the previous day's known value (`shift(1)`).

**5. Momentum signal.**
- Daily excess returns are compounded into an index, which is NaN wherever there is no data.
- The index is sampled at the last trading day of each month. The signal is the trailing `LOOKBACK_MONTHS` return.
- Each month-end value depends only on data up to that close.

**6. Portfolio construction.**
- Each month, currencies with a valid signal are ranked.
- The top third gets +50% of capital split equally, and the bottom third gets −50%. With 9 currencies, that is 3 long and 3 short.
- If fewer than 6 currencies have signals, the strategy stays flat.
- Execution timing:
  - The monthly target is decided at the month-end close (day *t*).
  - `positions()` shifts it by one bar, so the trade fills at the close of day *t+1*. This is the "trades execute next bar" rule.

**7. Backtest engine.**
- Daily P&L = position held at yesterday's close × today's excess return. A newly filled position therefore earns nothing until the bar *after* its fill.
- Turnover = Σ|Δweight|, which is total notional traded as a fraction of capital. The cost is turnover × 10 bps, charged on the fill day. The initial entry is costed too.
- Simplification: weights are held constant between rebalances, so within-month drift is ignored and not costed. This is a small effect for FX.

**8. Performance statistics.**
- **CAGR** uses calendar years.
- **Sharpe** is annualised from the actual number of bars per year. No risk-free rate is subtracted, because a dollar-neutral long-short return is already an excess return. Gross Sharpe is shown too, so the cost impact is visible.
- **Max drawdown** is measured from the running peak, including the starting capital.
- **Turnover** is the annual traded notional as a multiple of capital. Cost drag per year is also shown.

**9. Look-ahead check.** This is an automated test of "signals use only past data."
- It reruns the whole pipeline on data cut off at the midpoint.
- It then checks that every position up to that date is identical to the full-data run.
- If anything used future information, the positions would differ and the check would print FAILED.

**10. Main.**
- Runs everything and starts the backtest on the first fill.
- Splits off the last 30% of days as the untouched hold-out.
- Prints full-sample, in-sample and hold-out results, plus the latest long/short basket.
- Saves daily returns, turnover, costs and the equity curve to CSV.

## Limitations to keep in mind

- **Carry is approximate.** Interbank rates differ from forward-implied rates, especially after 2008 when covered interest parity deviations grew. Monthly averages plus the publication lag also make carry slightly stale.
- **Only about 9 currencies.** That is far fewer than the 40+ in Menkhoff et al. With so few, top/bottom-third sorts are noisy, and results can depend on one or two currencies.
- **yfinance FX data is rough.** It has bad ticks, inconsistent close times, and limited history before 2004. Treat the results as indicative, not publication-grade.
- **Spot-only fallback.** If the FRED downloads fail, you are testing spot momentum, not excess-return momentum as the spec defines it. The console output tells you which case you are in.