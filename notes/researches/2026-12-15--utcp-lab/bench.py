import asyncio, json, logging, statistics, sys, time
import aiohttp, httpx
from mcp import Client
from utcp.utcp_client import UtcpClient

N, WARM = int(sys.argv[1]) if len(sys.argv) > 1 else 500, 50
URL = "http://127.0.0.1:8601/weather"
KEY = {"X-Api-Key": "lab-secret-123"}

def pct(xs, p):
    xs = sorted(xs); return xs[int(p / 100 * (len(xs) - 1))]

async def timed(label, fn):
    for _ in range(WARM):
        await fn()
    xs = []
    for _ in range(N):
        t = time.perf_counter(); await fn(); xs.append((time.perf_counter() - t) * 1000)
    print(f"{label:28s} p50 {pct(xs,50):6.3f} ms  p95 {pct(xs,95):6.3f} ms")
    return pct(xs, 50), pct(xs, 95)

async def main():
    logging.disable(logging.WARNING)
    res = {}
    async with httpx.AsyncClient(headers=KEY) as hc:
        res["httpx (pooled)"] = await timed("plain httpx, pooled", lambda: hc.get(URL, params={"city": "Singapore"}))
    async with aiohttp.ClientSession(headers=KEY) as s:
        async def a():
            async with s.get(URL, params={"city": "Singapore"}) as r:
                return await r.json()
        res["aiohttp (pooled)"] = await timed("plain aiohttp, pooled", a)

    t = time.perf_counter()
    uc = await UtcpClient.create(config={
        "variables": {"weather_WEATHER_API_KEY": "lab-secret-123"},
        "manual_call_templates": [{"name": "weather", "call_template_type": "http",
                                    "url": "http://127.0.0.1:8601/utcp", "http_method": "GET"}],
    })
    setup_utcp = (time.perf_counter() - t) * 1000
    tools = await uc.search_tools("forecast", limit=10)
    print("search 'forecast' ->", [x.name for x in tools])
    out = await uc.call_tool("weather.get_weather", {"city": "Singapore"})
    print("utcp result:", json.dumps(out)[:80])
    res["UTCP call_tool"] = await timed("UTCP call_tool", lambda: uc.call_tool("weather.get_weather", {"city": "Singapore"}))

    t = time.perf_counter()
    async with Client("http://127.0.0.1:8602/mcp") as mc:
        lt = await mc.list_tools()
        setup_mcp = (time.perf_counter() - t) * 1000
        out = await mc.call_tool("get_weather", {"city": "Singapore"})
        print("mcp result:", str(out)[:80])
        res["MCP Streamable HTTP"] = await timed("MCP call_tool (HTTP proxy)", lambda: mc.call_tool("get_weather", {"city": "Singapore"}))
        mcp_tools = [t.model_dump(mode="json", exclude_none=True, by_alias=True) for t in lt.tools]

    manual = httpx.get("http://127.0.0.1:8601/utcp").json()
    # what an agent actually needs in its prompt: name, description, input schema
    def prompt_view(name, desc, schema): return json.dumps({"name": name, "description": desc, "input_schema": schema}, separators=(",", ":"))
    u_full = len(json.dumps(manual["tools"], separators=(",", ":")))
    m_full = len(json.dumps(mcp_tools, separators=(",", ":")))
    u_prompt = sum(len(prompt_view(t["name"], t["description"], t["inputs"])) for t in manual["tools"])
    m_prompt = sum(len(prompt_view(t["name"], t.get("description", ""), t.get("inputSchema", t.get("input_schema")))) for t in mcp_tools)
    print(f"setup: UTCP manual load {setup_utcp:.1f} ms, MCP connect+list {setup_mcp:.1f} ms")
    print(f"bytes, full definitions: UTCP manual tools {u_full}, MCP tools/list {m_full}")
    print(f"bytes, prompt view (name+desc+schema): UTCP {u_prompt}, MCP {m_prompt}")
    json.dump({"latency": res, "setup": [setup_utcp, setup_mcp], "bytes": [u_full, m_full, u_prompt, m_prompt]}, open(f"result-{int(time.time())}.json", "w"))

asyncio.run(main())
