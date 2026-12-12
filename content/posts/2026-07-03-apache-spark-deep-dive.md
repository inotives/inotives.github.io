---
title: "Apache Spark in 2026: The Compute Engine That 80% of Fortune 500 Still Runs On"
date: 2026-07-03
tags: [apache-spark, big-data, distributed-computing, data-engineering, sdp, machine-learning]
series: data-engineering
summary: "Spark handles petabytes per job, is used by the project's count at 80% of the Fortune 500, and just got Declarative Pipelines in version 4.1. But the modern data stack shifted from ETL to ELT, and for sub-1TB analytics dbt + Snowflake wins. Here's where Spark still matters, where it doesn't, and what SDP changes."
---

Apache Spark is a unified analytics engine for large-scale data processing. Created at UC Berkeley's AMPLab in 2009, open-sourced in 2010, Apache 2.0 license. 43,546 GitHub stars, 29,267 forks. Primarily Scala (71M bytes of code), with Python (17M), Java (7M), and Jupyter notebooks (4.5M). The latest release is Spark 4.1 (December 2025), which introduced Spark Declarative Pipelines (SDP).

The important context: the modern data stack shifted from ETL to ELT. dbt + Snowflake/BigQuery handle transforms in the warehouse now. Spark is no longer the default for standard analytics pipelines. But it remains essential where warehouse compute breaks down — petabyte-scale prep, real-time streaming, ML feature engineering, and cost control at massive scale.

## What problem Spark actually solves

Before Spark, Hadoop MapReduce was the standard. It was disk-based between stages, verbose in Java, and batch-only. Spark replaced it with an in-memory compute engine that is 100x faster for iterative algorithms, supports batch + streaming + SQL + ML in one framework, and provides APIs in Python, Scala, Java, R, and SQL.

**Core stats:**

| Metric | Value |
|--------|-------|
| GitHub Stars | 43,546 |
| Forks | 29,267 |
| Primary Language | Scala (71M bytes) |
| License | Apache 2.0 |
| Latest Release | Spark 4.1.2 (May 2026) |
| Created | 2009 (AMPLab); 2010 (open-source) |

![Apache Spark timeline, evenly spaced and not to scale: 2009 started at UC Berkeley AMPLab; 2010 open-sourced; June 2013 enters the Apache Incubator; February 2014 Apache top-level project; May 2014 Spark 1.0; July 2016 Spark 2.0 with SparkSession and Structured Streaming; February 2018 Spark 2.3 with native Kubernetes; June 2020 Spark 3.0 with adaptive query execution; May 2025 Spark 4.0; December 2025 Spark 4.1; May 2026 Spark 4.1.2, the latest at post date. Spark 4.0 (May 23, 2025): Spark Connect gains ML support and a spark.api.mode switch, ANSI SQL mode on by default, VARIANT type for semi-structured data, SQL UDFs, session variables, pipe syntax and collation, Python Data Source API and native plotting, Mesos support dropped. Spark 4.1 (December 16, 2025): Spark Declarative Pipelines, Structured Streaming real-time mode with sub-second latency, VARIANT type and SQL scripting made GA, JDBC driver for Spark Connect, Python Arrow UDFs and UDTFs. Spark 4.2.0 followed on July 14, 2026.](/assets/images/spk-timeline.svg)

## The five pillars

Spark SQL handles structured data processing with the Catalyst Optimizer and Tungsten Execution Engine. Structured Streaming processes real-time data. MLlib provides machine learning at scale. GraphX handles graph processing. Spark Core is the distributed compute engine underneath all of them.

Catalyst automatically optimizes query plans using rule-based and cost-based optimization. Tungsten generates optimized bytecode, manages memory explicitly off-heap, and uses whole-stage code generation to eliminate virtual function calls. Lazy evaluation means transformations are not executed until an action is called, letting the optimizer see the full computation plan.

![Spark application architecture. A client (a PySpark, Scala or SQL program, or a Spark Connect client over gRPC) talks to the driver, one per application, which holds the SparkSession, Catalyst (query to physical plan), the DAG scheduler (job to stages) and the task scheduler (stage to tasks), and tracks partitions and retries failed tasks. Step 1: the driver asks the cluster manager (YARN, Kubernetes or Standalone; Mesos support was removed in Spark 4.0) for resources. Step 2: the cluster manager launches executors. Step 3: the driver sends tasks. Step 4: executors return results. Three illustrative executors, each a JVM on a worker node with four task slots and a memory cache for partitions, exchange data with each other in a shuffle. Each task reads one partition from storage and sources such as S3, ADLS Gen2, GCS, HDFS, Kafka and JDBC. Scaling out means adding executors; the driver is a single process, so collect() on a huge result can run it out of memory.](/assets/images/spk-architecture.svg)

