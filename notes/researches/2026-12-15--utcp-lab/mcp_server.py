# MCP server on :8602 that proxies the same five endpoints (the usual wrapper pattern).
import httpx
from mcp.server.mcpserver import MCPServer

API = "http://127.0.0.1:8601"
KEY = {"X-Api-Key": "lab-secret-123"}
mcp = MCPServer("weather")
client = httpx.AsyncClient(base_url=API, headers=KEY)

async def get(path, **params):
    r = await client.get(path, params={k: v for k, v in params.items() if v is not None})
    r.raise_for_status()
    return r.json()

@mcp.tool()
async def get_weather(city: str) -> dict:
    """Current weather for a city."""
    return await get("/weather", city=city)

@mcp.tool()
async def get_forecast(city: str, days: int | None = None) -> dict:
    """Daily forecast for a city."""
    return await get("/forecast", city=city, days=days)

@mcp.tool()
async def search_stations(q: str, limit: int | None = None) -> dict:
    """Find weather stations by name."""
    return await get("/stations", q=q, limit=limit)

@mcp.tool()
async def get_station(id: str) -> dict:
    """One weather station by id."""
    return await get("/station", id=id)

@mcp.tool()
async def list_alerts(region: str) -> dict:
    """Active weather alerts for a region."""
    return await get("/alerts", region=region)

app = mcp.streamable_http_app(stateless_http=True, json_response=True)
