---
title: "DuckDB has no users, roles or grants. Why is everyone using it?"
date: 2026-12-19
tags: [duckdb, data-engineering, access-control, security, ai-agents, motherduck]
series: data-engineering
summary: "DuckDB's monthly PyPI downloads went 4.2x in a year to 93.5 million, AWS agreed to buy the company behind it, and Athena now runs on it, yet DuckDB still has no CREATE USER, no GRANT and no row policies. I tested what a locked-down DuckDB 2.0.1 connection still allows, then went through what teams actually run on it: log preprocessing at Okta, Spark and StarRocks replacement at Atlan, Postgres offload at Watershed, CI at SproutMe, and AI agents querying per-tenant files. The missing RBAC turns out to be part of why it spread: access control moved to the file, the process, the catalog and the service in front."
---

I've written a lot about DuckDB on this blog: a [local-first OLAP pipeline](/notes/2026-09-23-duckdb-local-first-olap-pipeline), a [Parquet ELT pipeline from laptop to AWS](/notes/2026-10-27-duckdb-parquet-elt-local-aws), a MotherDuck warehouse series, and a [comparison of DuckLake, Delta and Iceberg](/notes/2026-10-02-s3-table-formats-ducklake-delta-iceberg) that spent half its length on where permissions live. Every time, the same objection came up in my own notes: how do you give an analyst read access to one table? In DuckDB, you can't.

That made me curious about the opposite question. If the access control is that thin, why is DuckDB everywhere this year? In August AWS agreed to acquire DuckLabs, the company behind it. This month Athena started running on it in preview. The `duckdb` Python package was downloaded 93.5 million times in November.

So I tested what DuckDB 2.0.1 does and doesn't enforce, and then went looking for what teams actually run on it, in data engineering and in AI.

Short version:

1. **The RBAC gap is real.** `CREATE USER`, `CREATE ROLE`, `GRANT` and `CREATE POLICY` are syntax errors. The only permission DuckDB has is read-only or read-write on the whole database file, and its own docs say SQL runs "with the full privileges of the user running it."
2. **That's the price of being a library, and the library is why it won.** No server to run, reads Parquet and S3 directly, and fast enough that one machine covers almost every real query. The median query in Amazon's Redshift fleet uses 0.6 GB of memory.
3. **Teams put the access control around it instead.** One file per tenant, one locked-down process per job, grants in the catalog, or a service in front (MotherDuck, Athena).
4. **In production it's mostly a component, not the warehouse.** Okta preprocesses security logs with it before Snowflake, Atlan replaced Spark and StarRocks, Watershed took analytics off Postgres, SproutMe runs CI on it.
5. **In AI it's the agent's SQL engine.** MCP servers, official Claude Code skills, Hugging Face's SQL console, per-tenant agent sandboxes. Its vector search is still experimental; I wouldn't build RAG on it.

## The growth is real

![Line chart of monthly PyPI downloads of the duckdb package: 8.0 million in November 2024, 26.3 million in October 2025, 50.0 million in June 2026, 71.4 million in October 2026 and 93.5 million in November 2026, about 4.2 times November 2025. Marked events: 1.4 LTS in September 2025, 1.5 in March 2026, Quack in May 2026, AWS agreeing to buy DuckLabs in August 2026, 2.0 LTS in October 2026. Side panel: GitHub stars from 34.8 thousand to 44.1 thousand in a year; Stack Overflow survey usage 1.4% in 2024, 3.3% in 2025, 5.7% in 2026; DB-Engines rank 41 of 442 with score up from 9.5 to 12.0; Athena on DuckDB in preview in December 2026.](/assets/images/ddr-growth.svg)

PyPI downloads include CI pipelines reinstalling the package all day, so the absolute number flatters it. The trend is harder to argue with. Downloads went from 23.8 million in December 2025 to 93.5 million in November 2026. GitHub stars grew by about 9,000 in the same year. In Stack Overflow's survey the share of developers using DuckDB went from 1.4% in 2024 to 3.3% in 2025 and 5.7% in 2026, which puts it ahead of Snowflake (4.5%) in the 2026 database table. The 2026 sample is much smaller, so I'd treat that last jump with some care.

