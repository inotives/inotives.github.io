---
title: "dbt Fusion and Core v2.0: The Rust Rewrite, Free Binary, and AI Integration"
date: 2026-07-04
tags: [dbt, dbt-fusion, dbt-core, rust, data-transformation, ai-agents, mcp, lineage]
series: data-engineering
summary: "dbt Fusion rewrites the engine in Rust — 30x faster parsing, SQL comprehension, column-level lineage, static analysis. dbt Core v2.0 is now built on the same Rust foundation. Fusion's binary is free to use without an account. The AI angle: Fusion generates rich metadata at compile time, exposes it via MCP for AI agents, and powers dbt Wizard for autonomous model generation."
---

dbt Fusion is dbt Labs' proprietary engine that extends the open-source dbt Core foundation with SQL comprehension, column-level lineage, static analysis, and AI-ready metadata. Written in Rust, Fusion parses projects up to 30x faster than dbt Core v1, according to dbt Labs' estimate at the May 2025 beta.

dbt Core v2.0 (alpha, June 2026) is now built on the same Rust foundation as Fusion. The two-engine era is ending. Core and Fusion share the same runtime. Core v2.0 is fully Apache 2.0 licensed. Fusion extends that baseline with proprietary features.

> **Update, December 2026:** dbt Core v2.0 reached general availability in September 2026. dbt Labs also renamed Fusion to plain "dbt", and the open-source engine now ships as `dbt-oss`. The names below are the July ones.

![Timeline, not to scale, with a break of about twelve months. May 16, 2025: dbt-fusion repo created, source under ELv2. May 28, 2025: Fusion engine beta, "up to 30x faster parsing". June 1, 2026: Core v2.0.0-alpha.1, runtime code relicensed from ELv2 to Apache 2.0. June 29, 2026: v2.0.0-alpha.3. July 4, 2026: this post. After this post: August 10, 2026, v2.0.0-beta.1; September 14 to 16, 2026, v2.0.0 released and announced GA, with the Fusion engine renamed "dbt".](/assets/images/dfu-timeline.svg)

## The Rust rewrite

```
dbt Core v1 (Python)        dbt Core v2.0 (Rust)        Fusion (Rust + Proprietary)
     │                              │                              │
     │  Python-based                │  Same Rust runtime            │  Same Rust runtime
     │  Slow parsing                │  Rust parser                  │  Up to 30x faster (dbt Labs)
     │  No static analysis          │  Static analysis (Fusion)     │  Static analysis
     │  No column lineage           │  Column lineage (Fusion)      │  Column lineage
     │  Apache 2.0                  │  Apache 2.0                   │  Proprietary (free binary)
```

Key insight: Fusion code that was previously under ELv2 license has been relicensed to Apache 2.0 as dbt Core v2.0. Fusion continues to extend that baseline with proprietary features.

## Licensing: is it free?

![Three stacked layers on one Rust runtime, each containing the one below. dbt Core v2.0: Apache 2.0, source in the dbt-core repo, was ELv2 in the dbt-fusion repo until June 1, 2026; adds the project parser, Jinja renderer, basic SQL compiler and execution engine. Fusion binary: proprietary, free to use with no account, in local and production; adds SQL comprehension across dialects, static analysis in off, baseline and strict modes, column-level lineage, type inference, a language server for the IDE and a built-in SQL linter. Signed in, with a free login or paid dbt platform account: lineage visualisation, dbt Wizard and platform-connected workflows.](/assets/images/dfu-distributions.svg)

