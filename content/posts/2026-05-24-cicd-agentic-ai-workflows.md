---
title: "CI/CD in Agentic AI Workflows — How Pipelines Change When AI Agents Write Code"
date: 2026-05-24
tags: [ci-cd, github-actions, agentic-ai, devops, code-agents, mcp, production, workflows]
series: building-ai-systems
summary: "How CI/CD pipelines evolve when AI agents are generating PRs, what the standard enterprise patterns look like, and how to scale from a few agent PRs per day to 100+."
---

## CI/CD in Agentic AI Workflows

Traditional CI/CD is reactive: a human pushes code or opens a PR, the pipeline runs, it deploys. Simple trigger chain, well understood.

When AI agents enter the picture, the trigger chain multiplies. Agents generate code, open PRs, trigger workflows, and respond to CI results — all without human intervention. The pipeline is no longer a passive validator. It becomes part of a feedback loop where the agent is both the author and, in some setups, the operator of the pipeline.

This changes what CI needs to check, how pipelines are structured, and how they scale.

## How the Trigger Chain Changed

The traditional pipeline is linear:

```
Human pushes → CI (lint, test, build) → CD (deploy)
```

With agents, three new trigger patterns emerge:

**Agent-generated PR** — a human prompts the agent, the agent writes code and opens a PR, then CI validates:

```
Human prompt → Agent writes code → Agent opens PR → CI + AI review → Human reviews → Merge → Deploy
```

**Agent-as-CI-step** — the agent runs inside the pipeline itself, triggered by an issue or schedule:

```
Issue filed → GitHub Actions starts agent → Agent analyzes and generates changes → Agent commits → CI validates → Auto-merge or human approve
```

**MCP-orchestrated** — the agent drives the full pipeline via MCP servers, calling GitHub API tools directly (create PR, trigger workflow, check run status, merge):

```
Agent → MCP server → GitHub API → Actions runs → Agent polls → Agent merges or fixes
```

The third pattern is the most powerful, and still the least common: most teams in mid-2026 sit at Level 2 or 3 of the maturity model below. The Model Context Protocol (MCP) acts as the bridge between the agent and GitHub, giving the agent programmatic control over the pipeline.

![Four trigger chains, coloured by who acts. Traditional: a human pushes, CI runs lint, test and build, CD deploys. Agent-generated PR: human prompt, the agent writes code and opens a PR, CI plus AI review, human review, merge, deploy. Agent as a CI step: an issue is filed, GitHub Actions starts the agent, the agent generates changes and commits, CI validates, then auto-merge or human approval. MCP-orchestrated: agent, MCP server, GitHub API, Actions runs, the agent polls and either merges or reads the failure, fixes and re-pushes until green. In the MCP chain no human acts inside the loop; the human sets branch protection, environment approvals and runner pools.](/assets/images/cia-trigger-chains.svg)

## Why This Change Is Needed

The old pipeline assumed a human in the loop at every stage. That assumption breaks when:

- Agents can open 30-100+ PRs a day once they scale (a human team handles 1-5)
- Agents need to respond to CI failures by fixing code and re-pushing
- The quality of agent-generated code varies by model, prompt, and session context
- You need to know which changes came from an agent and which from a human

You cannot put a human gate in front of every agent action — that defeats the purpose. But you cannot let agents deploy freely either. The pipeline has to differentiate, validate differently, and scale accordingly.

## The Sandwich Pipeline (Standard Enterprise Pattern)

The most widely adopted pattern in production is a "sandwich pipeline": standard CI checks, then an AI review layer, then a human gate.

```
Trigger: PR opened (by agent or human)
  ┌───────────────────────────────────────┐
  │ 1. Standard CI                        │
  │    lint, type-check, unit tests, build │
  └──────────────┬────────────────────────┘
                 ↓
  ┌───────────────────────────────────────┐
  │ 2. AI Review (new layer)              │
  │    hallucination check                │
  │    convention compliance              │
  │    security scan                      │
  │    architecture consistency           │
  └──────────────┬────────────────────────┘
                 ↓
  ┌───────────────────────────────────────┐
  │ 3. Human Gate                         │
  │    required reviewers                 │
  │    branch protection rules            │
  └──────────────┬────────────────────────┘
                 ↓
  ┌───────────────────────────────────────┐
  │ 4. Deploy                             │
  │    staging (auto)                     │
  │    production (approval gate)         │
  └───────────────────────────────────────┘
```

The key innovation is the AI review layer (step 2). Standard CI catches programming errors. AI review catches generation errors — hallucinations (imports that do not exist, file paths that are wrong, APIs that were invented), convention violations (project-specific patterns the agent ignored), and security issues (prompt injection artifacts, leaked credentials).

## Label-Based Routing

