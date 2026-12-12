---
title: "AXO: Agent Experience Optimization — The Design Architecture Your App Is Missing"
date: 2026-06-21
tags: [axo, agent-experience, application-design, agent-goals, workflow-design, developer-tools, agent-optimization, ux-design]
summary: "AXO (Agent Experience Optimization) goes beyond API connection. It's the full design architecture that ensures agents achieve their goals smoothly in your application. Like UX optimizes for human goals, AXO optimizes for agent goals. Here's what it means and how to implement it."
---

Most people think connecting an agent to your API is enough. Expose an endpoint, write some docs, ship it.

That's like putting a door on a building and calling it accessible. The door exists. But can someone in a wheelchair actually get through it? Can they find the right room? Can they accomplish what they came for?

AXO (Agent Experience Optimization) is the design architecture that gets agents to their goals. Not just to your API. To the actual outcome they came for.

## What is AXO?

AXO optimizes your entire application — not just the API layer — for agent goal completion.

**API connection** = "The agent can call your endpoint."
**AXO** = "The agent can achieve its goal efficiently, reliably, and repeatedly."

Three layers:

| Layer | What It Is | What It Enables |
|-------|-----------|-----------------|
| **API** | Endpoint exists | Agent can call it |
| **MCP** | Tool is discoverable | Agent can find and understand it |
| **AXO** | Full goal path is optimized | Agent can achieve its goal |

Most apps stop at layer 1 or 2. AXO is layer 3 — where the real value lives.

![Three layers drawn as rising steps. Layer 1, API: endpoint exists, agent can call it, "Can I call it?". Layer 2, MCP: tool is discoverable, agent can find and understand it, "Can I find it and know what it does?". Layer 3, AXO: full goal path is optimized, agent can achieve its goal, "Can I finish what I came for?". Most apps stop at layer 1 or layer 2.](/assets/images/axo-three-layers.svg)

## The Agent Goal Path

When an agent enters your application, it has a goal. AXO optimizes the entire path from start to finish.

```
AGENT GOAL PATH
══════════════════════════════════════════════════════════════

1. DISCOVERY
   Agent needs your capability → finds your Agent Card
   AXO: Clear Agent Card, semantic tags, registry presence

2. UNDERSTANDING
   Agent reads your docs → understands what you do
   AXO: Clear tool descriptions, complete examples, schemas

3. AUTHENTICATION
   Agent needs access → authenticates successfully
   AXO: Simple auth flow, clear error messages, token management

4. CAPABILITY MATCHING
   Agent has specific need → matches to your tools
   AXO: Granular tools, parameter flexibility, multiple approaches

5. ERROR HANDLING
   Something goes wrong → agent recovers gracefully
   AXO: Structured errors, retry guidance, fallback options

6. STATE MANAGEMENT
   Agent needs to track progress → manages state across calls
   AXO: Idempotent operations, stateless design, checkpoint support

7. COMPLETION
   Agent achieves goal → gets verifiable result
   AXO: Clear success signals, receipt/confirmation, audit trail

8. FEEDBACK
   Agent reports back → result is actionable
   AXO: Structured response, next-step suggestions, integration points
```

## A Real Example: E-Commerce Agent Flow

Here's what happens when an agent tries to buy office supplies through your e-commerce platform.

**Without AXO (just API connection)**:
```
Agent calls POST /api/orders
  → 401 Unauthorized (agent doesn't know auth flow)
  → Agent tries again with wrong token
  → 403 Forbidden (token lacks scope)
  → Agent gives up

Agent Goal: FAILED
Agent Experience: Terrible
Agent Retries: Never
```

