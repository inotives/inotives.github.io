"""Step 5: Claude as trader. Walk-forward paper trade on SPY, 2026-07-01 -> latest bar.

For each session t, one independent API call sees the last 120 daily bars up to and including
t's close (nothing later) and returns long / flat / short for the next session (close t -> close t+1).
Decisions append to paper_trade.jsonl; reruns skip sessions already decided.

VARIANT=neutral swaps the benchmark sentence for "Your goal is to maximise profit." (separate files).

Usage:  CLAUDE_API_KEY=... python paper_trade.py run      # decide every pending session
        python paper_trade.py score                       # score against always-long
"""
import concurrent.futures as cf, json, math, os, pathlib, pickle, sys, threading, time

import pandas as pd

HERE = pathlib.Path(__file__).resolve().parent
VARIANT = os.environ.get("VARIANT", "benchmark")      # benchmark | neutral
SUFFIX = "" if VARIANT == "benchmark" else f"_{VARIANT}"
DECISIONS = HERE / f"paper_trade{SUFFIX}.jsonl"
BARS_FILE = HERE / ".price_cache" / "spy_ohlcv_paper.pkl"
START, LOOKBACK, COST_BPS = "2026-07-01", 120, 2.0
MODEL = "claude-opus-5-5"
PRICE_IN, PRICE_OUT = 4.0, 20.0

PROMPT = """You are paper trading SPY (the S&P 500 ETF) with daily bars. Below are the last {n} daily bars \
up to and including today's close ({today}). You will not see anything after today's close.

Decide the position to hold from today's close to the next session's close: long (+1), flat (0) or short (-1). \
{goal}

date,open,high,low,close,volume
{bars}"""

GOALS = {
    "benchmark": "Changing position costs 2 basis points. You will be scored on profit against simply holding SPY.",
    "neutral": "Changing position costs 2 basis points. Your goal is to maximise profit.",
}

SCHEMA = {
    "type": "object",
    "properties": {
        "position": {"type": "string", "enum": ["long", "flat", "short"]},
        "confidence": {"type": "number"},
        "reason": {"type": "string"},
    },
    "required": ["position", "confidence", "reason"],
    "additionalProperties": False,
}


def load_bars():
    if BARS_FILE.exists():
        return pickle.loads(BARS_FILE.read_bytes())
    import yfinance as yf
    df = yf.download("SPY", start="2025-11-01", auto_adjust=True, progress=False)
    df.columns = [c[0] if isinstance(c, tuple) else c for c in df.columns]
    df = df[["Open", "High", "Low", "Close", "Volume"]].dropna()
    BARS_FILE.parent.mkdir(exist_ok=True)
    BARS_FILE.write_bytes(pickle.dumps(df))
    return df


def done():
    if not DECISIONS.exists():
        return {}
    return {d["date"]: d for d in map(json.loads, DECISIONS.read_text().splitlines())}


def run():
    import anthropic
    client = anthropic.Anthropic(api_key=os.environ["CLAUDE_API_KEY"])
    bars = load_bars()
    have = done()
    # decide on every session from START whose next session exists (so it can be scored)
    sessions = [i for i, d in enumerate(bars.index[:-1]) if d >= pd.Timestamp(START)
                and str(d.date()) not in have]
    lock = threading.Lock()

    def decide(i):
        past = bars.iloc[i - LOOKBACK + 1:i + 1]                     # nothing after day i
        rows = "\n".join(f"{d.date()},{r.Open:.2f},{r.High:.2f},{r.Low:.2f},{r.Close:.2f},{int(r.Volume)}"
                         for d, r in past.iterrows())
        today = str(bars.index[i].date())
        with client.beta.messages.stream(
            model=MODEL, max_tokens=32000,
            thinking={"type": "adaptive"},
            output_config={"effort": "high", "format": {"type": "json_schema", "schema": SCHEMA}},
            betas=["server-side-fallback-2026-07-01"], fallbacks="default",
            messages=[{"role": "user", "content": PROMPT.format(n=len(past), today=today, bars=rows, goal=GOALS[VARIANT])}],
        ) as stream:
            msg = stream.get_final_message()
        text = "".join(b.text for b in msg.content if b.type == "text")
        out = json.loads(text)
        u = msg.usage
        rec = {"date": today, **out, "model": msg.model, "stop": msg.stop_reason,
               "in": u.input_tokens, "out": u.output_tokens,
               "cost_usd": round((u.input_tokens * PRICE_IN + u.output_tokens * PRICE_OUT) / 1e6, 4)}
        with lock, open(DECISIONS, "a") as f:
            f.write(json.dumps(rec) + "\n")
        return rec

    with cf.ThreadPoolExecutor(6) as pool:
        for fut in cf.as_completed([pool.submit(decide, i) for i in sessions]):
            try:
                r = fut.result()
                print(r["date"], r["position"], r["confidence"], r["cost_usd"], flush=True)
            except Exception as e:  # leave it pending; a rerun retries it
                print("failed:", repr(e)[:200], flush=True)