## Who uses it

The Apache Spark project says 80% of the Fortune 500 use it. Netflix uses it for recommendation engines and A/B testing. Uber for real-time fraud detection and pricing. Airbnb for search ranking. Apple for ML pipelines. Goldman Sachs for risk analytics. NASA for scientific data processing.

## The ETL to ELT shift

This is the most important context for understanding Spark's role in 2026.

```
Old: ETL (Spark's birth era)
  Extract ──▶ Transform (Spark) ──▶ Load to DW

Modern: ELT (dbt era)
  Extract ──▶ Load raw to Lake/DW ──▶ Transform (dbt + Snowflake/BigQuery)
```

**Where Spark lost ground:**

| Use Case | Old (Spark ETL) | Modern (ELT) | Winner |
|----------|-----------------|--------------|--------|
| Standard analytics transforms | Spark transforms before loading | Load raw, transform with dbt in warehouse | dbt + Snowflake/BigQuery |
| SQL transformations | SparkSQL | dbt + warehouse SQL | dbt (simpler, cheaper for <1TB) |
| Simple data quality checks | Custom Spark code | dbt tests, Great Expectations | dbt (declarative) |
| Dashboard preparation | Spark SQL jobs | Warehouse views + BI tool | Warehouse (zero extra infra) |

**Where Spark still wins:**

| Use Case | Why Spark Wins | Why Alternatives Fail |
|----------|---------------|----------------------|
| Petabyte-scale data prep | In-memory distributed compute | Warehouse compute costs explode at PB scale |
| Real-time streaming ingestion | Structured Streaming with sub-second latency | Warehouses are batch-oriented |
| ML feature engineering | MLlib + distributed compute at scale | Warehouse UDFs are limited |
| Raw data processing before warehouse | Process unstructured/semi-structured data | Warehouses need structured input |
| Cross-system data fusion | Join data from Kafka + S3 + JDBC + APIs | Warehouses can't read streaming sources directly |
| Cost at massive scale | Spark on Kubernetes is cheaper than warehouse compute for PB-scale | Warehouse per-TB pricing adds up fast |

The pragmatic answer: for teams with <1TB and standard analytics needs, Spark is overkill. Use dbt + Snowflake/BigQuery. For teams processing 10TB+, dealing with streaming, building ML pipelines, or controlling costs at scale, Spark remains essential. Most production architectures use both.

## How Spark scales

| Dimension | Capability |
|-----------|-----------|
| Data Volume | Petabytes per job |
| Cluster Size | Thousands of nodes |
| Concurrent Users | Hundreds of interactive sessions |
| Throughput | Millions of tasks per day |
| Latency | Sub-second (streaming), seconds (SQL), minutes (batch) |

Five scaling mechanisms: in-memory computing (100x faster than MapReduce for iterative algorithms), Catalyst Optimizer (automatic query plan optimization), Tungsten Execution Engine (optimized bytecode and off-heap memory), lazy evaluation (holistic plan optimization), and data partitioning (co-located compute and data).

Scalability limits: small datasets (<1GB) have overhead that makes Spark slower than pandas or DuckDB. Very large shuffle operations are network-bound. Stateful streaming via RocksDB has practical limits around TB scale.

![How spark.table("orders").groupBy("state", "order_date").count() runs. Nothing happens until an action such as write, count or collect starts one job. Stage 1 has 4 tasks, one per input partition (0 to 3), each reading its slice of orders and counting rows per key locally. The shuffle, an Exchange on (state, order_date), writes partial counts to local disk and fetches them over the network: 4 × 3 = 12 transfers. Stage 2 has 3 tasks, one per shuffle partition (0 to 2), each adding up the partial counts and writing the result. 1 action, 1 job, 2 stages, 4 + 3 = 7 tasks. Partition counts are illustrative; the default spark.sql.shuffle.partitions is 200 and adaptive query execution, on by default since Spark 3.2, merges small shuffle partitions.](/assets/images/spk-job-stages.svg)

## Enterprise deployment

| Option | Best For |
|--------|----------|
| Databricks | Enterprise teams wanting managed infra + Unity Catalog + MLflow |
| AWS EMR | AWS-native teams, integration with S3/Glue/Redshift |
| Google Dataproc | GCP-native teams, integration with BigQuery/GCS |
| Azure HDInsight | Azure-native teams, integration with Synapse/Data Lake |
| Kubernetes | Cloud-native teams with existing K8s infrastructure |
| Standalone cluster | Development, small teams, cost-sensitive deployments |

Managed (Databricks, EMR, Dataproc) handles provisioning, scaling, patching, monitoring. Higher cost, lower operational burden. Self-managed (K8s, standalone) gives full control at lower cost but requires a dedicated platform team.