The mechanism that makes this work in practice is label-based routing. PRs opened by agents are tagged with labels like `ai-generated`, `claude-code`, or `sweep`. The pipeline uses these labels to apply different rules:

- **Agent PRs** get stricter validation: longer timeouts, broader test matrix, mandatory AI review, mandatory human review for risky changes
- **Human PRs** move faster: standard CI, lighter review, faster deploy

Branch protection rules also differentiate:

```yaml
# AI-generated PRs require additional checks before merge
if: ${{ contains(github.event.pull_request.labels.*.name, 'ai-generated') }}
```

The labels used in most enterprise setups are:
- `ai-generated` — marks the PR as agent-created
- `needs-human-review` — forces a human gate even on auto-merge branches
- `safe-to-deploy` — set by the AI review bot after validation

This split prevents agent volume from bottlenecking human work and prevents agent-generated code from skipping rigor.

![A PR is routed by the ai-generated label. Agent PRs get standard CI (lint, type-check, unit tests, build, with longer timeouts and a broader test matrix), a mandatory AI review (hallucination check, convention compliance, security scan, architecture consistency) that sets safe-to-deploy, a human gate that is mandatory for risky changes and forced by needs-human-review, then deploy: automatic to staging, approval-gated to production. Human PRs get standard CI, a lighter review and a faster deploy. Standard CI catches programming errors; the AI review catches generation errors: hallucinated imports, paths and functions, convention violations, injection artifacts and missing ai-generated provenance markers.](/assets/images/cia-label-routing.svg)

## What the AI Review Layer Checks

Standard CI checks catch programming errors. The AI review layer catches generation errors:

| Check | What It Catches | How |
|---|---|---|
| Hallucination detection | Non-existent imports, invented file paths, fake function names | Verify every import, path, and symbol reference exists in the repo |
| Convention compliance | Wrong directory layout, naming violations, broken patterns | Custom rulesets, ESLint plugins, architectural linters |
| Security injection | Prompt injection artifacts, unusual comments, suspicious imports | SAST + pattern matching on known injection signatures |
| Provenance tracking | Missing agent metadata in commit messages | Scans for `ai-generated:` markers in commit messages |

These checks are not academic. Every team using agentic workflows at scale reports that agents occasionally generate code that passes lint and tests but references files or APIs that do not exist. The AI review layer catches those before a human wastes time reading the diff.

## Concrete Workflow Implementations

Here are GitHub Actions workflow patterns using tools that fit the AI review layer — supply-chain scanning (Bumblebee) and change-aware testing (CodeGraph).

### Supply-Chain Scan (Bumblebee)

Run after dependency install on every agent-generated PR. Catches compromised packages that the agent may have pulled in as transitive dependencies:

```yaml
# .github/workflows/supply-chain-check.yml
name: Supply-Chain Check
on:
  pull_request:
    paths:
      - '**/package-lock.json'
      - '**/yarn.lock'
      - '**/requirements.txt'
      - '**/go.sum'
      - '**/Cargo.lock'

jobs:
  bumblebee:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - run: npm ci
      - uses: actions/setup-go@v5
        with:
          go-version: stable
      - name: Install Bumblebee
        run: go install github.com/perplexityai/bumblebee/cmd/bumblebee@latest
      - name: Scan for known supply-chain compromises
        continue-on-error: true
        run: |
          bumblebee scan --profile project --root . \
            --exposure-catalog .github/bumblebee-threat-intel \
            --findings-only
```

This runs as a non-blocking advisory: `continue-on-error` keeps a finding from failing the PR, and the finding records (NDJSON) show in the job log. The threat-intel database is checked into `.github/bumblebee-threat-intel/` so every run has a consistent baseline.

For scheduled weekly sweeps, a cron workflow files an issue automatically on any finding:

```yaml
# .github/workflows/weekly-supply-chain-sweep.yml
on:
  schedule:
    - cron: '0 10 * * 1'

jobs:
  sweep:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - uses: actions/setup-go@v5
        with:
          go-version: stable
      - name: Install and scan
        id: scan
        run: |
          go install github.com/perplexityai/bumblebee/cmd/bumblebee@latest
          bumblebee scan --profile deep --root . \
            --exposure-catalog .github/bumblebee-threat-intel \
            --findings-only > findings.ndjson
          if [ -s findings.ndjson ]; then echo "found=true" >> "$GITHUB_OUTPUT"; fi
      - name: File issue on finding
        if: steps.scan.outputs.found == 'true'
        uses: actions/github-script@v7
        with:
          script: |
            const f = require('fs').readFileSync('findings.ndjson','utf8');
            github.rest.issues.create({
              owner: context.repo.owner, repo: context.repo.repo,
              title: 'Supply-chain alert: compromised dependencies found',
              body: '```\n' + f + '\n```', labels: ['security']
            });
```

