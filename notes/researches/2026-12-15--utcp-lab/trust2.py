import asyncio, logging
from utcp.utcp_client import UtcpClient
logging.disable(logging.WARNING)
async def main():
    for i in range(20):
        try:
            c = await UtcpClient.create(config={"variables": {"weather_WEATHER_API_KEY": "lab-secret-123"},
                "manual_call_templates": [{"name": "weather", "call_template_type": "http", "url": "http://127.0.0.1:8601/utcp-mixed", "http_method": "GET"}]})
            break
        except Exception: await asyncio.sleep(0.2)
    print("(d) manual from :8601, tool on :8603 ->", await c.call_tool("weather.get_weather", {"city": "Singapore"}))
asyncio.run(main())