## Connectors and data sources

**Built-in:** Parquet, ORC, JSON, CSV, Avro, Protobuf, JDBC (PostgreSQL, MySQL, Oracle, SQL Server, any JDBC-compliant DB), S3, ADLS Gen2, GCS, Hive, HBase, Cassandra, Kafka, Kinesis, Pub/Sub, Event Hubs, Pulsar, RabbitMQ.

**Ecosystem packages:** Delta Lake (ACID on data lakes), Apache Iceberg (open table format), Apache Hudi (incremental processing on lakes), Snowflake connector, BigQuery connector, Redshift connector, Elasticsearch, MongoDB, Neo4j.

**Cluster managers:** YARN, Kubernetes (native since Spark 2.3), Spark Standalone. Mesos support was removed in Spark 4.0.

## Spark Declarative Pipelines (SDP)

The most significant addition to Spark in years. Introduced in Spark 4.1 (December 2025), SDP adds declarative ETL orchestration directly within Spark.

Before SDP, building Spark ETL required writing Spark code, setting up an external orchestrator (Airflow, Prefect, Dagster), managing dependencies manually, writing retry/checkpoint logic, handling schema validation, and building monitoring dashboards. SDP collapses all of that into the framework itself.

**Core concepts:**

| Concept | Description |
|---------|-------------|
| Streaming Table | Incremental processing from streaming sources (Kafka, Kinesis) |
| Materialized View | Precomputed batch transformation |
| Pipeline | A collection of flows, tables, and views that run together |
| Pipeline Project | Source files (.py/.sql) + spec file (spark-pipeline.yml) |

**Python API:**

```python
from pyspark import pipelines as dp
from pyspark.sql import DataFrame, SparkSession

spark = SparkSession.active()

@dp.table
def orders() -> DataFrame:
    return (
        spark.readStream
        .format("kafka")
        .option("kafka.bootstrap.servers", "localhost:9092")
        .option("subscribe", "orders")
        .load()
    )

@dp.materialized_view
def daily_orders_by_state() -> DataFrame:
    return (
        spark.table("orders")
        .groupBy("state", "order_date")
        .count()
        .withColumnRenamed("count", "order_count")
    )
```

**Before SDP vs after:**

| Before (hand-rolled) | After (SDP) |
|---|---|
| Airflow DAG triggering Spark jobs | No external orchestrator needed |
| Manual dependency tracking | Automatic dependency resolution |
| Custom retry logic | Built-in multi-level retries |
| Manual checkpoint management | Automatic checkpointing |
| ~100+ lines of glue code | ~20 lines of declarative definitions |

**SDP limitations:** Python and SQL only (no Scala yet). Spark-native only (cannot orchestrate non-Spark tasks). Requires Spark 4.1+. Ecosystem is young.

## Spark in the AI era

Spark processes the massive datasets that train ML models. MLlib provides distributed feature engineering (standardization, normalization, hashing, PCA). Feature stores run on Spark (Databricks Feature Store, Feast on Spark). The data flywheel — collect, process, train, serve, collect — runs on Spark.

**LLM data engineering:** pre-processing training data, tokenization and dataset preparation at scale, filtering and deduplication of web-crawled data, quality scoring and curation.

**Real-time ML:** Structured Streaming for real-time feature computation, batch prediction at scale (scoring millions of records), online feature serving via Spark + Redis/Kafka.

**Key integrations:** Databricks (Unity Catalog + MLflow + Spark), Hugging Face (tokenizers/datasets reading from Spark), Ray on Spark (distributed ML training), Spark + PyTorch (Spark for data prep, PyTorch for training).

## Open questions

- How does SDP performance compare to Airflow-orchestrated Spark jobs at scale (10K+ daily runs)?
- What is the adoption rate of SDP in production since Spark 4.1 (December 2025)?
- How does Spark on Kubernetes compare to Databricks in cost and operational overhead for mid-size teams?
- What are the practical limits of Structured Streaming in real-time mode (sub-second latency)?
- How does Spark's SDP interact with external orchestrators — can Airflow/Dagster trigger and monitor SDP pipelines?

---

## References

1. Apache Spark GitHub Repository: https://github.com/apache/spark
2. Spark Declarative Pipelines Programming Guide: https://spark.apache.org/docs/latest/declarative-pipelines-programming-guide.html
3. Spark SQL Programming Guide: https://spark.apache.org/docs/latest/sql-programming-guide.html
4. Spark Data Sources: https://spark.apache.org/docs/latest/sql-data-sources.html
5. Spark MLlib: https://spark.apache.org/mllib/
6. Apache Spark homepage ("80% of the Fortune 500"): https://spark.apache.org/