| Distribution | License | Cost | What You Get |
|-------------|---------|------|-------------|
| dbt Core v2.0 | Apache 2.0 | Free | Rust-based runtime, faster parsing, basic features |
| Fusion binary | Proprietary (free use) | Free (no account needed) | Core v2.0 + SQL comprehension + column lineage + static analysis |
| Fusion premium | Proprietary (login required) | Free login or paid | Full column lineage, AI features, platform integration (dbt Labs doesn't itemise which features need a login) |

From dbt Labs: "You can still use the enhanced, precompiled Fusion binary completely for free. We think this is the best way to use dbt."

The practical answer: yes, you can use Fusion for free. Install it, use it locally and in production, no account needed. The binary is proprietary but free. The source code for the runtime is Apache 2.0 (in dbt Core v2.0). Some premium features (full column lineage visualization, AI capabilities) require a free login.

## What Fusion is designed for

Fusion is designed for modern data transformation where projects are large (thousands of models), SQL correctness is critical, lineage is required, AI agents need context, and development speed matters.

**Core capabilities:**

| Capability | Description |
|-----------|-------------|
| SQL comprehension | Native understanding of SQL across dialects, not just string manipulation |
| Static analysis | Compiles and validates all SQL before execution |
| Column-level lineage | Automatically generates column-to-column dependency tracking |
| Type inference | Detects data types from SQL expressions |
| Language server | Real-time validation in IDE (errors before hitting the warehouse) |
| Rust performance | 30x faster parsing than dbt Core v1 |
| State-aware orchestration | Only runs what's changed or stale |

**Static analysis modes:**

| Mode | What It Does | When to Use |
|------|-------------|-------------|
| off | Skip SQL analysis | Legacy projects, quick iteration |
| baseline | Analyze SQL and report problems as warnings | Recommended starting point for migration |
| strict | Analyze ALL SQL before execution | Maximum guarantees, required for some features |

Strict mode guarantees nothing runs until the entire project is proven valid.

## AI integration

Fusion's biggest differentiator for AI is its metadata layer, generated automatically at compile time.

**What gets generated at compile time (not by AI):**

```
Compile time (automatic):
├── Column-level lineage (every column → source columns)
├── Type information (inferred from SQL)
├── Dependencies (model → model, model → source)
├── Test coverage (which columns have tests)
└── Semantic definitions (metrics, dimensions)
```

This metadata is NOT generated by AI. It is generated by the SQL compiler. AI agents consume it as ground truth.

**Why this matters:** AI agents need accurate project context to generate correct code. Without column-level lineage, an agent guessing about column relationships will produce wrong code. Fusion's metadata is the map that makes AI reliable.

### dbt MCP Server

Fusion exposes project metadata via MCP (Model Context Protocol) for AI agents:

```
AI Agent (Claude, Codex, Cursor)
    │
    ├── MCP Protocol
    │
    └── dbt MCP Server
        ├── List models
        ├── Get column lineage
        ├── Get model dependencies
        ├── Run dbt commands
        └── Query metadata
```

Supported clients: Claude Desktop / Claude Code, Cursor, VS Code, any MCP-compatible agent.

Setup for Claude Code:

```json
{
  "mcpServers": {
    "dbt": {
      "command": "uvx",
      "args": ["dbt-mcp"],
      "env": { "DBT_HOST": "your-dbt-host" }
    }
  }
}
```

### dbt Wizard (AI agent)

dbt Wizard is an AI agent built into the dbt Studio IDE that uses Fusion's metadata:

| Capability | Description |
|-----------|-------------|
| Autonomous model generation | Build new models from natural language |
| Refactoring | Restructure existing models with AI guidance |
| Multi-step workflows | Complex changes across multiple files |
| Error diagnosis | Classify and fix errors automatically |
| Migration assistance | Migrate projects from Core v1 to Fusion |

dbt Wizard reads the project's metadata (lineage, tests, semantic definitions). It knows your data, not just your code. It generates SQL grounded in actual schema and lineage. It validates changes against the full project before running.

### dbt Agent Skills

dbt Labs maintains reusable instructions for AI agents:

| Skill | Purpose |
|-------|---------|
| using-dbt-for-analytics-engineering | Build/modify models, debug, explore sources |
| adding-dbt-unit-test | Test-driven development for dbt |
| building-dbt-semantic-layer | Create semantic models and metrics |
| working-with-dbt-mesh | Cross-project governance |
| troubleshooting-dbt-job-errors | Diagnose job failures |
| migrating-dbt-core-to-fusion | Migration from Core v1 to Fusion |

Skills use the Agent Skills format (YAML frontmatter + Markdown body) and are compatible with Claude Code, Cursor, and other AI tools.

## Architecture

```
dbt Core v2.0 (Apache 2.0)
  Rust Runtime (open source)
  ├── Project parser
  ├── Jinja renderer
  ├── SQL compiler (basic)
  └── Execution engine

dbt Fusion (Proprietary)
  Fusion Extensions (proprietary)
  ├── SQL comprehension (multi-dialect)
  ├── Static analysis (baseline/strict)
  ├── Column-level lineage (automatic)
  ├── Type inference
  ├── Language server (IDE integration)
  ├── State-aware orchestration
  └── AI metadata layer

  Premium Features (login required)
  ├── Full lineage visualization
  ├── dbt Wizard (AI agent)
  ├── Platform-connected workflows
  └── Advanced MCP capabilities
```

## Migration path

```
Current: dbt Core v1 (Python)
    │
    ├── Option A: Stay on v1 (still supported, no new features)
    │
    ├── Option B: Upgrade to dbt Core v2.0 (Apache 2.0)
    │   └── Same Rust runtime, basic features
    │
    └── Option C: Upgrade to Fusion (recommended)
        └── All Core v2.0 features + SQL comprehension + lineage + AI
```

Migration tool: `dbt parse --use-v2-parser` (checks compatibility). Migration skill: `migrating-dbt-core-to-fusion` (AI-assisted).

**Breaking changes in v2.0:** deprecated flags removed, stricter validation on erroneous inputs, changed behavior for some edge cases, new relation object resolution at parse time.

## Practical recommendations

| Scenario | Recommendation |
|----------|---------------|
| New project | Start with Fusion — best free dbt experience |
| Existing v1 project | Run `dbt parse --use-v2-parser` to check compatibility, then upgrade |
| Need open-source only | Use dbt Core v2.0 (Apache 2.0) — lose Fusion features |
| AI agent integration | Use Fusion + MCP server + dbt Wizard |
| Large project (1000+ models) | Fusion's 30x speed improvement is significant |
| Need column lineage | Fusion (Core v2.0 doesn't include it) |

## Anti-patterns

| Anti-Pattern | Why It Fails | Better Approach |
|-------------|-------------|-----------------|
| Assuming Fusion = dbt Core | Fusion has proprietary features beyond Core | Understand the licensing and feature differences |
| Ignoring static analysis | SQL errors hit production | Enable baseline mode at minimum |
| Not using lineage | AI agents guess about column relationships | Enable column-level lineage for AI workflows |
| Upgrading without testing | v2.0 has breaking changes | Run `dbt parse --use-v2-parser` first |
| Building from Core source | Lose Fusion's proprietary features | Use Fusion binary (free) unless you need Apache 2.0 |

## Open questions

- ~~When will dbt Core v2.0 reach GA?~~ Answered: September 2026 (see the update note above).
- How does Fusion's static analysis compare to dedicated SQL linters (sqlfluff, SQLMesh)?
- How does Fusion handle custom macros and Jinja-heavy projects?
- What AI features are locked behind the paid platform vs free login?
- How does dbt MCP server handle multi-project (dbt Mesh) setups?

---

## References

1. dbt Labs — "dbt Core v2 is here: still open source, now rebuilt for what's next" (June 2026): https://docs.getdbt.com/blog/dbt-core-v2-is-here
2. dbt Labs — "Upgrading to v2.0" (July 2026): https://docs.getdbt.com/docs/dbt-versions/dbt-upgrade/upgrading-to-v2
3. dbt Labs — "About Fusion" (July 2026): https://docs.getdbt.com/docs/fusion/about-fusion
4. dbt Labs — "New concept: static analysis" (July 2026): https://docs.getdbt.com/docs/build/about-static-analysis
5. dbt Labs — "dbt Licensing FAQ" (2026): https://docs.getdbt.com/docs/dbt-licensing
6. dbt Labs — "dbt Product License Agreement": https://www.getdbt.com/dbt-product-license-agreement
7. dbt Labs — "Integrate Claude with dbt MCP" (June 2026): https://docs.getdbt.com/docs/dbt-ai/integrate-mcp-claude
8. dbt Labs — "Develop with AI" (June 2026): https://docs.getdbt.com/docs/dbt-ai/about-dbt-ai
9. GitHub — dbt-core v2.0.0-alpha.3 release notes (June 2026): https://github.com/dbt-labs/dbt-core/releases/tag/v2.0.0-alpha.3
