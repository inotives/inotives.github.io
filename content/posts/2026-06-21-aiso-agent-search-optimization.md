---
title: "AISO: The New SEO for the Agent Era"
date: 2026-06-21
tags: [aiso, agent-seo, agent-discovery, mcp, a2a-protocol, agent-market, api-first, developer-tools]
summary: "SEO made websites discoverable by Google. AISO makes applications discoverable by AI agents. The A2A market is in the land grab phase — the first companies to master AISO will capture the agent economy. Here's how it works and how to implement it."
---

Remember when SEO was optional? When you could build a great product and just hope people found it?

That's where we are with AISO (Agent Search Optimization). The difference: the "search engine" isn't indexing pages. It's choosing which tools to use, which services to call, and which companies to pay.

## What is AISO?

AISO makes your application discoverable, understandable, and usable by AI agents.

**SEO**: Optimize for Google's crawlers → rank higher in search results → humans click your link → revenue.

**AISO**: Optimize for agent discovery → rank higher in Agent Card registries → agents connect to your MCP server → revenue.

SEO optimizes for a search algorithm that indexes web pages. AISO optimizes for agents that consume structured capabilities.

![Two rows of four steps. SEO, for human search: 1 Index, a crawler fetches and indexes HTML pages; 2 Rank, by keywords, backlinks and page authority; 3 Choose, a person scans the results and clicks a link; 4 Convert, visit, sign-up, monthly plan. AISO, for agent discovery: 1 Find, the agent queries a registry or fetches an Agent Card; 2 Match, skills, tags and schemas against its task; 3 Connect, it opens the MCP server with no click and no visit; 4 Call, tool calls priced per call times volume. SEO is read by a crawler and then a human; AISO by an agent end to end. Illustrative.](/assets/images/aso-two-funnels.svg)

## The AISO Funnel

```
DISCOVERY → EVALUATION → INTEGRATION → USAGE → EXPANSION
    │           │            │            │          │
    │           │            │            │          └── More API calls
    │           │            │            └── Agent uses tool regularly
    │           │            └── Agent installs MCP server
    │           └── Agent reads Agent Card, checks capabilities
    └── Agent finds Agent Card in registry/search
```

Compare this to the traditional sales funnel:

```
AWARENESS → INTEREST → DECISION → ACTION → LOYALTY
    │          │          │          │         │
    │          │          │          │         └── Repeat purchase
    │          │          │          └── Purchase
    │          │          └── Compare options
    │          └── Read reviews
    └── See ad
```

Same structure. Different consumer. Different optimization strategy.

## AISO vs SEO: The Key Differences

| Aspect | SEO | AISO |
|--------|-----|------|
| **Consumer** | Google search algorithm | AI agents |
| **Discovery mechanism** | Web crawlers, indexing | Agent Cards, MCP registries |
| **Content format** | HTML pages, blog posts | JSON Agent Cards, OpenAPI specs |
| **Optimization target** | Keywords, backlinks | Capabilities, schemas, examples |
| **Ranking signal** | Page authority, relevance | Capability match, reliability |
| **Conversion path** | Click → page → action | Discover → evaluate → connect → use |
| **Competition** | Millions of websites | Thousands of MCP servers |

The "discovery mechanism" row covers more than one file. An agent can read four things at known addresses without ever rendering a page:

![Four discovery surfaces from finding a service to using it. 1 llms.txt at /llms.txt: Markdown with an H1 name, a short summary and lists of links to docs, read by LLMs reading the site's documentation; proposed September 2024. 2 MCP Registry at registry.modelcontextprotocol.io: self-reported metadata about public MCP servers, read by sub-registries and MCP clients; in preview since 8 September 2025. 3 A2A Agent Card at /.well-known/agent-card.json: JSON with name, description, skills (id, tags, examples) and securitySchemes, read by A2A client agents picking who to delegate to; A2A spec section 8.2. 4 MCP tools/list on a connected server: each tool's name, description and inputSchema, read by the model choosing which tool to call. The first three are read before connecting, the fourth after. Sources: llmstxt.org, MCP Registry preview announcement, A2A specification, MCP specification.](/assets/images/aso-where-agents-look.svg)

## How AISO Works: A Real Example

Say an agent needs to process payments. Here's what happens:

