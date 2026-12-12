---
title: "The Future of Application Design: Why Every App Needs an Agent Interface"
date: 2026-06-21
tags: [application-design, ai-agents, dual-flow, mcp, a2a-protocol, agent-experience, api-first, future-of-software, ax-design]
summary: "Applications are evolving from human-only interfaces to dual-flow architectures. The human flow (UI, forms, visual) optimizes for human cognition. The agent flow (API, CLI, MCP, structured data) optimizes for machine consumption. Every app will need an agent interface — the question is when, not if."
---

For 40 years, apps were built for humans. Buttons, forms, menus, visual layouts. Mouse clicks, touch gestures, keyboard input.

That's changing. Agents don't need buttons. They need APIs, CLIs, MCP servers, structured data.

The result is dual-flow architecture: apps that serve both humans and agents at the same time.

## The Four Eras of Application Design

```
Era 1: Terminal (1970s-1980s)
  Input: CLI commands
  Consumer: Human (expert)

Era 2: GUI (1980s-2000s)
  Input: Mouse, keyboard, forms
  Consumer: Human (general)

Era 3: Web/Mobile (2000s-2020s)
  Input: Touch, gestures, voice
  Consumer: Human (ubiquitous)

Era 4: Dual-Flow (2020s-future)
  Input: Visual UI + API/CLI/MCP
  Consumer: Human + Agent
```

We're in Era 4. The question isn't whether your app needs an agent interface — it's how soon you can build one.

## UX vs AX: The New Design Paradigm

UX (User Experience) optimized interfaces for human cognition. AX (Agent Experience) optimizes for agent cognition.

| Aspect | UX (Human) | AX (Agent) |
|--------|-----------|------------|
| Input | Visual, tactile | Programmatic, structured |
| Output | Visual feedback | Data, status codes |
| Error handling | Friendly messages | Error codes, retries |
| Navigation | Menus, breadcrumbs | API discovery, schemas |
| Latency tolerance | 2-3 seconds | Seconds per call are fine; the number of round trips is what adds up |
| State management | Sessions, cookies | Stateless, token-based |

Anthropic put it well: "Think about how much effort goes into human-computer interfaces (HCI), and plan to invest just as much effort in creating good agent-computer interfaces (ACI)."

## The Two Flows

Every app will have two flows:

**Human Flow (Visual)**:
- Buttons, forms, menus
- Visual feedback (icons, colors, animations)
- Emotional design (delight, trust)
- Error messages in natural language
- Onboarding, tutorials, help text

**Agent Flow (Programmatic)**:
- API endpoints, CLI commands
- Structured data (JSON, YAML)
- MCP server (tools, resources, prompts)
- Error codes, structured error responses
- Schema documentation, OpenAPI specs

Both flows share the same backend: business logic, data models, authentication, rate limiting.

![Two front doors, one core. The human flow, for a person, exposes buttons, forms and menus, returns visual feedback through icons, colours and animations, reports errors as messages in natural language, and is found through onboarding, tutorials and help text. The agent flow exposes API endpoints, CLI commands and an MCP server with tools, resources and prompts, returns structured data (JSON, YAML) and status codes, reports errors as error codes and structured error responses the agent can retry on, and is found through schemas, OpenAPI specs and an A2A Agent Card. Both call one shared core written once: business logic, data models, authentication, rate limiting.](/assets/images/dfl-two-flows-one-core.svg)

## The Agent-to-Agent Market

The bigger shift isn't just human-to-app. It's agent-to-agent.

```
Agent A (Research) ←──A2A──→ Agent B (Writing)
     │                              │
     ├──MCP──→ App X (Database)     ├──MCP──→ App Y (CMS)
     │                              │
     └──API──→ App Z (Analytics)    └──API──→ App W (SEO)
```

Apps become "agent-ready" by exposing MCP servers, A2A Agent Cards, REST/GraphQL APIs, and webhooks.

Apps that don't provide agent interfaces won't show up for agents. Agent-native apps will capture the agent market.

## What's Already Working

The status column is my own judgment of how far each agent flow has come.

| Application | Human Flow | Agent Flow | Status |
|-------------|-----------|------------|--------|
| Stripe | Dashboard UI | REST API, MCP | Mature |
| GitHub | Web UI | CLI, API, MCP | Mature |
| Notion | Visual editor | API, MCP | Mature |
| Linear | Web app | API, MCP | Growing |
| Slack | Chat UI | API, MCP, Bolt | Growing |
| Figma | Design tool | API, MCP | Growing |

