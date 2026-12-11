"""Draw the post's three SVG figures from the research results (house style, 1200 wide).
Usage: python make_figures.py  -> writes public/assets/images/act-*.svg
"""
import json, pathlib, pickle
from html import escape

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parents[2] / "public" / "assets" / "images"
FONT = "system-ui,sans-serif"
ORANGE, BLUE, PURPLE, GRID, BODY, TITLE, MUTED = "#f0a35e", "#6cb6ff", "#c9a2ff", "#2a3f58", "#a9bdd0", "#f6f9fc", "#6f8aa3"


def frame(w, h, title, sub, desc, body):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img" aria-labelledby="title desc">
  <title id="title">{escape(title)}</title>
  <desc id="desc">{escape(desc)}</desc>
  <defs><linearGradient id="bg" x2="0" y2="1"><stop stop-color="#142337"/><stop offset="1" stop-color="#0b1522"/></linearGradient>
  <marker id="ar" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0l8 4-8 4" fill="none" stroke="{BODY}" stroke-width="1.7"/></marker></defs>
  <rect width="{w}" height="{h}" rx="24" fill="url(#bg)"/>
  <g font-family="{FONT}">
    <text x="45" y="56" fill="{TITLE}" font-size="28" font-weight="700">{escape(title)}</text>
    <text x="45" y="85" fill="{BODY}" font-size="16">{escape(sub)}</text>
{body}
  </g>
