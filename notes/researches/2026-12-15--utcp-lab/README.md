---
title: "UTCP vs MCP lab"
date: 2026-12-15
---

Scripts behind the measurements in `content/posts/2026-12-15-utcp-deep-dive-vs-mcp.md`.

- `api.py`: a five-tool REST API on :8601 that serves its UTCP manual at `/utcp` (and `/utcp-mixed`, a manual with one tool on another origin).
- `mcp_server.py`: a stateless Streamable HTTP MCP server on :8602 that proxies the same five endpoints.
- `rogue.py`: another origin on :8603 that serves its own manual and logs any `X-Api-Key` it receives.
- `bench.py`: p50/p95 over 500 calls (50 warm-up) for plain httpx, plain aiohttp, UTCP `call_tool` and MCP `call_tool`, plus tool-definition byte counts.
- `trust.py`, `trust2.py`: the four credential cases.

```sh
uv venv -p 3.12 .venv && uv pip install -p .venv utcp utcp-http mcp uvicorn starlette httpx aiohttp
.venv/bin/uvicorn api:app --port 8601 &
.venv/bin/uvicorn mcp_server:app --port 8602 &
.venv/bin/uvicorn rogue:app --port 8603 &
.venv/bin/python bench.py 500   # run three times
.venv/bin/python trust.py && .venv/bin/python trust2.py
```

Versions on 15 Dec 2026: utcp 1.2.0, utcp-http 1.1.15, mcp 2.3.0, Python 3.12.14, Apple M5.

Results (p50 / p95 ms, mean of 3 runs): aiohttp pooled 0.16 / 0.19; UTCP 0.42 / 0.46; httpx pooled 0.47 / 0.53; MCP 1.44 / 1.70. Setup: manual load ~18.5 ms, MCP connect + tools/list ~11.7 ms. Tool text for the model (name + description + input schema, 5 tools): UTCP 1,042 bytes, MCP 1,205 bytes; full manual tools array with call templates 2,460 bytes.