The pattern: all successful agent-ready apps provide REST API, MCP server, webhook support, CLI, and OpenAPI specs.

## E-Commerce: A Case Study

The classic e-commerce flow shows the difference well.

**Human Flow**:
1. Browse homepage → click categories
2. Type in search bar → use filters
3. Read descriptions → view images → compare
4. Click "Add to Cart"
5. Fill forms → enter payment info
6. Wait for email → track manually

**Agent Flow**:
1. Query Agent Card registry → match capabilities
2. API call with structured query params
3. Parse JSON specs → compare prices programmatically
4. `POST /cart/items` with product ID
5. `POST /checkout` with payment token
6. Webhook notifications → status polling

![Same purchase, two paths, in six stages. 1 Find: browse homepage, click categories, versus query Agent Card registry, match capabilities. 2 Search: type in search bar, use filters, versus API call with structured query params. 3 Compare: read descriptions, view images, versus parse JSON specs, compare prices in code. 4 Add to cart: click Add to Cart versus POST /cart/items with product ID. 5 Pay: fill forms, enter payment info, versus POST /checkout with payment token. 6 Follow up: wait for email, track manually, versus webhook notifications, status polling. Both paths end in the same backend: catalogue, cart, checkout, order status. Illustrative; endpoint paths are examples.](/assets/images/dfl-checkout-two-paths.svg)

Same backend. Different interfaces.

## The Coffee Example: How Search Changes in the Agent Era

Here's something everyone understands: getting coffee.