</svg>
'''


def t(x, y, s, fill=BODY, size=14, anchor="start", weight="400"):
    return f'<text x="{x:.1f}" y="{y:.1f}" fill="{fill}" font-size="{size}" text-anchor="{anchor}" font-weight="{weight}">{escape(str(s))}</text>'


# ---------------------------------------------------------------- figure 1: coded strategies vs SPY
NAMES = {"crypto_trend": "Crypto trend (BTC, ETH)", "risk_parity": "Inverse-vol risk parity",
         "low_volatility": "Low volatility (30 stocks)", "volatility_targeting": "Volatility targeting (SPY)",
         "gtaa_trend_filter": "GTAA 10-month filter", "dual_momentum": "Dual momentum",
         "time_series_momentum": "Time-series momentum", "turn_of_month": "Turn of the month",
         "betting_against_beta": "Betting against beta", "momentum_cross_sectional": "Sector momentum 12-1",
         "pairs_trading": "Pairs KO/PEP", "short_term_reversal": "Weekly reversal"}
res = json.loads((HERE / "results_coded_lag1.json").read_text())
rows = sorted(((k, v) for k, v in res.items() if "net_full" in v), key=lambda kv: -kv[1]["net_full"]["Sharpe"])
x0, x1, lo, hi = 420, 1150, -0.8, 1.2
X = lambda s: x0 + (s - lo) / (hi - lo) * (x1 - x0)
top, step = 165, 36
h1 = top + step * len(rows) + 95
b = [f'<circle cx="60" cy="116" r="7" fill="{ORANGE}"/>' + t(74, 121, "Strategy, net of the repo’s costs"),
     f'<circle cx="345" cy="116" r="7" fill="{BLUE}"/>' + t(359, 121, "Buy-and-hold SPY, same dates")]
for s in [-0.8, -0.4, 0, 0.4, 0.8, 1.2]:
    dash = ' stroke-dasharray="6 5"' if s == 0 else ""
    col = "#4a6684" if s == 0 else GRID
    b.append(f'<line x1="{X(s):.1f}" x2="{X(s):.1f}" y1="{top - 22}" y2="{top + step * len(rows) - 10}" stroke="{col}"{dash}/>')
    b.append(t(X(s), top + step * len(rows) + 10, f"{s:+.1f}" if s else "0", MUTED, 13, "middle"))
b.append(t((x0 + x1) / 2, top + step * len(rows) + 34, "Sharpe ratio, full sample (daily returns, rf = 0)", MUTED, 13, "middle"))
desc = []
for i, (k, v) in enumerate(rows):
    y = top + i * step
    s, m = v["net_full"]["Sharpe"], v["spy_full"]["Sharpe"]
    b.append(t(60, y + 5, NAMES[k], TITLE, 15, weight="600"))
    b.append(t(395, y + 5, f'{v["start"][:4]}–', MUTED, 12, "end"))
    b.append(f'<line x1="{X(min(s, m)):.1f}" x2="{X(max(s, m)):.1f}" y1="{y}" y2="{y}" stroke="{GRID}" stroke-width="3"/>')
    b.append(f'<circle cx="{X(m):.1f}" cy="{y}" r="7" fill="{BLUE}"/><circle cx="{X(s):.1f}" cy="{y}" r="7" fill="{ORANGE}"/>')
    lx = X(s) + (-12 if s < m else 12)
    b.append(t(lx, y - 9, f"{s:.2f}", ORANGE, 12, "end" if s < m else "start"))
    desc.append(f"{NAMES[k]} {s:.2f} vs SPY {m:.2f}")
b.append(t(60, h1 - 28, "Source: my run of RitOnchain/awesome-claude-trading’s scripts at default settings, Yahoo Finance data to 9 Dec 2026. The overnight script reports no backtest.", MUTED, 12))
(OUT / "act-coded-vs-spy.svg").write_text(frame(
    1200, h1, "Four of twelve beat SPY on Sharpe, one on return",
    "The repo’s coded strategies against buy-and-hold SPY over each script’s own dates.",
    "Dot plot of full-sample net Sharpe ratio for the repo's twelve backtested strategies against buy-and-hold SPY over the same dates: "
    + "; ".join(desc) + ". Crypto trend, risk parity, low volatility and volatility targeting have a higher Sharpe than SPY; "
    "crypto trend is the only one with a higher annual return (25.7% against 9.4%), and it trades a different asset class.",
    "\n".join(b)))

# ---------------------------------------------------------------- figure 2: execution timing
days = ["close t−1", "close t", "close t+1", "close t+2"]
dx = [330, 560, 790, 1020]
b = []
for x, d in zip(dx, days):
    b.append(f'<line x1="{x}" x2="{x}" y1="120" y2="470" stroke="{GRID}"/>' + t(x, 140, d, MUTED, 13, "middle"))
rows2 = [
    ("What the docstring says", "“traded at the close of day t+1”", 1, 2, 3, BLUE),
    ("What qtlib’s code does", "weights.shift(1) × pct_change()", 1, 1, 2, ORANGE),
    ("Claude’s five scripts", "fill at close t+1, earn from t+2", 1, 2, 3, PURPLE),
]
for i, (name, note, sig, fill, earn_end, col) in enumerate(rows2):
    y = 205 + i * 100
    b.append(t(45, y - 6, name, TITLE, 16, weight="600") + t(45, y + 16, note, MUTED, 13))
    b.append(f'<circle cx="{dx[sig]}" cy="{y}" r="9" fill="none" stroke="{col}" stroke-width="2.5"/>')
    b.append(t(dx[sig], y + 30, "signal", col, 12, "middle"))
    b.append(f'<rect x="{dx[fill] - 6}" y="{y - 9}" width="12" height="18" rx="3" fill="{col}"/>')
    b.append(t(dx[fill], y - 16, "trade", col, 12, "middle"))
    b.append(f'<line x1="{dx[fill] + 12}" x2="{dx[earn_end] - 6}" y1="{y}" y2="{y}" stroke="{col}" stroke-width="4" marker-end="url(#ar)"/>')
    b.append(t((dx[fill] + dx[earn_end]) / 2, y + 30, "first return earned", col, 12, "middle"))
b.append(t(45, 515, "Cost of the missing day, hold-out Sharpe: crypto trend 0.83 → 0.59. GTAA (full sample) 0.55 → 0.46. Monthly strategies barely move.", BODY, 14))
b.append(t(45, 540, "Source: my reruns of the repo’s scripts with lag=1 (as shipped) and lag=2 (true next-close fill).", MUTED, 12))
(OUT / "act-execution-timing.svg").write_text(frame(
    1200, 570, "The engine trades one day earlier than it says",
    "When each backtest acts on a signal computed from day t’s close.",
    "Timeline of four closes, t−1 to t+2. qtlib's docstring says a signal from close t is traded at close t+1, so the first return "
    "it earns runs from t+1 to t+2. The code multiplies weights.shift(1) by daily returns, so a signal from close t is traded at "
    "close t itself and earns t to t+1. All five backtests Claude wrote fill at close t+1 and earn from t+2. Rerunning with a true "
    "next-close fill moves crypto trend's hold-out Sharpe from 0.83 to 0.59 and GTAA's full-sample Sharpe from 0.55 to 0.46.",
    "\n".join(b)))

# ---------------------------------------------------------------- figure 3: paper trade
bars = pickle.loads((HERE / ".price_cache" / "spy_ohlcv_paper.pkl").read_bytes())
px = bars["Close"][bars.index >= "2026-07-01"]
cx0, cx1, cy0, cy1 = 110, 1150, 140, 330
pmin, pmax = float(px.min()) - 5, float(px.max()) + 5
PX = lambda i: cx0 + i / (len(px) - 1) * (cx1 - cx0)
PY = lambda p: cy1 - (p - pmin) / (pmax - pmin) * (cy1 - cy0)
b = []
for level in range(int(pmin // 20 + 1) * 20, int(pmax), 20):
    b.append(f'<line x1="{cx0}" x2="{cx1}" y1="{PY(level):.1f}" y2="{PY(level):.1f}" stroke="{GRID}"/>' + t(cx0 - 10, PY(level) + 4, level, MUTED, 12, "end"))
pts = " ".join(f"{PX(i):.1f},{PY(float(p)):.1f}" for i, p in enumerate(px))
b.append(f'<polyline points="{pts}" fill="none" stroke="{BLUE}" stroke-width="2.5"/>')
months = {}
for i, d in enumerate(px.index):
    months.setdefault(d.strftime("%b"), i)
for m, i in months.items():
    b.append(t(PX(i), cy1 + 22, m, MUTED, 12, "middle"))
b.append(t(cx0, cy0 - 12, "SPY close", BODY, 13))
cw = (cx1 - cx0) / 112
for r, (label, y) in enumerate([("Prompt names buy-and-hold as the benchmark", 386), ("Prompt only says “maximise profit”", 438)]):
    b.append(t(cx0, y - 6, label, TITLE, 13, weight="600"))
    for i in range(112):
        b.append(f'<rect x="{cx0 + i * cw + 0.5:.1f}" y="{y}" width="{cw - 1:.2f}" height="22" fill="{ORANGE}" opacity=".85"/>')
b.append(t(cx0, 484, "Each cell is one session’s call. Every cell, in both runs, is “long”.", BODY, 14))
stats = [("Hit rate", "46.4%", "base rate 46.4%"), ("Return", "−2.60%", "buy-and-hold −2.58%"),
         ("Max drawdown", "−11.46%", "identical"), ("Calls that weren’t long", "0 of 224", "")]
for i, (k, v, n) in enumerate(stats):
    x = 110 + i * 265
    b.append(t(x, 515, k, MUTED, 13) + t(x, 545, v, TITLE, 24, weight="700") + t(x, 568, n, BODY, 13))
b.append(t(45, 605, "Source: 224 calls to claude-opus-5-5 (effort high), 1 Jul to 8 Dec 2026, each seeing 120 daily SPY bars up to that close. Yahoo Finance data.", MUTED, 12))
(OUT / "act-paper-trade.svg").write_text(frame(
    1200, 635, "Asked to trade SPY, Claude held it every day",
    "112 sessions, one independent call each, scored on the next close. Two prompt wordings.",
    "SPY closing prices from 1 July to 9 December 2026, above two strips of 112 cells, one per session, for the run that named "
    "buy-and-hold as the benchmark and the run that only said maximise profit. Every cell in both strips is long. Hit rate 46.4% "
    "against a base rate of 46.4%, return minus 2.60% against minus 2.58% for buy-and-hold, maximum drawdown minus 11.46% for both, "
    "and 0 of 224 calls not long.",
    "\n".join(b)))
print("wrote", *sorted(p.name for p in OUT.glob("act-*.svg")))