This closes the gap between "the agent ran `npm install`" and "someone verified none of the fetched packages are compromised." Most teams only check this at the CVE level (via `npm audit`), which misses supply-chain compromises that are not yet CVEs.

### Change-Aware Testing (CodeGraph)

The most common agent hallucination is code that references a module or function that looks plausible but does not exist. The type checker and an unresolved-import lint rule catch that, and they already run in standard CI. CodeGraph covers the structural side: it indexes the repo's symbols and dependencies, then lists the test files that depend on the files the agent changed, so the PR runs the tests that exercise its change:

```yaml
# .github/workflows/codegraph-affected-tests.yml
name: CodeGraph Affected Tests
on:
  pull_request:
    types: [opened, synchronize]

jobs:
  affected-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: actions/setup-node@v4
      - run: npm ci
      - name: Install CodeGraph and build the index
        run: |
          npm i -g @colbymchenry/codegraph
          codegraph init --yes
      - name: Run tests affected by the change
        run: |
          AFFECTED=$(git diff --name-only origin/main...HEAD -- '*.js' '*.jsx' '*.ts' '*.tsx' \
            | codegraph affected --stdin --quiet)
          if [ -n "$AFFECTED" ]; then
            npm test -- $AFFECTED
          fi
```

`codegraph affected` follows imports from each changed file up to its tests (five levels deep by default). The index is local, so the lookup needs no network call.

### Combined Agent PR Pipeline

For agent-triggered PRs, the full pipeline combines standard CI, supply-chain scanning, and affected tests into one workflow:

```yaml
# .github/workflows/agent-pr-pipeline.yml
name: Agent PR Pipeline
on:
  pull_request:
    types: [opened, synchronize]
    paths:
      - 'src/**'
      - 'package.json'
      - '**/package-lock.json'

jobs:
  lint-test-build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - run: npm ci
      - run: npm run lint && npm run typecheck && npm test && npm run build

  supply-chain:
    needs: [lint-test-build]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - run: npm ci
      - uses: actions/setup-go@v5
        with:
          go-version: stable
      - name: Scan dependencies
        continue-on-error: true
        run: |
          go install github.com/perplexityai/bumblebee/cmd/bumblebee@latest
          bumblebee scan --profile project --root . \
            --exposure-catalog .github/bumblebee-threat-intel \
            --findings-only

  affected-tests:
    needs: [lint-test-build]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: actions/setup-node@v4
      - run: npm ci
      - name: Run tests affected by the change
        run: |
          npm i -g @colbymchenry/codegraph
          codegraph init --yes
          AFFECTED=$(git diff --name-only origin/main...HEAD -- '*.js' '*.jsx' '*.ts' '*.tsx' \
            | codegraph affected --stdin --quiet)
          if [ -n "$AFFECTED" ]; then
            npm test -- $AFFECTED
          fi

  label-ai-generated:
    needs: [affected-tests, supply-chain]
    runs-on: ubuntu-latest
    if: ${{ github.actor == 'agent-bot' || github.actor == 'claude-code[bot]' }}
    steps:
      - uses: actions/github-script@v7
        with:
          script: |
            github.rest.issues.addLabels({
              owner: context.repo.owner,
              repo: context.repo.repo,
              issue_number: context.issue.number,
              labels: ['ai-generated']
            });
```

The jobs in this pipeline run in parallel where possible. If lint, type checks or the affected tests fail, the PR gets a failing check and the agent (or human) must fix before merge. The supply-chain scan stays advisory, as above.

## MCP-Orchestrated Pipelines

The most advanced pattern is MCP-orchestrated: the agent controls the pipeline via MCP servers, not the other way around.

The flow looks like this in a Claude Code or similar agent session:

```
Agent writes code → MCP tool create_pr → PR opens → CI runs →
Agent polls via check_run_status → CI passes → Agent calls merge_pr →
Or: CI fails → Agent reads failure → Agent fixes code → Agent pushes →
Loop until green → Merge
```

The MCP server exposes tools like `create_pr`, `trigger_workflow`, `check_run_status`, `list_pr_reviews`, and `merge_pr`. The agent calls these as part of its workflow, treating CI/CD as just another tool in its toolkit.

This is the strongest coupling of AI and CI — the agent is the pipeline operator. The human sets the boundaries (branch protection, environment approvals, runner pools) and the agent operates within them.

## Scaling from 1 to 100 Agent PRs Per Day

The scaling challenge is the primary operational concern. At scale, agents open 30-100+ PRs a day, against 1-5 for a human team. Without controls, CI queue times balloon.

**Phase 1 — Pilot (1-5 PRs/day):** Single monolithic pipeline. AI review runs on all PRs. Human review required for everything. Works for small teams.

