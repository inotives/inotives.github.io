export const SERIES_META = {
  'building-ai-systems': {
    title: 'Building AI systems that scale',
    description:
      'Notes on designing, operating, and cost-controlling agentic AI systems in production. Covers loop prevention, token budgeting, human-in-the-loop design, and the architectural patterns that separate working deployments from expensive failures.',
  },
  'data-engineering': {
    title: 'Data engineering',
    description:
      'Notes on building and operating data pipelines, ELT stacks, data modeling, and the infrastructure that turns raw data into something useful.',
  },
  'data-engineering-in-30-days': {
    title: 'Data engineering in 30 days',
    description:
      'A practical learning path from SQL and files to reliable pipelines, warehouses, and AI-ready data systems. Each entry takes one concept far enough to build with it.',
  },
  'ai-engineer-with-claude': {
    title: 'AI engineer with Claude',
    description:
      'Hands-on notes on the tools, workflows and experiments that make Claude Code agents useful in day-to-day engineering. Each entry tests one feature or habit with real runs and reports what it actually changed.',
  },
  'building-motherduck-warehouse': {
    title: 'Building a MotherDuck data warehouse',
    description:
      'A practical series on taking a local DuckDB proof of concept to a governed MotherDuck warehouse with S3, Prefect, dbt, and a deliberate path to larger-scale storage.',
  },
  'llm-model-labs': {
    title: 'LLM model labs',
    description:
      'Four primers on runners, model listings, dense vs MoE and benchmarking, then one open-weight model per entry, taken apart and sized for a 32 GB Mac mini M6. Each lab covers where the model came from, what changed from its predecessor with diagrams, how it scores, and what it actually takes to run at home: memory, quants, speed, context and the cost of thinking.',
  },
  'cryptocurrency-blockchain': {
    title: 'Cryptocurrency and blockchain',
    description:
      'Notes on crypto markets, Bitcoin and blockchain security: monthly market reads from the raw data, the post-quantum and cryptography stories as they hit wallets and prices, crypto data and compliance work, and blockchain-anchored identity for AI agents.',
  },
  'game-dev-with-ai': {
    title: 'Game dev with AI',
    description:
      'Notes on building small games with AI agents: which engines an agent can drive, the process from one-page idea to playable build, where art and sound come from, and what still needs a person holding the controller.',
  },
}

export const SERIES_SLUGS = Object.keys(SERIES_META)