**Today (Human Flow)**:
1. Open your favorite coffee app (Starbucks, Dunkin', etc.)
2. Browse the menu — scroll through images, read descriptions
3. Check if there's a promotion pushed to you
4. Select your drink, customize options
5. Choose pickup location — scroll through a list, check distances
6. Pay with saved payment method
7. Wait for the notification that it's ready
8. Walk to the store, pick it up

You chose the coffee store based on the app installed on your mobile or a promotion pushed by the platform. The platform decided what you see.

**Agent Era (Agent Flow)**:
You prompt: *"Get me my usual latte with less sugar. I'll pick it up in 1 hour near my office."*

One sentence launches a multi-agent workflow:

```
Your Agent
  │
  ├──→ Location Agent: "Where is my office?"
  │     └── Returns: lat/lng, address, timezone
  │
  ├──→ Search Agent: "What coffee stores are within 500m of office?"
  │     ├── Queries Starbucks Agent Card (A2A)
  │     ├── Queries Dunkin' Agent Card (A2A)
  │     ├── Queries local cafe Agent Cards (MCP)
  │     └── Returns: ranked list with distance, ratings, availability
  │
  ├──→ Availability Agent: "Which stores have my latte ready in 1 hour?"
  │     ├── Checks Starbucks inventory API
  │     ├── Checks Dunkin' inventory API
  │     ├── Checks order queue capacity
  │     └── Returns: 2 stores can fulfill, estimated ready time
  │
  ├──→ Promotion Agent: "Are there any deals at these stores?"
  │     ├── Checks Starbucks promotions API
  │     ├── Checks Dunkin' promotions API
  │     └── Returns: "Dunkin' has 20% off lattes today"
  │
  └──→ Decision Agent: "Best option is Dunkin' — 200m away, latte ready in 45 min, 20% off"
        │
        ├──→ Order Agent: Places order via Dunkin' MCP
        │     POST /api/v1/orders
        │     {"drink": "latte", "sugar": "less", "pickup_time": "13:30"}
        │
        ├──→ Payment Agent: Pays via Stripe MCP
        │     POST /api/v1/payments
        │     {"amount": 3.99, "currency": "usd", "token": "pm_xxx"}
        │
        └──→ Notification Agent: "Your latte will be ready at 1:30 PM at Dunkin' on Main St"
```

**What changed**:
- You didn't open an app. You issued a command.
- You didn't browse menus. Agents compared structured data.
- You didn't choose the store. Agents optimized for distance, availability, and price.
- You didn't enter payment info. Agents handled it programmatically.
- The promotion found you. You didn't find it.

**The platform's role shifts** from "push promotions to humans" to "expose capabilities to agents." Dunkin' gets the order because their Agent Card is discoverable, their API is fast, and their promotion is agent-accessible. Not because their app looks nicer.

**The business impact**:
- Agent-originated orders could become a large share of revenue within five years (my guess, not a published forecast)
- Stores without agent interfaces lose orders to competitors who have them
- "Agent SEO" (AISO) becomes as important as traditional SEO
- The cheapest latte doesn't win — the most discoverable one does

Humans still browse and impulse-buy through visual UIs. Agents optimize and execute through programmatic interfaces. Both flows coexist. Both drive revenue.

## The Agent Identity Problem

There's a problem in the coffee example: your agent just sent money to Dunkin's agent. How does Dunkin's agent know your agent is real? How do you know Dunkin's agent isn't a phishing scam?

I wrote about this in [Your AI Agent Needs a Passport](/notes/2026-06-09-crypto-agent-identity-blockchain-anchored). In the agent-to-agent market, trust is everything.

**The scenario**:
```
Your Agent → Dunkin' Agent: "Place order for latte, charge $3.99 to my card"

Dunkin' Agent thinks:
  - Is this agent authorized to spend this human's money?
  - Is the human behind this agent who they claim to be?
  - If this order fails, who do I hold accountable?
  - Has this agent's credentials been revoked?
```

Without a verifiable identity layer, agent-to-agent commerce stays limited to sandboxed environments and pre-vetted partners.

**The solution**: Blockchain-anchored agent identity.

```
Your Agent
  │
  ├── Holds DID (did:sol:xyz123)
  │     └── Anchored on-chain, cryptographically verifiable
  │
  ├── Has attestation from your bank
  │     └── "This agent is authorized to spend up to $50/day"
  │
  └── Presents verifiable credentials to Dunkin' Agent
        └── Dunkin' Agent verifies on-chain → approves order
```

**What agent identity enables**:
- **Verifiable ownership**: Dunkin' knows your agent belongs to a real person
- **Scoped permissions**: Your agent can spend $50/day, not unlimited
- **Revocation**: If your agent is compromised, revoke its identity instantly
- **Reputation**: Your agent builds a track record of successful orders
- **Accountability**: If something goes wrong, there's a trail

I go deeper on this in [Why Blockchain Identity is the Missing Layer for Agentic Commerce](/notes/2026-06-09-crypto-agent-identity-blockchain-anchored) — the cryptographic primitives, the identity standards (SAID, SAS, IETF AIR), and why blockchain is the right foundation for agent trust.

## The Discovery Problem

There's no "Google for agents" yet. Agents currently discover tools through:
1. Hardcoded configurations (MCP config files)
2. Manual installation (agent skill marketplaces)
3. Word-of-mouth (developer communities)
4. Documentation scraping (fragile)

The A2A protocol defines Agent Cards as the discovery mechanism — JSON manifests at `/.well-known/agent-card.json` that declare capabilities, authentication requirements, and examples.

**Discovery = Revenue**: If agents can't find your application, your application doesn't exist to them.

## Design Principles for Dual-Flow Apps

1. **Agent-First, Human-Second**: Design the agent interface first, then add human UI on top
2. **Structured Over Visual**: Agents consume JSON, not HTML
3. **Discoverable Over Memorable**: Agents discover capabilities, humans memorize paths
4. **Stateless Over Stateful**: Agents prefer token auth, not sessions
5. **Composable Over Monolithic**: Agents chain small tools, humans use large apps

## The Timeline

**Short-term (1-2 years)**:
- Every SaaS needs an API (if not already)
- MCP servers become standard for developer tools
- API documentation quality becomes a competitive advantage

**Medium-term (3-5 years)**:
- Agent interfaces become as important as human interfaces
- "Agent-ready" becomes a product requirement
- New apps designed agent-first

**Long-term (5-10 years)**:
- Agent-to-agent market exceeds human-to-app market
- Human UI becomes a "presentation layer" over agent-native logic
- New application categories emerge

## The Bottom Line

The SaaS market was built for humans. The emerging agent-to-agent market will be built for agents.

Companies that build agent-native interfaces now will capture the agent market before competitors recognize the shift. First-mover advantage is real.

Your app needs an agent interface. Build it.

---

## References

- [Anthropic: Building Effective Agents](https://www.anthropic.com/research/building-effective-agents) — Agent-Computer Interface (ACI) concept
- [A2A Protocol Specification](https://a2a-protocol.org/latest/specification/) — Agent-to-agent communication standard
- [Model Context Protocol](https://modelcontextprotocol.io/introduction) — Standardized agent-tool integration
- [Your AI Agent Needs a Passport](https://inotives.github.io/notes/2026-06-09-crypto-agent-identity-blockchain-anchored) — Blockchain-anchored agent identity for agentic commerce