**Phase 2 — Production (5-30 PRs/day):** Split pipelines by `ai-generated` label. Dedicated runner pools for agent PRs. Automated AI review with auto-approve for low-risk changes (docs, comments, formatting). Human review only for risk categories: new files, dependency changes, API surface changes.

**Phase 3 — Scale (30-100+ PRs/day):** Per-agent runner pools. Merge queues to batch agent changes. Risk-based pipeline routing — classify each PR and route to the appropriate validation depth. Automated rollback for changes that fail post-deploy checks. Caching at every layer.

![Three phases on a log scale of agent PRs per day. Phase 1, pilot, 1–5 a day: one monolithic pipeline, AI review on all PRs, human review for everything. Phase 2, production, 5–30 a day: pipelines split by the ai-generated label, dedicated agent runner pools, auto-approval for docs, comments and formatting, and human review only for new files, dependency and API changes. Phase 3, scale, 30–100+ a day: per-agent runner pools, merge queues, risk-based routing, automated rollback and caching at every layer. A human team handles 1–5 PRs a day; the post puts the point where a full split pipeline pays off at roughly 10–15 agent PRs a day.](/assets/images/cia-scaling-phases.svg)

Key scaling strategies:

| Strategy | What It Does |
|---|---|
| Parallel CI matrix per agent | Each agent PR gets its own test matrix — no shared runners |
| Test selection + caching | Only run tests for changed files, cache dependencies aggressively |
| Label-based concurrency groups | Limit concurrent agent runs per label to avoid runner exhaustion |
| Cost-attributed runner pools | Separate runner groups for agent vs human PRs with different budgets |
| Merge queues | Batch small agent PRs into the same target branch |

## Security and Governance

Agent-triggered CI/CD introduces new security concerns beyond what traditional pipelines handle:

**Secret exposure** — agents may innocently commit secrets. Mitigated by using short-lived `GITHUB_TOKEN` over PATs, enabling secret scanning on all agent PRs, and never passing secrets into the agent's context directly.

**Prompt injection** — malicious PR descriptions or issue comments can manipulate agents. Mitigated by sanitizing all user-provided text before it reaches the agent, using separate restricted agents for automated tasks, and pinning agent behavior with immutable system prompts.

**Audit trails** — every AI-generated change must be traceable. Commit messages include `ai-generated:` markers with agent type and model. PRs carry labels identifying the agent. CI steps log provenance metadata.

The rule of thumb: treat agent-generated code like third-party contributions — lower trust baseline, earned through validation.

## The Maturity Model

Most enterprise teams in mid-2026 are at Level 2 or 3:

| Level | Name | What It Looks Like |
|---|---|---|
| 0 | Manual | No CI/CD, agents and humans push directly |
| 1 | Basic | Standard CI on all PRs, human reviews everything |
| 2 | Label-aware | `ai-generated` label triggers additional AI review checks |
| 3 | Split pipeline | Different pipelines for agent vs human PRs, dedicated runners |
| 4 | Risk-routed | ML-based risk classification routes PRs to appropriate pipeline depth |
| 5 | Autonomous | Agents auto-merge low-risk changes, humans only intervene on exceptions |

Level 1 is where most teams start. Level 2 is where the value shows up. Levels 4-5 are emerging at mature AI-native organizations but are not yet standard practice.

## What We Use

For this site, the setup is at Level 1-2 with room to grow:

- **Standard CI** — lint, type-check, build run on every PR regardless of source
- **Label awareness** — agent-generated PRs tagged automatically, AI review runs conditionally
- **Bumblebee in CI** — supply-chain scan runs on every PR that touches lockfiles, as a non-blocking advisory step
- **CodeGraph affected tests** — runs the tests that depend on the changed files; the type checker and import lint catch hallucinated imports and paths before human review
- **MCP-based agent integration** — agents interact with GitHub through MCP tools for PR creation and CI monitoring
- **Merge queue** — batching small changes to keep the main branch stable

The full Level 3 split (dedicated runner pools, separate pipelines) becomes necessary when agent PR volume exceeds roughly 10-15 per day. Below that, the overhead of maintaining two parallel pipelines is not worth it.

## The Practical Takeaway

CI/CD in agentic workflows is not a fundamentally new system. It is the old system with new constraints:

- **Differentiate** agent PRs from human PRs using labels
- **Add an AI review layer** that catches generation errors standard CI misses
- **Scale runner capacity** before you think you need it — agent volume grows fast
- **Treat agent code as low-trust** until validated, same as third-party contributions

The sandwich pipeline pattern (standard CI → AI review → human gate) works at every scale. The tooling around it — MCP servers for agent-GitHub integration, AI review bots for the check layer, label-based routing for differentiation — is mature enough for production use in mid-2026.