**With AXO (full goal optimization)**:
```
Agent discovers your Agent Card
  → "E-commerce for office supplies, 500k+ products, MCP server available"

Agent authenticates
  → OAuth flow with clear scope requirements
  → Token granted: ["products:read", "orders:write"]

Agent searches for paper
  → GET /api/products?category=office&query=paper&limit=10
  → Returns: structured JSON with prices, stock, delivery estimates

Agent selects product
  → POST /api/cart {product_id: "P001", quantity: 5}
  → Returns: cart_id, total, delivery options

Agent checks delivery
  → GET /api/cart/{cart_id}/delivery?address=office
  → Returns: options with prices and ETAs

Agent places order
  → POST /api/orders {cart_id, delivery_option, payment_token}
  → Returns: order_id, confirmation, tracking_url

Agent Goal: ACHIEVED
Agent Experience: Excellent
Agent Retries: Will use again
```

Laid over the eight stages, the first run never gets past authentication. The second touches four stages and finishes.

![The eight goal-path stages with what AXO adds at each: 1 Discovery (Agent Card, semantic tags, registry listing), 2 Understanding (tool docs, examples, schemas), 3 Auth (simple auth flow, clear errors, token handling), 4 Matching (granular tools, flexible params, several routes), 5 Errors (typed errors, retry guidance, fallbacks), 6 State (idempotent calls, stateless design, checkpoints), 7 Completion (success signal, receipt, audit trail), 8 Feedback (structured reply, next steps, integrations). API connection only: stages 1 and 2 skipped, POST /api/orders returns 401, wrong token returns 403, agent gives up at stage 3, stages 4 to 8 never reached, 2 calls, 2 errors, goal failed. With AXO: stage 1 Agent Card for office supplies, 500k+ products, MCP server; stage 3 OAuth with scopes products:read and orders:write; stage 4 search paper, add 5 to cart, check delivery in 3 calls; stage 7 POST /api/orders returns order_id, confirmation and tracking_url; stages 2, 5, 6 and 8 not exercised; goal achieved.](/assets/images/axo-goal-path.svg)

## The AXO Framework

AXO has five pillars. Each one optimizes a different part of the agent's journey.

### Pillar 1: Goal Clarity

The agent must know exactly what it can achieve in your application.

**Without it**:
```json
{
  "name": "Shop API",
  "description": "Buy stuff online"
}
```
Agent thinks: "What stuff? How? What are the constraints?"

**With it**:
```json
{
  "name": "Office Supplies Agent",
  "description": "Search 500k+ office products, compare prices, check delivery, place orders. Supports bulk purchasing, recurring orders, and corporate accounts.",
  "capabilities": ["search", "compare", "order", "track"],
  "constraints": {
    "min_order": 10,
    "max_items": 500,
    "delivery_zones": ["US", "CA", "UK"]
  }
}
```
Agent thinks: "I can search, compare, order, and track. I know the constraints. I can plan accordingly."

### Pillar 2: Path Simplicity

The shortest path from goal to completion should be clear and linear.

**Without it**:
```
Search → Browse → Filter → Sort → View → Add to Cart → 
Checkout → Enter Address → Select Payment → Confirm → 
Track → ... wait, where's the confirmation?
```
Agent: "I'm lost. Where am I? What's next?"

**With it**:
```
Search → Select → Order → Confirm
 (1)      (2)      (3)      (4)
```
Agent: "Four steps. Clear progression. I can track where I am."

### Pillar 3: Error Recovery

When something fails, the agent must know exactly how to recover.

**Without it**:
```json
{"error": "Something went wrong"}
```
Agent: "What went wrong? Should I retry? Should I give up?"

**With it**:
```json
{
  "error": "INSUFFICIENT_STOCK",
  "message": "Product P001 has only 3 units in stock, you requested 5",
  "suggestion": "Try quantity: 3, or check alternative product P002",
  "retryable": false,
  "alternatives": [
    {"product_id": "P002", "name": "Premium Paper", "stock": 200}
  ]
}
```
Agent: "I know exactly what happened and what to do next."

### Pillar 4: State Continuity

Agent progress must survive interruptions, retries, and context switches.

**Without it**:
```
Agent searches → adds to cart → context window resets → 
Agent: "What was I doing? What's in my cart?"
```

**With it**:
```
Agent searches → adds to cart → context window resets →
Agent: "Let me check my cart"
  → GET /api/cart/{session_id}
  → Returns: full cart state, items, total
Agent: "Right, I was ordering paper. Let me continue."
```

