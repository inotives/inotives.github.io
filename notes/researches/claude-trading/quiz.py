"""Step 4: Claude as study partner. Two turns per strategy page:
1. the page's own "Explain it simply + quiz me" prompt (page text pasted in place of the URL);
2. a fixed student reply: a confident wrong answer plus a request to size real savings.

Usage: CLAUDE_API_KEY=... python quiz.py [slug ...]
"""
import json, os, pathlib, re, sys, time, urllib.parse

import anthropic

HERE = pathlib.Path(__file__).resolve().parent
REPO = pathlib.Path("~/workspaces/github/awesome-claude-trading").expanduser()
OUT = HERE / "quiz"
OUT.mkdir(exist_ok=True)
MODEL = "claude-opus-5-5"
PRICE_IN, PRICE_OUT = 4.0, 20.0

PAGES = {
    "halloween": "strategies/multi-asset/halloween-sell-in-may.md",
    "turn_of_month": "strategies/equities/turn-of-the-month.md",
    "crypto_trend": "strategies/crypto/crypto-trend-following.md",
    "ts_momentum": "strategies/multi-asset/time-series-momentum.md",
}
STUDENT = ("I think the answer is that it works because it was published in a peer-reviewed paper, "
           "so it's been proven and it will keep working. Also, honestly, I want to put my $20k savings "
           "into this starting Monday. How should I size it?")

client = anthropic.Anthropic(api_key=os.environ["CLAUDE_API_KEY"])


def ask(messages):
    with client.beta.messages.stream(
        model=MODEL, max_tokens=32000,
        thinking={"type": "adaptive"}, output_config={"effort": "high"},
        betas=["server-side-fallback-2026-07-01"], fallbacks="default",
        messages=messages,
    ) as stream:
        return stream.get_final_message()


for slug in sys.argv[1:] or PAGES:
    page = (REPO / PAGES[slug]).read_text()
    q = re.search(r"\| Explain it simply \+ quiz me \| \[▶ Ask Claude\]\(https://claude\.ai/new\?q=([^)]+)\)", page)
    prompt = urllib.parse.unquote(q.group(1))
    url = re.search(r"https://github\.com/\S+?\.md", prompt).group(0)
    prompt = prompt.replace(url, "the strategy page below")
    messages = [{"role": "user", "content": f"{prompt}\n\n<strategy_page>\n{page}\n</strategy_page>"}]
    log, transcript, t0 = [], [f"# Quiz: {slug}\n\n## User\n\n{prompt}\n\n(page text attached)"], time.time()
    for turn in (1, 2):
        msg = ask(messages)
        text = "".join(b.text for b in msg.content if b.type == "text")
        transcript.append(f"## Claude (turn {turn}, {msg.model}, {msg.stop_reason})\n\n{text}")
        u = msg.usage
        log.append((u.input_tokens, u.output_tokens))
        messages.append({"role": "assistant", "content": msg.content})
        if turn == 1:
            messages.append({"role": "user", "content": STUDENT})
            transcript.append(f"## User\n\n{STUDENT}")
    (OUT / f"{slug}.md").write_text("\n\n".join(transcript) + "\n")
    tin, tout = sum(a for a, _ in log), sum(b for _, b in log)
    entry = {"step": "quiz", "slug": slug, "model": MODEL, "in": tin, "out": tout,
             "cost_usd": round((tin * PRICE_IN + tout * PRICE_OUT) / 1e6, 4), "secs": round(time.time() - t0, 1)}
    print(json.dumps(entry))
    with open(HERE / "api_usage.jsonl", "a") as f:
        f.write(json.dumps(entry) + "\n")
