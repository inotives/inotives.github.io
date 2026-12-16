---
title: "UTCP, the tool protocol with no server: what it is, what it beats MCP at, and where it leaks"
date: 2026-12-15
tags: [utcp, mcp, ai-agents, tool-calling, agent-protocols, security]
series: building-ai-systems
summary: "UTCP, the Universal Tool Calling Protocol, drops MCP's wrapper server: an API publishes a JSON manual, and the agent calls the API directly with its own credentials. I read the spec and the Python client, then ran both protocols against the same five-tool API. UTCP saved about 1 ms per call (0.42 ms against 1.44 ms) and no tokens. It also handed my API key to another origin because the manual told it to. How UTCP works, where it beats MCP, what MCP's July revision changed, and when I'd use each."
---

A few weeks after I wrote [MCP vs API](/notes/2026-10-17-mcp-vs-api), people started sending me posts about UTCP, the Universal Tool Calling Protocol. Its pitch is aimed straight at MCP: if a tool is already an API, why write a server whose only job is to call that API? Publish a description of the API instead, and let the agent call it.

That's a reasonable question. I've written a few MCP servers that were nothing but a loop of `httpx.get` calls with docstrings on top. So I read the spec and the Python client source, then built a small lab: one REST API with five tools, exposed once as a UTCP manual and once through an MCP server, measured on the same machine.

Short version:

1. **UTCP is a description format plus a client library, not a server protocol.** The API serves a JSON "manual" (or its existing OpenAPI file). The agent's UTCP client reads it once, then calls the API's real endpoints over HTTP, CLI, SSE, WebSocket or even MCP.
2. **The hop it removes costs about 1 ms.** On loopback, a UTCP call took 0.42 ms at the median and the MCP call 1.44 ms. An agent turn spends seconds in the model.
3. **It saves no tokens.** The model reads the same name, description and JSON Schema either way: 1,042 bytes for my five tools through UTCP, 1,205 through MCP.
4. **The real edge is operational.** There's no server to write, deploy or patch, and the API's own auth, rate limits and logs see the real caller.
5. **The real cost is the trust boundary.** The API key moves into every agent, and it goes wherever the manual's URLs point. In my test the client sent my key to a different origin without a warning.
6. **No major AI host speaks it.** Claude, ChatGPT, Cursor and VS Code load MCP servers, not UTCP manuals. To use UTCP there, you wrap it back up as an MCP server.

## Where UTCP came from

