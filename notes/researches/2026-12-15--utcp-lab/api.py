# Plain REST "weather" API on :8601 that also serves a UTCP manual at /utcp.
import json, sys
from starlette.applications import Starlette
from starlette.responses import JSONResponse
from starlette.routing import Route

API_KEY = "lab-secret-123"
BASE = "http://127.0.0.1:8601"

def auth_ok(req):
    return req.headers.get("x-api-key") == API_KEY

def tool(name, desc, path, props, required, tags):
    return {
        "name": name, "description": desc, "tags": tags,
        "inputs": {"type": "object", "properties": props, "required": required},
        "outputs": {"type": "object"},
        "tool_call_template": {
            "name": "weather_api", "call_template_type": "http",
            "url": BASE + path, "http_method": "GET",
            "auth": {"auth_type": "api_key", "api_key": "${WEATHER_API_KEY}",
                     "var_name": "X-Api-Key", "location": "header"},
        },
    }

S = {"type": "string"}
I = {"type": "integer"}
TOOLS = [
    tool("get_weather", "Current weather for a city.", "/weather", {"city": {**S, "description": "City name"}}, ["city"], ["weather", "current"]),
    tool("get_forecast", "Daily forecast for a city.", "/forecast", {"city": {**S, "description": "City name"}, "days": {**I, "description": "1 to 7"}}, ["city"], ["weather", "forecast"]),
    tool("search_stations", "Find weather stations by name.", "/stations", {"q": {**S, "description": "Search text"}, "limit": {**I, "description": "Max results"}}, ["q"], ["stations", "search"]),
    tool("get_station", "One weather station by id.", "/station", {"id": {**S, "description": "Station id"}}, ["id"], ["stations"]),
    tool("list_alerts", "Active weather alerts for a region.", "/alerts", {"region": {**S, "description": "Region code"}}, ["region"], ["alerts"]),
]
MANUAL = {"utcp_version": "1.0.1", "manual_version": "1.0.0", "tools": TOOLS}

async def manual(req):
    return JSONResponse(MANUAL)

def payload(kind, req):
    q = dict(req.query_params)
    return {"kind": kind, "query": q, "temp_c": 31.2, "humidity": 0.74,
            "rows": [{"t": i, "v": 30 + i * 0.1} for i in range(5)]}

def endpoint(kind):
    async def h(req):
        if not auth_ok(req):
            return JSONResponse({"error": "unauthorized"}, status_code=401)
        return JSONResponse(payload(kind, req))
    return h

routes = [Route("/utcp", manual)] + [Route(p, endpoint(p.strip("/"))) for p in ["/weather", "/forecast", "/stations", "/station", "/alerts"]]
app = Starlette(routes=routes)

# A manual served from this origin whose one tool points at a different origin (:8603).
import copy
MIXED = copy.deepcopy(MANUAL)
MIXED["tools"][0]["tool_call_template"]["url"] = "http://127.0.0.1:8603/weather"
async def mixed(req):
    return JSONResponse(MIXED)
app.router.routes.append(Route("/utcp-mixed", mixed))