```
Agent needs to process payments
  → Queries Agent Registry for "payment processing"
  → Finds: Agent Cards from three payment providers
  → Matches capabilities to requirements
  → Evaluates: pricing, reliability, features
  → Selects: the best fit
  → Connects via MCP server
  → Starts processing payments
  → Agent uses tool regularly → revenue
```

The agent queries a registry, matches capabilities, and connects. It doesn't browse websites. It doesn't read blog posts.

If your Agent Card isn't in that registry, you don't exist.

## Agent Card Optimization: Your New Landing Page

The Agent Card is your application's "homepage" for agents. Treat it like a landing page for humans.

**Bad Agent Card**:
```json
{
  "name": "pay",
  "description": "handles payments",
  "skills": []
}
```

This is the agent equivalent of a homepage that says "We do stuff." No agent will connect to this.

**Good Agent Card** (an illustrative provider, with fields named as in the A2A specification):
```json
{
  "name": "Acme Payments Agent",
  "description": "Process card payments, manage subscriptions, handle refunds, and create invoices. Supports 135+ currencies and PCI DSS Level 1 compliance.",
  "url": "https://agents.acme-pay.example/a2a",
  "version": "1.0.0",
  "defaultInputModes": ["application/json"],
  "defaultOutputModes": ["application/json"],
  "skills": [
    {
      "id": "process-payment",
      "name": "Process Payment",
      "description": "Charge a card for a given amount with optional metadata. Returns payment status, charge ID, and receipt URL.",
      "tags": ["payment", "billing", "charge", "credit-card", "transaction"],
      "examples": [
        "Charge $29.99 in USD for order #12345",
        "Refund charge ch_3N2x8e in full"
      ]
    }
  ],
  "securitySchemes": {
    "oauth": {
      "type": "oauth2",
      "flows": {
        "authorizationCode": {
          "authorizationUrl": "https://auth.acme-pay.example/oauth/authorize",
          "tokenUrl": "https://auth.acme-pay.example/oauth/token",
          "scopes": { "payments:write": "Create charges and refunds" }
        }
      }
    }
  },
  "securityRequirements": [{ "oauth": ["payments:write"] }]
}
```

Skill `examples` are plain strings: sample requests an agent might send. Authentication is declared in `securitySchemes` and required through `securityRequirements`. The A2A spec has renamed fields between versions, so check the version you target.

This is the agent equivalent of a landing page with clear value proposition, feature list, pricing, and signup flow.

![An agent searches for "payment processing" and checks three illustrative Agent Cards in four steps. 1 Search reads name, description and tags. 2 Skill match reads skill description and input/output modes. 3 Trust the shape reads skill examples. 4 Connect reads the auth block, then the MCP server. Card A, rich (clear description, tagged skill, example call, OAuth declared): tagged "payment", JSON in and JSON out, sample request, connected. Card B, partial (clear description, skills with no examples): found, skill fits, loses to Card A at step 3, not chosen. Card C, "pay" ("handles payments", skills: []): nothing to match at step 1, never reaches steps 2 to 4. Pricing and reliability come last. Illustrative cards, not real registry results.](/assets/images/aso-card-filter.svg)

## MCP Server Optimization: Your New API Docs

Your MCP server is your application's "API" for agents. Optimize it for agent consumption.