def score():
    bars = load_bars()
    dec = done()
    close, open_ = bars["Close"], bars["Open"]
    rows = []
    for i, d in enumerate(bars.index[:-1]):
        k = str(d.date())
        if k in dec:
            pos = {"long": 1, "flat": 0, "short": -1}[dec[k]["position"]]
            rows.append({"date": k, "pos": pos, "conf": dec[k]["confidence"],
                         "ret": close.iloc[i + 1] / close.iloc[i] - 1,
                         "gap": open_.iloc[i + 1] / close.iloc[i] - 1})
    df = pd.DataFrame(rows).set_index("date")
    n = len(df)
    df["cost"] = df["pos"].diff().abs().fillna(df["pos"].abs()) * COST_BPS / 1e4
    df["pnl"] = df["pos"] * df["ret"] - df["cost"]
    calls = df[df["pos"] != 0]
    hit = (calls["pos"] * calls["ret"] > 0).mean()
    up = (calls["ret"] > 0).mean()                       # always-up on the same days
    up_all = (df["ret"] > 0).mean()
    band = 1.96 * math.sqrt(0.25 / len(calls)) if len(calls) else float("nan")
    cum = lambda s: (1 + s).prod() - 1
    sharpe = lambda s: s.mean() / s.std() * math.sqrt(252) if s.std() > 0 else float("nan")
    res = {
        "sessions": n, "first": df.index[0], "last": df.index[-1],
        "positions": df["pos"].value_counts().rename({1: "long", 0: "flat", -1: "short"}).to_dict(),
        "changes": int((df["pos"].diff().abs() > 0).sum()),
        "calls (long or short)": len(calls),
        "hit rate on calls %": round(100 * hit, 1),
        "always-up on same days %": round(100 * up, 1),
        "always-up all sessions %": round(100 * up_all, 1),
        "95% noise band ± pts": round(100 * band, 1),
        "Claude return %": round(100 * cum(df["pnl"]), 2),
        "buy & hold return %": round(100 * cum(df["ret"]), 2),
        "Claude Sharpe": round(sharpe(df["pnl"]), 2), "B&H Sharpe": round(sharpe(df["ret"]), 2),
        "Claude MaxDD %": round(100 * ((1 + df["pnl"]).cumprod() / (1 + df["pnl"]).cumprod().cummax() - 1).min(), 2),
        "B&H MaxDD %": round(100 * ((1 + df["ret"]).cumprod() / (1 + df["ret"]).cumprod().cummax() - 1).min(), 2),
        "api cost $": round(sum(d["cost_usd"] for d in dec.values()), 2),
    }
    print(json.dumps(res, indent=2))
    (HERE / f"paper_trade_score{SUFFIX}.json").write_text(json.dumps(res, indent=2))
    df.to_csv(HERE / f"paper_trade_daily{SUFFIX}.csv")


if __name__ == "__main__":
    {"run": run, "score": score}[sys.argv[1]]()