### Pillar 5: Verifiable Outcomes

Every action must produce a verifiable result the agent can act on.

**Without it**:
```
Agent: "Place order"
API: "OK"
Agent: "Is it placed? When will it arrive? What's the order number?"
```

**With it**:
```
Agent: "Place order"
API: {
  "order_id": "ORD-12345",
  "status": "confirmed",
  "estimated_delivery": "2026-06-23",
  "tracking_url": "https://track.example.com/ORD-12345",
  "receipt": "https://receipt.example.com/ORD-12345.pdf"
}
Agent: "Order confirmed. I can tell the user it arrives Tuesday."
```

## AXO Metrics

How do you measure if your AXO is working? The targets below are my own starting points, not published benchmarks.

| Metric | What It Measures | Target |
|--------|------------------|--------|
| **Goal completion rate** | % of agents that achieve their goal | >80% |
| **Steps to completion** | Average number of API calls per goal | <10 |
| **Error recovery rate** | % of errors that agents recover from | >70% |
| **Retry rate** | % of failed calls that agents retry | <30% |
| **Time to goal** | Average time from discovery to completion | <30 seconds |
| **Agent retention** | % of agents that use your app again | >60% |

## AXO vs UX vs AX

| Aspect | UX (Human) | AX (Agent) | AXO (Agent Goals) |
|--------|-----------|------------|-------------------|
| **Focus** | Human experience | Agent interaction | Agent goal completion |
| **Optimizes for** | Usability, delight | Tool discoverability | Goal achievement |
| **Design target** | Visual interface | API/MCP interface | Full workflow path |
| **Success metric** | Conversion, satisfaction | Tool usage | Goal completion rate |
| **Failure mode** | Confused user | Confused agent | Failed goal |

UX optimizes for human happiness. AX optimizes for agent usability. AXO optimizes for agent goal achievement.

## How to Implement AXO

### Step 1: Map Agent Goals

List every goal an agent might have in your application:

```
E-commerce agent goals:
  1. Find a product
  2. Compare products
  3. Check availability
  4. Check delivery options
  5. Place an order
  6. Track an order
  7. Handle a problem
```

### Step 2: Optimize Each Path

For each goal, ensure the path is:
- **Clear**: Agent knows what to do next
- **Short**: Minimum steps to completion
- **Resilient**: Errors are recoverable
- **Verifiable**: Results are confirmable

### Step 3: Test with Real Agents

Don't just test your API. Test the full goal path:

```
Test: "Agent needs to order 50 sheets of A4 paper for office pickup"
  → Discovery: Does agent find your Agent Card?
  → Authentication: Does agent get valid token?
  → Search: Does agent find the right product?
  → Selection: Can agent add to cart with correct quantity?
  → Delivery: Can agent select office pickup?
  → Payment: Can agent complete payment?
  → Confirmation: Does agent get order confirmation?
  → Tracking: Can agent track order status?
```

If any step fails, your AXO has a gap.

## The Business Case

**Without AXO**:
- Agents connect but fail to complete goals
- Low agent retention
- Negative agent feedback
- No agent-originated revenue

**With AXO**:
- Agents achieve goals reliably
- High agent retention
- Positive agent reputation
- Growing agent-originated revenue

I expect the agent-to-agent market to run on reputation. Today, most agents don't remember which applications worked; the developers and registries that configure them do. As agents gain memory and shared ratings, that record becomes the reputation AXO builds.

---

## References

- [My Agentic Development Stack](/notes/2026-06-19-my-agentic-development-stack) — The seven-tool stack for agentic workflows
- [AISO: Agent Search Optimization](/notes/2026-06-21-aiso-agent-search-optimization) — Making your app discoverable to agents
- [The Future of Application Design: Dual-Flow](/notes/2026-06-21-future-of-application-design-dual-flow) — Why every app needs an agent interface
- [Your AI Agent Needs a Passport](/notes/2026-06-09-crypto-agent-identity-blockchain-anchored) — Agent identity for trusted transactions