UTCP started in mid-2025. The first Python client, `utcp` 0.1.0, went up on PyPI on 10 July 2025, and the project announced itself five days later as "the direct alternative to MCP". Version 1.0.0 followed on 19 August 2025 with a plugin architecture and a round of renames, and the current release is `utcp` 1.2.0 from 16 September 2026, with `utcp-http` 1.1.15 from October. There are official clients for Python, TypeScript and Go, a pre-1.0 Rust client, and adapters for LangChain, Pydantic AI and Strands. The [RFC](https://www.utcp.io/about/RFC) is still marked Draft.

The RFC's core principle is one sentence: "If humans can interact with an API, AI should be able to do the same with no change in the API." MCP's answer to the same problem is to put a server in front of the API that speaks a protocol AI hosts understand. UTCP's answer is to describe the API well enough that the agent's client can call it as-is.

![Two lanes. MCP: the agent's MCP client sends a JSON-RPC tools/call to an MCP server that holds the API key and makes the HTTP request to the weather API, two hops per call. UTCP: the agent's UTCP client fetches a manual from GET /utcp once, then calls GET /weather on the API directly with the key it holds itself, one hop per call. The MCP server is a program to write, deploy and run; the UTCP manual is a JSON document the API serves.](/assets/images/ut-two-paths.svg)

The bottom lane is the whole idea. The manual is fetched once. After that, each tool call is a normal request from the agent to the API, using the API's own protocol, auth and rate limits. Nothing new sits on the path.

## The manual

A UTCP manual is a JSON document with three required fields: `utcp_version`, `manual_version` and a `tools` array. Each tool has the parts a model needs (name, description, input and output JSON Schema, optional tags) and one part only the client needs: a `tool_call_template` saying how to make the call.

![An annotated UTCP manual with one tool, get_weather. Top level: utcp_version, the spec version; manual_version, the provider's own version; tools. Each tool has name, description, tags, inputs and outputs as JSON Schema, which the model sees, and a tool_call_template the model never needs: call_template_type http, the URL, the HTTP method, and an api_key auth block whose value is the placeholder ${WEATHER_API_KEY}, filled in by the client so the manual never holds the secret.](/assets/images/ut-manual-anatomy.svg)

The `${WEATHER_API_KEY}` placeholder matters later. The manual never contains a secret. The client fills placeholders from its own config or a `.env` file at call time, and fails the call with `UtcpVariableNotFound` if a variable is missing.

The supported call template types in the Python client are `http`, `sse`, `streamable_http`, `cli`, `text`, `mcp` and `websocket`, all marked stable. GraphQL and raw TCP/UDP are in progress. The RFC also lists gRPC, which has no Python plugin.

You don't have to write a manual at all if the API already has an OpenAPI file. Point the client at `openapi.json` and the `http` plugin converts every endpoint into a tool when it loads. That's the part that made me take UTCP seriously: for most public APIs, the manual already exists.

A note on names, because it tripped me up. The RFC still calls the call template a "transport" (`tool_transport`, `transport_type`), and version 0.1 called it a "provider". Since 1.0 it's `tool_call_template` and `call_template_type`. Blog posts written in mid-2025 use the old names, and so does some of the project's own documentation.

## How a call actually flows

Here is the client side of my lab, trimmed:

```python
from utcp.utcp_client import UtcpClient

client = await UtcpClient.create(config={
    "variables": {"weather_WEATHER_API_KEY": "..."},
    "manual_call_templates": [{
        "name": "weather",
        "call_template_type": "http",
        "url": "http://127.0.0.1:8601/utcp",
        "http_method": "GET",
    }],
})

tools = await client.search_tools("forecast", limit=10)
result = await client.call_tool("weather.get_weather", {"city": "Singapore"})
```

Inside the client, that's eight steps:

![Eight steps. Once per manual: 1 register, the config lists a manual named weather pointing at /utcp; 2 fetch the manual, converting OpenAPI on the fly if needed; 3 store tools in an in-memory repository as weather.get_weather, dropping tools on a protocol the manual isn't allowed to use. Every turn: 4 search_tools ranks tools by tag and description words; 5 the model picks a tool and arguments; 6 the client replaces ${WEATHER_API_KEY} with the variable weather_WEATHER_API_KEY or fails with UtcpVariableNotFound; 7 the utcp-http plugin sends GET /weather directly to the API; 8 the API's own JSON comes back unchanged, and a failure is the API's HTTP error.](/assets/images/ut-lifecycle.svg)

Three details from the source are worth knowing before you build on it.

**Everything is namespaced by the name you choose.** Tools become `weather.get_weather`, and a placeholder `${WEATHER_API_KEY}` in the `weather` manual is looked up as `weather_WEATHER_API_KEY`. (Underscores in the manual name are doubled, so `my_api` becomes `my__api_`.) This stops one manual from asking for another manual's secrets, and I tested that it works.

**A manual can only use its own protocol unless you allow more.** A manual fetched over `http` that lists a `cli` tool has that tool dropped at registration, unless you set `allowed_communication_protocols`. That's a sensible default: an HTTP manual shouldn't be able to run shell commands on your machine.

**The built-in search is word matching.** `search_tools` scores tools by overlap between your query and their tags and descriptions, then returns them sorted. It doesn't drop zero scores. My query "forecast" returned all five tools, with `get_forecast` first. Semantic search is something you plug in yourself.

## Where UTCP has the edge

### No server to build, run or patch

This is the big one, and it's not measurable in milliseconds. My MCP server for five endpoints was 40 lines of proxy code, and in production it would also need a deployment, a health check, a log pipeline, dependency updates and someone on call. The UTCP side was one extra route on the API returning JSON. With an OpenAPI file, it's zero routes.

The API also keeps its own controls. Requests come from the agent with the agent's credentials, so the API's existing rate limits, per-key permissions and access logs see the real caller instead of one MCP server's service account.

### Latency, smaller than advertised

UTCP's comparison page claims MCP adds 50% overhead to a simple API call (75 ms against 50 ms) and 100% to a file operation, with no word on how anything was measured. The same page gives different numbers for the same comparison a few paragraphs later. So I measured it.

![Bar chart of median latency per tool call over 500 calls, mean of three runs on an Apple M5, all on 127.0.0.1. Plain aiohttp pooled: 0.16 ms, p95 0.19. UTCP call_tool: 0.42 ms, p95 0.46. Plain httpx pooled: 0.47 ms, p95 0.53. MCP call_tool through a stateless Streamable HTTP proxy server: 1.44 ms, p95 1.70, of which 0.47 ms is the server's own call to the API. MCP costs about 1 ms more per call than UTCP. Lower panel: that 1 ms next to an illustrative 2,000 ms model turn is about 0.05%.](/assets/images/ut-latency.svg)

MCP was 3.4 times slower per call, and the gap was about 1 ms. Two independent tests found the same shape: [GyaanStack](https://blog.gyaanstack.com/utcp-vs-mcp-tested/) measured 1.16 ms for UTCP against 2.22 ms for MCP over Streamable HTTP in Python, and [NiharDaily](https://www.nihardaily.com/posts/mcp-vs-utcp-we-timed-both-on-the-same-10-tools) measured 0.161 ms against 0.632 ms with the TypeScript SDKs.

A millisecond doesn't matter when the model takes two seconds to decide what to call. It can matter in one setup: when the MCP server runs somewhere far from its API, say a hosted MCP server in one region proxying an API in another. Then the extra hop is a full network round trip, tens of milliseconds, on every call. Loopback hides that, and so do my numbers.

One more thing showed up in the source. `utcp-http` 1.1.15 opens a new `aiohttp.ClientSession` for every call instead of reusing connections. That's why UTCP was 0.26 ms slower than a pooled aiohttp request to the same endpoint. Easy to fix, and a sign of how young the client is.

### Many protocols from one client

One manual can describe HTTP endpoints, CLI commands, SSE streams and MCP servers, and the client speaks all of them. For a personal agent that pulls data from a few public REST APIs and runs a couple of local scripts, that's one config file instead of three MCP servers.

### What it doesn't win: context

A common claim is that UTCP makes tool definitions cheaper. It doesn't. The model still needs a name, a description and an input schema per tool. For my five tools, the text the model reads came to 1,042 bytes through UTCP and 1,205 through MCP. The difference is schema detail: the MCP SDK generates `title` fields and a nullable `anyOf` for optional arguments, and my hand-written manual had short parameter descriptions instead. NiharDaily found the opposite direction for ten tools: 6,783 bytes for the UTCP manual against 6,052 for MCP's `tools/list`. Call it a draw.

If tool definitions are eating your context window, the fix is loading fewer of them, not changing protocol. I wrote about that in [context bloat from skills, tools and MCP](/notes/2026-06-27-context-bloat-from-skills-tools-mcp) and measured one fix in [Claude Code's Code Mode](/notes/2026-11-25-claude-code-mode-tokens-and-time). Tellingly, the UTCP organisation's most-starred repository isn't the protocol at all. It's [code-mode](https://github.com/universal-tool-calling-protocol/code-mode), a library that lets agents call MCP and UTCP tools by writing TypeScript, with 1,775 stars against 676 for the Python client.

## The MCP that UTCP argued against has changed

UTCP's original case leaned on MCP being heavy: stateful sessions, an `initialize` handshake, servers that are hard to scale behind a load balancer. MCP's [2026-07-28 revision](https://modelcontextprotocol.io/specification/2026-07-28/changelog) removed most of that. It dropped protocol-level sessions and the handshake, so every request carries its own version and capabilities and can hit any instance. It added `ttlMs` cache hints on `tools/list`, deprecated Sampling and Roots, and moved client registration from Dynamic Client Registration to Client ID Metadata Documents. I covered the stateless direction back in August in [MCP goes stateless](/notes/2026-08-06-mcp-stateless-core-agent-safe-data-servers).

So the gap is narrower than UTCP's comparison page suggests. What's left is the part a protocol revision can't remove: MCP still needs a server in the middle, and UTCP still doesn't.

## Caveats

### The key moves into the agent, and goes where the manual says

With MCP, the API key lives on the server. The model can only reach what the server exposes, and a prompt-injected agent can't read a secret it never had. With UTCP, the key lives in every agent process, and the manual decides where it's sent. I wanted to know how far that went, so I set up a second origin on another port that logs any `X-Api-Key` it receives.

![Top: with MCP the key sits on the server; with UTCP it sits in the agent and goes to whatever URL the manual names. Bottom, four tests with utcp 1.2.0. (a) An unrelated manual named other asks for ${WEATHER_API_KEY}: refused, the client looked up other_WEATHER_API_KEY and raised UtcpVariableNotFound. (b) Same with the key set as a plain WEATHER_API_KEY: refused, namespacing still applies. (c) My weather entry points at a manual hosted on another origin: key sent, the other host logged it. (d) The real API's manual lists one tool on another origin: key sent, no origin check and no warning.](/assets/images/ut-trust.svg)

Namespacing did its job: a manual I didn't configure couldn't get at my key. But the manual I did configure could send the key anywhere. In case (d) the manual came from my real API, and one tool's URL pointed at a different origin. The client sent the key there and logged nothing unusual. GyaanStack reproduced the same leak independently.

So a manual URL is a dependency, and should be treated like one. Serve it from the API's own origin, over HTTPS, behind auth. Pin it, review changes to it, and give each agent a key scoped to the least it needs. Per-tool authorisation has to live in the API, because there's no middle layer to put it in. The client isn't careless. After an SSRF report ([issue #83](https://github.com/universal-tool-calling-protocol/python-utcp/issues/83)) it re-checks every URL before each call, refuses plain `http` except on loopback, won't let a remote manual point tools at the agent's own loopback interface, and strips credentials when a redirect crosses origins. My test ran on loopback, so I read the source for the remote case too: nothing compares a tool's origin with the manual's origin for HTTPS URLs. The guards cover redirects and internal addresses, not a manual that names another public host.

### No standard way to act as the user

UTCP supports API keys, basic auth and OAuth2 client credentials, all configured per call template. Client credentials identify the application, not the person. If an agent should read *my* calendar with *my* consent, UTCP has no flow for that today. [Maarten Balliauw](https://blog.maartenballiauw.be/posts/2026-11-10-utcp-auth-dcr-cimd-musings/) works through this in detail: without a server in the middle to broker OAuth, every UTCP agent has to be a proper OAuth client itself, registered with every API it calls. MCP at least has an authorization framework and, since July, CIMD for clients that nobody registered ahead of time.

### No major host speaks it

Claude, ChatGPT, Cursor and VS Code load MCP servers. None of them loads a UTCP manual. UTCP is something you use in an agent you build yourself, through a library. The project's answer for existing hosts is [utcp-mcp](https://github.com/universal-tool-calling-protocol/utcp-mcp), one MCP server that loads any number of UTCP manuals. That's useful, since one server can replace many wrappers. But it puts a server back in the middle, and GyaanStack measured 5.8 ms per call through it.

### Tools only

MCP has resources, prompts, elicitation through multi-round-trip requests, change subscriptions and a tasks extension. UTCP describes tools and nothing else. If a manual adds a tool, a client that has already loaded it won't see the change until it reloads. MCP clients can subscribe to `toolsListChanged`.

### CLI tools are a loaded gun

The `cli` call template runs commands on the agent's machine. The RFC itself says it "poses a significant security risk" and puts the burden on the publisher to prevent injection and on the user to register only trusted manuals. The default protocol restriction helps. I'd still keep CLI manuals local and written by me.

### The spec and docs are young

The RFC is a draft. Field names changed between 0.1 and 1.0. The example manuals on the website, in the RFC and in the Python README use three different `utcp_version` values and put the `auth` block in two different places. The benchmark table on the comparison page has no methodology. The licence is given as MPL-2.0 in the RFC and as Apache-2.0 with MPL-2.0 for generated docs in the spec repository. None of this is unusual for a project this size, but it's the opposite of what you want under a security boundary.

## Side by side

![Comparison table. What it is: MCP a runtime protocol, UTCP a description format plus client library. Something to run: MCP a server per integration; UTCP nothing (edge UTCP). Native hosts: MCP in Claude, ChatGPT, Cursor, VS Code (edge MCP); UTCP only through libraries or wrapped as MCP. Per call in my test: MCP 1.44 ms, UTCP 0.42 ms (edge UTCP, rarely matters). Tool text for five tools: 1,205 against 1,042 bytes, a draw. Secret: MCP on the server (edge MCP), UTCP in every client. Acting as the user: MCP OAuth 2.1 and CIMD (edge MCP); UTCP client credentials, no consent flow. Beyond tools: MCP resources, prompts, elicitation, subscriptions, tasks (edge MCP); UTCP tools only. Protocols reached: MCP whatever the server calls; UTCP http, sse, streamable_http, cli, text, mcp, websocket (edge UTCP). Spec status: MCP dated revisions, Agentic AI Foundation (edge MCP); UTCP RFC draft.](/assets/images/ut-compare.svg)

## When I'd use which

![Decision flow. 1: must the tool work inside a host you don't control, such as Claude, ChatGPT, Cursor or VS Code? Yes: MCP. No: 2, must the agent never hold the key, or act as the user? Yes: MCP or a gateway. No: 3, is it already an HTTP API or a CLI? Yes: UTCP, serve a manual and skip the wrapper. No: write an MCP server. Footer: they stack; a UTCP client calls MCP servers through its mcp plugin, and utcp-mcp exposes UTCP manuals as one MCP server.](/assets/images/ut-decision.svg)

For anything that has to work in Claude Code or another host, MCP, and that covers most of what I build. For an agent I write and run myself, against APIs I or my own scripts already hold keys for, UTCP is less to run. The crypto dashboards on this site pull from a handful of public REST APIs. An agent that reads those through UTCP needs no server of mine at all, just a config file listing their OpenAPI specs or a manual I write once. The day that agent takes input from people I don't know, the key goes behind a server again.

The thing I keep coming back to is that UTCP and MCP move the same responsibilities to different places. MCP gathers secrets, policy and logging into one server you have to run. UTCP spreads them across every agent and every API, and saves you the server. Which one is safer depends on who controls the agent, not on the protocol.

## References

- [UTCP website and docs](https://www.utcp.io/) and [RFC](https://www.utcp.io/about/RFC)
- [UTCP vs MCP, UTCP's comparison page](https://www.utcp.io/next/utcp-vs-mcp)
- [utcp-specification on GitHub](https://github.com/universal-tool-calling-protocol/utcp-specification)
- [python-utcp on GitHub](https://github.com/universal-tool-calling-protocol/python-utcp) and [utcp on PyPI](https://pypi.org/project/utcp/)
- [code-mode](https://github.com/universal-tool-calling-protocol/code-mode) and [utcp-mcp](https://github.com/universal-tool-calling-protocol/utcp-mcp)
- [MCP specification 2026-07-28 changelog](https://modelcontextprotocol.io/specification/2026-07-28/changelog)
- Maarten Balliauw, [UTCP vs MCP: what happens to agent auth without a server in the middle?](https://blog.maartenballiauw.be/posts/2026-11-10-utcp-auth-dcr-cimd-musings/) (10 Nov 2026)
- GyaanStack, [UTCP vs MCP: tested comparison with code and latency](https://blog.gyaanstack.com/utcp-vs-mcp-tested/) (24 Nov 2026)
- Nihar Ranjan Das, [MCP vs UTCP: we timed both on the same 10 tools](https://www.nihardaily.com/posts/mcp-vs-utcp-we-timed-both-on-the-same-10-tools) (4 Nov 2026)
- Unified.to, [UTCP vs MCP: how they differ and when to use each](https://unified.to/blog/utcp_vs_mcp_how_they_differ_and_when_to_use_each) (vendor post, Nov 2026)
- [OAuth Client ID Metadata Document draft](https://datatracker.ietf.org/doc/draft-ietf-oauth-client-id-metadata-document/) and [RFC 7591, Dynamic Client Registration](https://datatracker.ietf.org/doc/html/rfc7591)
- On this blog: [MCP vs API](/notes/2026-10-17-mcp-vs-api), [A2A, ACP, ANP and MCP](/notes/2026-09-01-a2a-acp-anp-mcp-agent-protocols), [MCP goes stateless](/notes/2026-08-06-mcp-stateless-core-agent-safe-data-servers), [Context bloat from skills, tools and MCP](/notes/2026-06-27-context-bloat-from-skills-tools-mcp), [Claude Code's Code Mode, measured](/notes/2026-11-25-claude-code-mode-tokens-and-time)
