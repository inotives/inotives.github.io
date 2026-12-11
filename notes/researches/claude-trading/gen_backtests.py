"""Step 2: have Claude write backtests for strategies the repo ships without code.

For each page, take the repo's own "Write the full Python backtest" prompt (decoded
from the page's link), paste the page text in place of the URL (the API can't browse),
and save Claude's answer and script. Logs tokens and cost per call.

Usage: CLAUDE_API_KEY=... python gen_backtests.py [slug ...]
"""
import json, os, pathlib, re, sys, time, urllib.parse

import anthropic

HERE = pathlib.Path(__file__).resolve().parent
REPO = pathlib.Path("~/workspaces/github/awesome-claude-trading").expanduser()
OUT = HERE / "claude_backtests"
OUT.mkdir(exist_ok=True)
MODEL = "claude-opus-5-5"
PRICE_IN, PRICE_OUT = 4.0, 20.0  # $ per 1M tokens

PAGES = {
    "halloween": "strategies/multi-asset/halloween-sell-in-may.md",
    "52_week_high": "strategies/equities/52-week-high.md",
    "industry_momentum": "strategies/equities/industry-momentum.md",
    "commodity_momentum": "strategies/commodities/commodity-momentum.md",
    "currency_momentum": "strategies/currencies/currency-momentum.md",
}


def repo_prompt(page_text: str) -> str:
    """The page's 'Write the full Python backtest' link, decoded."""
    m = re.search(r"\| Write the full Python backtest \| \[▶ Ask Claude\]\(https://claude\.ai/new\?q=([^)]+)\)", page_text)
    return urllib.parse.unquote(m.group(1))


client = anthropic.Anthropic(api_key=os.environ["CLAUDE_API_KEY"])
log = []
for slug in sys.argv[1:] or PAGES:
    page = (REPO / PAGES[slug]).read_text()
    prompt = repo_prompt(page)
    url = re.search(r"https://github\.com/\S+?\.md", prompt).group(0)
    prompt = prompt.replace(url, "the strategy page below")
    content = (f"{prompt}\n\nReturn the complete script in a single ```python block.\n\n"
               f"<strategy_page>\n{page}\n</strategy_page>")
    t0 = time.time()
    with client.beta.messages.stream(
        model=MODEL, max_tokens=64000,
        thinking={"type": "adaptive"}, output_config={"effort": "high"},
        betas=["server-side-fallback-2026-07-01"], fallbacks="default",
        messages=[{"role": "user", "content": content}],
    ) as stream:
        msg = stream.get_final_message()
    if msg.stop_reason == "refusal":
        print(f"{slug}: refused ({msg.stop_details})"); continue
    text = "".join(b.text for b in msg.content if b.type == "text")
    code = re.findall(r"```python\n(.*?)```", text, re.S)
    (OUT / f"{slug}.md").write_text(f"# Prompt\n\n{prompt}\n\n# Response ({msg.model})\n\n{text}")
    if code:
        (OUT / f"{slug}.py").write_text(max(code, key=len))
    u = msg.usage
    cost = (u.input_tokens * PRICE_IN + u.output_tokens * PRICE_OUT) / 1e6
    entry = {"slug": slug, "model": msg.model, "stop": msg.stop_reason, "in": u.input_tokens,
             "out": u.output_tokens, "cost_usd": round(cost, 4), "secs": round(time.time() - t0, 1),
             "code_found": bool(code)}
    log.append(entry)
    print(json.dumps(entry))

with open(HERE / "api_usage.jsonl", "a") as f:
    for e in log:
        f.write(json.dumps({"step": "gen_backtests", **e}) + "\n")
