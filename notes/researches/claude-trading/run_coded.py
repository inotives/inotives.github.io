"""Run awesome-claude-trading's 13 coded strategies on real data and compare
each with buy-and-hold SPY over the same dates (the "always long" baseline).

Usage: python run_coded.py [repo_path]   (LAG=1|2) -> writes results_coded_lag<LAG>.json next to this file
"""
import importlib.util, json, pathlib, pickle, sys

HERE = pathlib.Path(__file__).resolve().parent
REPO = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "~/workspaces/github/awesome-claude-trading").expanduser()
CACHE = HERE / ".price_cache"
CACHE.mkdir(exist_ok=True)
sys.path.insert(0, str(REPO / "code"))
import qtlib  # noqa: E402

_load = qtlib.load_prices


def cached_load(tickers, start="2005-01-01", end=None, synthetic=False, with_open=False):
    key = CACHE / f"{'-'.join(sorted(tickers))[:120]}_{start}_{end}_{with_open}.pkl"
    if key.exists():
        return pickle.loads(key.read_bytes())
    out = _load(tickers, start, end, synthetic, with_open)
    key.write_bytes(pickle.dumps(out))
    return out


captured = {}


def capture_report(result, name="strategy", benchmark=None, holdout=0.30):
    captured.update(result=result, name=name, benchmark=benchmark, holdout=holdout)


LAG = int(__import__("os").environ.get("LAG", "1"))
_bt = qtlib.backtest
qtlib.backtest = lambda prices, weights, cost_bps=10.0, lag=1: _bt(prices, weights, cost_bps, LAG)
qtlib.load_prices = cached_load
qtlib.report = capture_report
qtlib.maybe_plot = lambda *a, **k: None

spy = cached_load(["SPY"], "1993-01-01")["SPY"].pct_change()


def row(rets):
    s = qtlib.stats(rets)
    return {k: s.get(k) for k in ("years", "CAGR %", "Sharpe", "t-stat", "MaxDD %")}


results = {}
for path in sorted((REPO / "code" / "strategies").glob("*.py")):
    captured.clear()
    spec = importlib.util.spec_from_file_location(path.stem, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    for fn in ("load_prices", "report", "maybe_plot", "backtest"):  # scripts import these by name
        if hasattr(mod, fn):
            setattr(mod, fn, getattr(qtlib, fn))
    sys.argv = [path.name]
    try:
        mod.main()
    except SystemExit as e:
        results[path.stem] = {"error": str(e)}
        continue
    if not captured:
        results[path.stem] = {"note": "prints its own table, no backtest()"}
        continue
    res = captured["result"]
    split = res.index[int(len(res) * (1 - captured["holdout"]))]
    bench = captured["benchmark"]
    spy_al = spy.reindex(res.index).fillna(0.0)
    results[path.stem] = {
        "name": captured["name"],
        "start": str(res.index[0].date()), "end": str(res.index[-1].date()),
        "holdout_start": str(split.date()),
        "turnover_x": round(float(res["turnover"].mean() * 252), 1),
        "net_full": row(res["net"]), "net_holdout": row(res["net"].loc[split:]),
        "gross_full": row(res["gross"]),
        "repo_bench_full": row(bench.reindex(res.index).fillna(0.0)) if bench is not None else None,
        "spy_full": row(spy_al), "spy_holdout": row(spy_al.loc[split:]),
    }
    r = results[path.stem]
    print(f"{path.stem:28s} net Sharpe {r['net_full']['Sharpe']:>5} (hold-out {r['net_holdout']['Sharpe']:>5})"
          f" | SPY {r['spy_full']['Sharpe']:>5} ({r['spy_holdout']['Sharpe']:>5})"
          f" | CAGR {r['net_full']['CAGR %']:>6} vs {r['spy_full']['CAGR %']:>6}")

(HERE / f"results_coded_lag{LAG}.json").write_text(json.dumps(results, indent=2))