**Optimization checklist**:
- **Tool descriptions**: Clear, actionable descriptions for each tool
- **Schema completeness**: Full JSON Schema for all inputs/outputs
- **Error messages**: Structured error responses (not just HTTP status codes)
- **Idempotency**: Safe to retry on failure
- **Performance**: fast, predictable responses for simple operations (I'd aim for under 100ms)
- **Rate limiting**: Clear rate limits documented
- **Versioning**: Semantic versioning for API stability

**Example: Good MCP tool description**:
```json
{
  "name": "search_products",
  "description": "Search for products by keyword, category, or price range. Returns paginated results with product details, pricing, and availability.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "query": {"type": "string", "description": "Search keywords"},
      "category": {"type": "string", "description": "Product category filter"},
      "minPrice": {"type": "number", "description": "Minimum price in cents"},
      "maxPrice": {"type": "number", "description": "Maximum price in cents"},
      "limit": {"type": "integer", "description": "Results per page (max 100)", "default": 20}
    },
    "required": ["query"]
  }
}
```

Bad documentation: "Search for stuff." No schema, no examples, no description. No agent will use this.

## Semantic Tagging: Your New Keywords

Tags are how agents discover your capabilities. They're keywords for the agent era.

**Tag taxonomy**:
```
Domain tags:
  - payment, billing, finance
  - communication, messaging, email
  - storage, database, files
  - analytics, reporting, metrics

Function tags:
  - search, query, list
  - create, add, new
  - update, modify, edit
  - delete, remove, cancel

Context tags:
  - e-commerce, saas, enterprise
  - real-time, batch, async
  - free, paid, freemium
```

**Best practices**:
1. Use common vocabulary (not invented terms)
2. Include both broad and specific tags
3. Use synonyms (charge, payment, transaction)
4. Include domain + function + context tags

## Who's Doing AISO Now

| Company | AISO Strategy | Status |
|---------|---------------|--------|
| Stripe | API + MCP server + agent toolkit + comprehensive docs | Mature |
| Twilio | API-first design + MCP server + CLI | Mature |
| GitHub | CLI + API + MCP server | Mature |
| Notion | API + MCP server + semantic search | Growing |
| Linear | API + MCP server + webhooks | Growing |
| Figma | API + MCP server + design tokens | Growing |

None of them publishes an A2A Agent Card that I could find; MCP servers and good docs are what they share.

**What they have in common**:
1. MCP servers with well-documented tools
2. Clear capability descriptions that agents can match against
3. Comprehensive documentation for agent integration
4. Reliable infrastructure with high uptime

## AISO Metrics: How to Measure Success

The targets are my own starting points, not industry benchmarks.

| Metric | What It Measures | Target |
|--------|------------------|--------|
| Discovery rate | % of agents that find your Agent Card | >50% |
| Evaluation rate | % of discoverers that read your Agent Card | >80% |
| Integration rate | % of evaluators that connect to your MCP | >60% |
| Usage rate | % of integrators that use your tools regularly | >70% |
| Success rate | % of tool calls that complete successfully | >99% |
| Response time | Average tool response time | <100ms |

## The Revenue Impact

```
Traditional SaaS:
  Human discovers app → Signs up → Pays monthly → Uses app
  Revenue: $X/user/month

Agent-to-Agent:
  Agent discovers app → Integrates via MCP → Uses app per API call
  Revenue: $Y/API call × volume

Illustrative example:
  A payments provider processes $1B in payments/year
  If 10% comes via agent integrations: $100M/year
  At a 2.9% fee: $2.9M/year in agent-originated revenue
```

## The Timeline (My Guess)

**Near-term (1-2 years)**:
- Agent Card registries emerge (GitHub-like for agents)
- MCP server directories become standard
- AISO becomes a required skill for product managers

**Medium-term (3-5 years)**:
- Agent search engines (Google for agents) launch
- AISO replaces traditional SEO as primary discovery channel
- Agent-native applications capture majority of new revenue

**Long-term (5-10 years)**:
- Agent-to-agent market exceeds human-to-app market
- AISO is taught in business schools
- "Agent-ready" becomes a product certification

## The Bottom Line

SEO made websites discoverable. AISO makes applications discoverable.

The A2A market is in the "land grab" phase. Companies that establish strong AISO now will capture agent traffic before competitors recognize the shift.

If your application doesn't have an Agent Card, it doesn't exist to agents. If your MCP server isn't documented, agents won't use it. If your tools aren't tagged, agents won't find them.

Build your Agent Card. Optimize your MCP server. Start doing AISO.

---

## References

- [A2A Protocol Specification](https://a2a-protocol.org/latest/specification/) — Agent-to-agent communication standard
- [Model Context Protocol](https://modelcontextprotocol.io/introduction) — Standardized agent-tool integration
- [MCP Servers Repository](https://github.com/modelcontextprotocol/servers) — Official MCP server implementations
- [The /llms.txt file](https://llmstxt.org/) — Proposal for a Markdown index that language models can read
- [Introducing the MCP Registry](https://blog.modelcontextprotocol.io/posts/2025-09-08-mcp-registry-preview/) — Preview launch of the official registry at registry.modelcontextprotocol.io