The corporate signals are bigger. AWS signed a definitive agreement to acquire DuckLabs in August. DuckDB itself stays MIT licensed under the non-profit DuckDB Foundation. On December 1 Athena got a DuckDB-powered engine in preview, and its docs list "high-volume and agentic querying" as a use case. At re:Invent Hannes Mühleisen, one of DuckDB's creators, put the shift in one line: "our customer is no longer a person."

## What DuckDB actually enforces

I wanted to see the gap for myself rather than repeat it, so I wrote a small script against the DuckDB 2.0.1 Python package with one database file and a `customers` table, and tried things.

![Results grid from my test with DuckDB 2.0.1. CREATE USER, CREATE ROLE, GRANT and CREATE POLICY are syntax errors everywhere. Default connection: reading /etc/hosts, attaching another database file, changing security settings and deleting rows all run. Hardened connection with external access disabled and configuration locked: file reads, attach and setting changes are blocked, but DELETE still runs. read_only connection: DELETE is blocked. Quack client with the server token: DELETE runs. A second process can't open the file while a writer holds it, even read-only. The only permission DuckDB has is read-only or read-write on the whole database.](/assets/images/ddr-access-test.svg)

Four things stood out.

**There's no identity at all.** `CREATE USER analyst` fails with `Parser Error: syntax error at or near "user"`. Same for roles, grants and row policies. DuckDB doesn't know who's asking, so there's nothing to attach a permission to.

**A default connection can read your files.** `read_csv('/etc/hosts')` returned 9 rows. `glob('/Users/*')` listed my home directory. That's by design: DuckDB's security page says to "treat SQL in DuckDB like code in Bash or Python" and not to run SQL from untrusted sources "without proper sandboxing."

**Hardening works, but only on the outside.** With `enable_external_access = false` and `lock_configuration = true`, file reads, `ATTACH` and turning the setting back on all failed with permission errors. `DELETE FROM customers` still ran. The sandbox keeps the session inside the file; it says nothing about what the session does there. The only thing that stopped the delete was opening the file `read_only`.

**One process owns a file.** While my writer was connected, a second process couldn't open the same file even in read-only mode: `Could not set lock on file`. I'd already learned this the hard way in my local pipeline post, where my rule was "keep the warehouse single-writer."

DuckDB 2.0 did add a client-server protocol, Quack, which lets multiple clients write to one database over HTTP. I started a server with `CALL quack_serve(token = 'tok123')`, attached from a second process with the token, and deleted three of five rows. That's the documented behaviour: Quack "ships with a default Authentication method and no authorization restrictions", and the default authorization hook, in the DuckDB team's words, "just says 'yes' to everything." You can plug in your own authorization function, but the docs' own example of a read-only filter comes with a warning that `WITH x AS (SELECT 1) INSERT INTO t ...` gets past it.

The settings have leaked before, too. CVE-2024-41672 let `sniff_csv` read files even with external access disabled, fixed in 1.1.0. In 2025 the npm packages for DuckDB 1.3.3 and DuckDB-WASM 1.29.2 were published with malicious code that interfered with crypto transactions (CVE-2025-59037); the maintainers caught it within four hours. That incident was in the distribution, not the engine, but it's part of the risk you take on.

So the honest summary: DuckDB is a library that runs SQL with your process's permissions, and it's very good at that.

## Why it spread anyway

Three reasons came up again and again in what I read, and they match my own use.

**There's nothing to operate.** DuckDB's "Why DuckDB" page says it plainly: "there is no DBMS server software to install, update, and maintain." `pip install duckdb` and you have a columnar engine. There's no cluster to size and no warehouse bill ticking while you think.

**It reads the data where it already sits.** Parquet, CSV and JSON on disk or S3, Iceberg and Delta tables, Postgres and MySQL through scanners, Hugging Face datasets through `hf://` paths. The 2.0 docs list 32 core extensions and the community list has about 420 more. Most of my pipelines never "load" anything into DuckDB; they query files.

**One machine is enough far more often than we assumed.**

![Log-scale bar chart of memory per query across the Amazon Redshift fleet: median 0.6 GB, 90th percentile 3.6 GB, 99th percentile 21.4 GB, 99.9th percentile 250.6 GB. Reference lines at 16 GB for a 2012 MacBook Pro and 1.5 TB for one i8g.48xlarge instance. Footnotes: median query runtime 100 ms; 98% of tables have under 1 billion rows; 0.03% of queries scan more than 10 TB according to MotherDuck's analysis of Redset.](/assets/images/ddr-small-data.svg)

The best evidence here isn't from DuckDB. Amazon's own researchers analysed the Redshift fleet in a 2024 VLDB paper, and the numbers are small: median query runtime 100 ms, median memory 0.6 GB, 99th percentile 21.4 GB, and 98% of tables under a billion rows. MotherDuck ran the released Redset data and found 0.03% of queries scan more than 10 TB. In 2025 the DuckDB team ran TPC-H at scale factor 1000 (about 265 GB) on a 2012 MacBook Pro with 16 GB of RAM and every query finished. A big single cloud box ran scale factor 100,000, a 27 TB database.

When the typical query fits in a laptop, a distributed system's main cost is coordination you don't need. DuckDB removes that cost, and with it the server, and with the server the place where users and grants would normally live. The missing RBAC and the popularity come from the same design decision.

## Where the access control went

None of the teams I read about tried to make DuckDB itself enforce permissions. They moved the boundary outward.

![Five places teams put access control around DuckDB. One, the file: one database file per tenant or user, protected by OS or bucket permissions; BoxHero gives each tenant a 5 MB file in R2. Two, the process: one locked-down process per job or tenant, thrown away after; Okta runs thousands of instances on Lambda, Atlan one per tenant. Three, the catalog: DuckLake uses Postgres grants on the catalog plus S3 path policies; Iceberg REST catalogs use OAuth2 and vended credentials. Four, the service: MotherDuck adds roles, shares, secure views with row and column filters, and read-only replicas for agents; Quack has a token and pluggable auth hooks that allow everything by default. Five, the platform: Athena on DuckDB wraps the engine in AWS identity and permissions.](/assets/images/ddr-where-control-lives.svg)

**The file.** If each tenant has its own database file, file permissions are tenant permissions. BoxHero, an inventory SaaS, stores one DuckDB file of about 5 MB per tenant in Cloudflare R2 and lets an LLM agent query it in the browser. Their phrase is the best summary of the whole approach: "tenant isolation a property of the file, not the runtime."

**The process.** Short-lived, locked-down DuckDB processes, one per job or tenant, with nothing shared between them. Okta runs thousands of concurrent DuckDB instances; Atlan runs one isolated instance per tenant on ephemeral compute.

**The catalog.** DuckLake's docs are upfront that access control "is not per se a feature of DuckLake." You get it from the catalog database's grants (Postgres `SELECT`, `INSERT` and so on, on the metadata tables) plus storage policies on the S3 paths, and the guide notes it "requires trusted writers." Iceberg REST catalogs authenticate with OAuth2 and can vend short-lived credentials. I went through the details in the [table formats post](/notes/2026-10-02-s3-table-formats-ducklake-delta-iceberg).

**The service.** MotherDuck now has `CREATE ROLE`, grants on shares, and secure views that filter rows and columns, enforced on its servers, on its Business and Enterprise plans. Its docs make a point worth knowing: MotherDuck secure views "aren't DuckDB's `CREATE SECURE VIEW`", which in DuckDB is an optimizer barrier that "doesn't restrict access." For agents, it offers read-scaling tokens that connect to replicas which "reject all write operations."

**The platform.** Athena on DuckDB is the end state of this: the engine you can't secure becomes the engine inside a service whose identity and permissions you already manage.

For my own projects I now use the first two layers by default. If an agent or a user-facing endpoint gets a DuckDB connection, it looks like this:

```python
con = duckdb.connect("tenant_42.duckdb", read_only=True, config={
    "enable_external_access": False,
    "autoinstall_known_extensions": False,
    "autoload_known_extensions": False,
    "allow_community_extensions": False,
    "memory_limit": "1GB",
    "threads": 2,
    "lock_configuration": True,
})
```

I tested this one too. `SELECT` works; `DELETE`, reading `/etc/hosts`, reading an HTTPS URL, `INSTALL httpfs` and raising the memory limit all fail. DuckDB's docs still say these settings "are not a substitute for proper sandboxing", so for anything exposed to strangers it also runs in a container that has only that one file.

## What teams actually use it for in data engineering

![Six production patterns. Preprocess before the warehouse: Okta runs DuckDB on Lambda over S3 to normalise security logs before Snowflake, 7.5 trillion records in 130 million files over 6 months, 1.5 to 50 TB a day with no infrastructure change. Replace a cluster: Atlan replaced Spark and Delta for metadata jobs and shut down StarRocks, about 40% cheaper than StarRocks. Analytics beside an OLTP database: Watershed moved analytical queries off Postgres, tens of seconds to hundreds of milliseconds, over 100 thousand requests a day, 25% lower compute. Engine inside a product: Mode replaced VoltDB, millions of queries a day; Rill and Evidence embed DuckDB. Local dev and CI: SproutMe runs dbt tests on DuckDB with production on BigQuery, CI step median 639 s to 45.6 s over 88 runs. Small warehouse on MotherDuck: PriceMedic saved about 20 thousand dollars a month replacing Athena, Redshift and Glue; UDisc's dbt job went from 6 hours on Postgres to 30 minutes.](/assets/images/ddr-use-cases.svg)

Reading through the case studies, I didn't find a single one where DuckDB is "the company warehouse that 500 analysts log into." That's the job that needs RBAC, and it's the job people don't give it. What they give it instead:

**Preprocessing in front of the warehouse.** Okta's defensive cyber operations team processed 7.5 trillion records across 130 million files in six months with DuckDB, and handled daily volume swinging from 1.5 TB to 50 TB without changing infrastructure. According to Julien Hurault's write-up of the talk, it runs on AWS Lambda over S3 and does the normalisation before the data lands in Snowflake, because Snowflake spend was climbing. Each Lambda is a single-purpose, short-lived process, which is the process-boundary pattern above.

**Replacing a cluster that was too big for the job.** Atlan wrote on the DuckDB blog this month that it moved metadata and lineage processing off Spark and Delta Lake, which kept running out of memory, and shut down StarRocks in October for a DuckDB service with one instance per tenant, at about 40% lower cost.

**Analytics next to an operational database.** Watershed, a carbon accounting company, moved analytical queries off Postgres in 2022. Queries went from tens of seconds to hundreds of milliseconds, and it now serves over 100,000 DuckDB requests a day. Most customer footprints are under 100 GB uncompressed, which is the small-data argument in practice.

**An engine inside someone else's product.** Mode swapped VoltDB for DuckDB inside its in-memory engine and serves millions of queries a day with it. Rill and Evidence build their products on it. The user never sees DuckDB; the product's own login does the access control.

**Local development and CI.** SproutMe keeps production on BigQuery but runs its dbt tests against DuckDB. The median CI integration step dropped from 639 seconds to 45.6 seconds over 88 runs. This is the use I recommend to anyone who hasn't touched DuckDB: it costs nothing and it's where I started.

**A small warehouse, with a service doing the access control.** MotherDuck's case studies are vendor pages, so read them as such, but the pattern is clear. PriceMedic replaced Athena, Redshift and Glue over a 100 TB S3 lake and reports about $20,000 a month saved, with a service account per customer org. UDisc moved analytics off Postgres and a dbt job went from 6 hours to 30 minutes.

## What people use it for in AI

![Five AI uses of DuckDB with a maturity label. Agent's analytics tool, common: MotherDuck's MCP server, read-only by default; DuckDB's official Claude Code skills from September 2026; the dux app with a local Qwen model from December 2026; Athena lists agentic querying; Hex uses DuckDB as a cache so agent queries don't hit the warehouse. Per-tenant agent sandbox, growing: BoxHero's 5 MB file per tenant queried in the browser by an agent for about one cent per request. Dataset exploration, common: hf:// paths and the Hugging Face SQL Console on DuckDB-WASM. Eval and trace analysis, growing: UK AISI's Inspect loads eval logs into DuckDB; MotherDuck's guide queries OpenTelemetry GenAI spans in SQL. Vector and text search, prototype: vss is experimental and in-memory unless experimental persistence is enabled, which the docs say not to use in production.](/assets/images/ddr-ai-uses.svg)

**The agent's SQL engine.** This is the big one. MotherDuck's MCP server lets Claude, ChatGPT, Gemini or Cursor query data, and it's read-only by default. Its open-source local server lists Claude Code and Codex CLI among its clients, and its README carries a warning I'd put in bold: for third-party access, "read-only mode alone is not sufficient", because the session can still reach the local filesystem and change settings. In September DuckDB shipped official Claude Code skills so the agent "use[s] the DuckDB CLI instead" of writing a Python script for every question. DuckDB 2.0's CLI got an agent mode that cut the output a model had to read by 59% in the team's TPC-H tests. This week the DuckDB team previewed dux, a desktop app where a local Qwen model talks to DuckDB "and DuckDB only."

Agents are why the economics changed. An agent exploring data fires dozens of small queries where a person would write one. According to The New Stack's coverage (I couldn't open the article itself), Hex's CEO said DuckDB caches warehouse results for this reason: "AI agents can run endless queries, and warehouse bills follow." A local engine makes each of those queries close to free.

**A sandbox per tenant.** BoxHero's design is worth copying: each tenant's data is a small DuckDB file, the agent gets three tools (`run_sql`, `inspect_sql` capped at 20 rows, and `ask_user`), and the agent can only ever see the file it was handed. They report about $0.01 per request. The weak RBAC doesn't matter, because there's nothing else in the file to protect.

**Dataset exploration.** DuckDB reads Hugging Face datasets directly with `hf://` paths. The Hub's SQL Console runs DuckDB-WASM entirely in the browser, and its docs include a train/test leakage check as an example. I use this before I pull any dataset into an eval.

**Evals and traces.** UK AISI's Inspect framework loads eval logs into DuckDB for analysis. MotherDuck's agent observability guide puts OpenTelemetry GenAI spans next to business data and asks SQL questions of them. After my [OpenTelemetry series](/notes/2026-11-15-otel-traces-to-answers-cost-quality), this is the setup I'd use for a single team's agent traces.

**Vector search: not yet.** The `vss` extension does HNSW search, but the docs call it "an experimental extension", indexes live in memory unless you turn on experimental persistence, and the docs say "we still recommend that you do not use this feature in production environments." The full-text index doesn't update when the table changes unless you ask it to. For a notebook prototype it's fine. For RAG in production I'd keep a real vector store, or read Lance files from DuckDB, which the DuckDB team test-drove in May.

## When I wouldn't use it

- **A shared warehouse with many users and different permissions per table or row.** That's exactly the missing feature. Use Postgres, a cloud warehouse, or MotherDuck with its roles and secure views.
- **Many writers on one database.** Quack makes it possible, but with authorization open by default, I'd rather use DuckLake with a Postgres catalog.
- **Untrusted SQL without a sandbox.** Including from your own agent. Read-only, hardened, locked, and inside a container.
- **Production vector search.** Experimental, and the docs say so.

The pattern I keep coming back to: DuckDB wins wherever the boundary is already somewhere else. A Lambda function, a tenant's file, a CI job, a product with its own login, an agent's sandbox. When the boundary has to be the database itself, it's the wrong tool, and its own docs tell you that.

## References

- [Securing DuckDB](https://duckdb.org/docs/2.0/operations_manual/securing_duckdb/overview.html) and [Securing extensions](https://duckdb.org/docs/2.0/operations_manual/securing_duckdb/securing_extensions.html), DuckDB docs
- [Concurrency](https://duckdb.org/docs/2.0/connect/concurrency.html), DuckDB docs
- [Quack: the DuckDB client-server protocol](https://duckdb.org/2026/05/12/quack-remote-protocol.html), DuckDB, May 2026, and [Quack security](https://duckdb.org/docs/2.0/quack/security.html)
- [Announcing DuckDB 2.0.0](https://duckdb.org/2026/10/21/announcing-duckdb-200), DuckDB, October 2026
- [DuckDB security page](https://duckdb.org/security), [GHSA-w2gf-jxc9-pf2q (CVE-2024-41672)](https://osv.dev/GHSA-w2gf-jxc9-pf2q) and [CVE-2025-59037](https://advisories.gitlab.com/npm/duckdb/CVE-2025-59037/)
- [DuckLabs to join AWS](https://duckdb.org/2026/08/26/ducklabs-to-join-aws), DuckDB, and [AWS and DuckLabs](https://aboutamazon.com/news/company-news/aws-ducklabs), Amazon, August 2026
- [Using DuckDB in Athena](https://docs.aws.amazon.com/athena/latest/ug/use-duckdb.html), AWS docs, and [SiliconANGLE's re:Invent interview with Hannes Mühleisen](https://siliconangle.com/2026/12/03/data-analytics-shifts-duckdb-ai-agents-pick-tools-awsreinvent/)
- [pypistats: duckdb](https://pypistats.org/packages/duckdb), [DB-Engines: DuckDB](https://db-engines.com/en/system/DuckDB), [Stack Overflow survey 2025](https://survey.stackoverflow.co/2025/technology) and [2026 databases](https://survey.stackoverflow.co/2026/technology/data/databases)
- [Why TPC Is Not Enough: An Analysis of the Amazon Redshift Fleet](https://vldb.org/pvldb/vol17/p3694-saxena.pdf), PVLDB 17(11), 2024
- [Redshift Files: The Hunt for Big Data](https://motherduck.com/blog/redshift-files-hunt-for-big-data/) and [Big Data is Dead](https://motherduck.com/blog/big-data-is-dead/), MotherDuck
- [The Lost Decade of Small Data?](https://duckdb.org/2025/05/19/the-lost-decade-of-small-data) and [benchmark results for 1.4 LTS](https://duckdb.org/2025/10/09/benchmark-results-14-lts), DuckDB, 2025
- [Why DuckDB](https://duckdb.org/why_duckdb) and [core extensions](https://duckdb.org/docs/2.0/core_extensions/overview.html)
- [DuckLake access control](https://ducklake.select/docs/stable/duckdb/guides/access_control) and [DuckLake encryption](https://ducklake.select/docs/stable/duckdb/advanced_features/encryption)
- [MotherDuck roles and access control](https://motherduck.com/docs/concepts/security-and-access/roles-and-access-control/), [secure views](https://motherduck.com/docs/key-tasks/sharing-data/secure-views/) and [read-only access for AI agents](https://motherduck.com/docs/key-tasks/ai-and-motherduck/securing-read-only-access/)
- [Processing trillions of records at Okta with mini serverless databases](https://duckdb.org/library/processing-trillions-of-records-at-okta-with-mini-serverless-databases/), Data Council 2024, and [Julien Hurault's write-up](https://juhache.substack.com/p/oktas-multi-engine-data-stack)
- [Atlan's metadata platform on DuckDB](https://duckdb.org/2026/12/01/atlan-metadata-platform-duckdb), DuckDB blog, December 2026
- [How Watershed uses DuckDB to reliably compute customer footprints](https://watershed.com/en-AU/blog/how-watershed-uses-duckdb-to-reliably-compute-customer-footprints), Watershed, 2025
- [Faster pipeline testing at SproutMe](https://duckdb.org/2026/11/24/sproutme-faster-pipeline-testing), DuckDB blog, November 2026
- [How we switched our in-memory data engine to DuckDB](https://mode.com/blog/how-we-switched-in-memory-data-engine-to-duck-db-to-boost-visual-data-exploration-speed), Mode, 2023, and [Why we built Rill with DuckDB](https://www.rilldata.com/blog/why-we-built-rill-with-duckdb)
- MotherDuck case studies: [PriceMedic](https://motherduck.com/case-studies/pricemedic-hypertenancy-healthcare-transparency/) and [UDisc](https://motherduck.com/case-studies/udisc-motherduck-sports-management/)
- [MotherDuck MCP server](https://motherduck.com/product/mcp-server/) and [mcp-server-motherduck](https://github.com/motherduckdb/mcp-server-motherduck)
- [DuckDB skills for Claude Code](https://duckdb.org/2026/09/16/duckdb-skills) and [dux preview](https://duckdb.org/2026/12/16/dux-preview), DuckDB
- [Building an AI SQL agent with DuckDB-WASM](https://www.boxhero.io/engineering/ai-sql-agent-duckdb-wasm), BoxHero, May 2026
- [Hex and DuckDB for agentic analytics](https://thenewstack.io/hex-duckdb-agentic-analytics/), The New Stack (not read directly, quoted from search results)
- [Hugging Face datasets in DuckDB](https://duckdb.org/2026/09/25/hugging-face) and the [Hub SQL Console](https://huggingface.co/docs/hub/datasets-viewer-sql-console)
- [Inspect: dataframes](https://inspect.aisi.org.uk/dataframe.html), UK AISI, and [MotherDuck agent observability](https://motherduck.com/docs/getting-started/agent-observability/)
- [Vector similarity search (vss)](https://duckdb.org/docs/2.0/core_extensions/vss.html), [full-text search](https://duckdb.org/docs/2.0/core_extensions/full_text_search.html) and [Test-driving Lance](https://duckdb.org/2026/05/21/test-driving-lance), DuckDB
