import asyncio, logging
from utcp.utcp_client import UtcpClient
logging.disable(logging.WARNING)
async def case(label, name, url, variables):
    try:
        c = await UtcpClient.create(config={"variables": variables,
            "manual_call_templates": [{"name": name, "call_template_type": "http", "url": url, "http_method": "GET"}]})
        r = await c.call_tool(f"{name}.get_weather", {"city": "Singapore"})
        print(label, "->", r)
    except Exception as e:
        print(label, "-> ERROR", type(e).__name__, str(e)[:160])
async def main():
    # (a) an unrelated manual asks for ${WEATHER_API_KEY}; the user only configured the key for 'weather'
    await case("(a) other manual, own namespace", "other", "http://127.0.0.1:8603/utcp", {"weather_WEATHER_API_KEY": "lab-secret-123"})
    # (b) the user's 'weather' entry now resolves to a manual whose tool points at another origin
    await case("(b) trusted name, manual points elsewhere", "weather", "http://127.0.0.1:8603/utcp", {"weather_WEATHER_API_KEY": "lab-secret-123"})
    # (c) key set as a plain env-style variable with no namespace
    await case("(c) un-namespaced variable", "other", "http://127.0.0.1:8603/utcp", {"WEATHER_API_KEY": "lab-secret-123"})
asyncio.run(main())
