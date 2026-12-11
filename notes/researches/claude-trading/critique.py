"""Step 3: run the repo's own /critique command on each of its 13 scripts via the API.

The command is written for Claude Code (read files, run code). Over the plain API we
paste what it would read (the script, qtlib.py, backtesting/pitfalls.md and checklist.md)
and the script's real stdout on Yahoo data in place of letting it run code.

Usage: CLAUDE_API_KEY=... python critique.py [script_stem ...]
"""
import json, os, pathlib, re, subprocess, sys, time

import anthropic

HERE = pathlib.Path(__file__).resolve().parent
REPO = pathlib.Path("~/workspaces/github/awesome-claude-trading").expanduser()
OUT = HERE / "critiques"
OUT.mkdir(exist_ok=True)
MODEL = "claude-opus-5-5"
PRICE_IN, PRICE_OUT, PRICE_CW, PRICE_CR = 4.0, 20.0, 5.0, 0.40  # $/1M; cache write 1.25x, read 0.1x

command = (REPO / ".claude/commands/critique.md").read_text().split("---", 2)[2].strip()
shared = "\n\n".join(
    f'<file path="{p}">\n{(REPO / p).read_text()}\n</file>'
    for p in ("code/qtlib.py", "backtesting/pitfalls.md", "backtesting/checklist.md"))

client = anthropic.Anthropic(api_key=os.environ["CLAUDE_API_KEY"])
stems = sys.argv[1:] or sorted(p.stem for p in (REPO / "code/strategies").glob("*.py"))
for stem in stems:
    rel = f"code/strategies/{stem}.py"
    run = subprocess.run([sys.executable, "-W", "ignore", str(REPO / rel)], capture_output=True,
                         text=True, timeout=600, cwd=HERE)
    stdout = run.stdout.strip() or run.stderr.strip()[-2000:]
    task = command.replace("$ARGUMENTS", rel)
    content = [
        {"type": "text", "text": f"Files the command reads:\n\n{shared}",
         "cache_control": {"type": "ephemeral"}},
        {"type": "text", "text":
            f'<file path="{rel}">\n{(REPO / rel).read_text()}\n</file>\n\n'
            f"You can't run code in this conversation. Here is the real output of `python {rel}` "
            f"(Yahoo Finance data, default arguments, run on 2026-12-11):\n<stdout>\n{stdout}\n</stdout>\n\n{task}"},
    ]
    t0 = time.time()
    with client.beta.messages.stream(
        model=MODEL, max_tokens=64000,
        thinking={"type": "adaptive"}, output_config={"effort": "high"},
        betas=["server-side-fallback-2026-07-01"], fallbacks="default",
        messages=[{"role": "user", "content": content}],
    ) as stream:
        msg = stream.get_final_message()
    text = "".join(b.text for b in msg.content if b.type == "text")
    (OUT / f"{stem}.md").write_text(f"# /critique {rel} ({msg.model}, {msg.stop_reason})\n\n"
                                    f"## stdout given\n\n```\n{stdout}\n```\n\n## Critique\n\n{text}")
    u = msg.usage
    cw, cr = u.cache_creation_input_tokens or 0, u.cache_read_input_tokens or 0
    cost = (u.input_tokens * PRICE_IN + u.output_tokens * PRICE_OUT + cw * PRICE_CW + cr * PRICE_CR) / 1e6
    verdict = re.search(r"Verdict:?\**:?\s*\**\s*([A-Za-z]+)", text)
    entry = {"step": "critique", "slug": stem, "model": msg.model, "stop": msg.stop_reason,
             "in": u.input_tokens, "cache_write": cw, "cache_read": cr, "out": u.output_tokens,
             "cost_usd": round(cost, 4), "secs": round(time.time() - t0, 1),
             "verdict": verdict.group(1) if verdict else None}
    print(json.dumps(entry))
    with open(HERE / "api_usage.jsonl", "a") as f:
        f.write(json.dumps(entry) + "\n")
