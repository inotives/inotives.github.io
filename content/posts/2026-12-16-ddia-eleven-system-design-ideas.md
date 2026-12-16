---
title: "Eleven system design ideas from Designing Data-Intensive Applications, tried on my laptop"
date: 2026-12-16
tags: [system-design, databases, distributed-systems, transactions, indexing, data-engineering, ddia]
summary: "Eleven ideas from Designing Data-Intensive Applications, the book by Martin Kleppmann and Chris Riccomini, each with one of its examples, an illustration and, where I could, a small test. Two doctors left nobody on call in 200 rounds out of 200. One index made a lookup 19,800 times faster and a million inserts 18 times slower. An LSM-tree took writes 6 times faster than a B-tree and read at half the speed. Also covers why systems break, shipping without downtime, scaling out, joins and services that retry."
series: data-engineering
---

# Eleven system design ideas from Designing Data-Intensive Applications, tried on my laptop

I was recently introduced to *Designing Data-Intensive Applications*, the book with the wild boar on the cover. Martin Kleppmann wrote the first edition in 2017. The [second edition](https://martin.kleppmann.com/2026/03/24/designing-data-intensive-applications-2e.html), with Chris Riccomini, came out this year and runs to 670 pages.

These notes cover eleven ideas from it. The headings are a study list, not chapter titles, so each section names the chapter it belongs to. I retell one of the book's examples in each, with my own drawings. A claim like "databases may lose updates" is easier to believe when you can watch it happen, so I also ran small versions of the examples on a Mac. The [scripts are in the repo](https://github.com/inotives/inotives.github.io/tree/master/notes/researches/2026-12-16--ddia-lab).

| # | Idea | Chapter | One line to remember |
|---|---|---|---|
| 1 | Every system is the same diagram | 1 | Know which box holds the truth |
| 2 | Reliable, scalable, maintainable | 2 | Put numbers on the load first |
| 3 | Why systems break | 2, 9 | Faults are normal, failures are optional |
| 4 | Ship without breaking prod | 5 | Old and new code run together |
| 5 | Scale out, not up | 2, 6, 7 | Only when one machine isn't enough |
| 6 | SQL or NoSQL? | 3 | Count the joins |
| 7 | Transactions | 8 | Check your isolation level |
| 8 | Indexes | 4 | Reads get faster, writes get slower |
| 9 | LSM-trees and B-trees | 4 | Write-heavy or read-heavy? |
| 10 | The right database for the question | 1, 4 | One row, or a column of millions? |
| 11 | How services talk | 5 | Every call can be lost |

## 1. Every system is the same diagram

Take any backend and you'll find most of the same parts: a database, a cache, a search index, a queue, and some jobs that crunch data in the background. An online shop and a bank differ in which boxes they use and how the boxes connect.

![Diagram. Users call your stateless service code. It talks to a database (find it again later), a cache (skip repeating slow work), a search index (find by keyword or meaning) and a queue or log (react to it later). Batch and stream jobs read the log and build derived copies such as the warehouse, which answers questions about everything. The database is the system of record; the cache, search index, queue and warehouse hold copies and messages that come from it.](/assets/images/ddia-same-diagram.svg)

The distinction I found most useful is between a **system of record** and **derived data**. The system of record holds the truth. A cache, a search index or a warehouse table is derived: lose it, and you can rebuild it.

Once you connect several of these, you've built a new data system, and its guarantees are your job. If a customer changes their address and the cache still shows the old one, none of the individual products is broken. Your design is.

When I look at a new architecture now, I ask which box is the truth and how every copy gets updated.

## 2. Reliable, scalable, maintainable

- **Reliable**: it keeps working when something goes wrong.
- **Scalable**: it has a plan for more load.
- **Maintainable**: people who didn't build it can run it and change it.

"Scalable" means nothing until you describe the load. The book's example is a social network's home timeline. People publish 5,700 posts a second on average, each person follows 200 others, and 10 million are online.

![Two bars to scale. Building the timeline on every read: 10 million people polling every 5 seconds is 2 million reads a second, each looking up 200 accounts, 400 million lookups a second. Writing each post into every follower's timeline: 5,700 posts a second copied to 200 timelines is 1.14 million writes a second. An account with 100 million followers breaks the second plan, so those posts are fetched at read time and merged in.](/assets/images/ddia-timelines.svg)

Building each timeline when someone opens the app costs 400 million lookups a second. Copying each post into its followers' timelines as it's published costs 1.14 million writes. That's 350 times less work for the same feature, because people read far more often than they post.

Then a celebrity posts, and one write becomes 100 million. So the practical design is a mix: copy ordinary posts ahead of time, and fetch celebrity posts when someone reads.

You can't see any of this from the feature description. It comes from three numbers: posts per second, reads per second, and followers per person.

## 3. Why systems break

The book separates a **fault** (one part misbehaves) from a **failure** (the whole system stops doing its job). You can't prevent faults, so you design so they don't turn into failures.

**Hardware** faults are routine at scale. A [study of about 100,000 disks](https://www.usenix.org/legacy/event/fast07/tech/schroeder/schroeder_html/index.html) found 2 to 4% replaced each year. With 10,000 disks, that's about one a day. Disks mostly fail independently, so keeping copies works.

**Software** faults hit every machine at once. On 30 June 2012, a leap second triggered a Linux kernel bug, and [servers running Java, MySQL and Hadoop got stuck](https://www.somebits.com/weblog/tech/bad/leap-second-2012.html) around the world. Copies don't help when every copy has the same bug.

**People** make mistakes, often in configuration. The book treats this as a design problem: gradual rollouts, quick rollback, and reviews that don't hunt for someone to blame.

A system can also be up and still feel broken. Suppose each backend call has a 1% chance of taking a second.

![Bar chart of the share of pages that hit at least one slow backend call, when each call is slow 1% of the time. 1 call: 1%. 5 calls: 4.9%. 10 calls: 9.6%. 25 calls: 22.2%. 50 calls: 39.5%. 100 calls: 63.4%. A simulation gave 63.0% at 100 calls.](/assets/images/ddia-tail-latency.svg)

A page that needs 100 of those calls is slow 63% of the time. In my simulation, a single call averaged 30 ms. That average hides the problem, which is why the book tells you to watch percentiles. Here the median was 20 ms and the 99th percentile was 804 ms.

## 4. Ship without breaking prod

Nobody upgrades every server at the same instant. In a **rolling upgrade** you replace a few at a time, so old and new code run side by side against the same database. That needs compatibility in both directions:

- **Backward**: new code can read what old code wrote. This is the easy one, since you know the old format.
- **Forward**: old code can read what new code wrote, and must leave alone the parts it doesn't recognise.

![Flow during a rolling upgrade. 1: new code writes a record with name, interests and photo_url to the database. 2: old code reads it, knows only name and interests, and skips photo_url. 3: old code writes the record back without photo_url, overwriting the good record. Backward compatible means new code reads old data. Forward compatible means old code reads new data and keeps the fields it does not know.](/assets/images/ddia-rolling-upgrade.svg)

In the book's example, new code saves a profile with a new `photo_url` field. An old server loads the profile, changes something else and saves it. The photo is gone, with no error anywhere. It took two small Python classes to reproduce.

Formats such as Protocol Buffers and Avro give you rules for this. In Protocol Buffers, every field has a number. You can add fields with new numbers, and you never reuse an old number. They're also smaller: Kleppmann's [comparison](https://martin.kleppmann.com/2012/12/05/schema-evolution-in-avro-protocol-buffers-thrift.html) encodes one record in 82 bytes of JSON and 33 bytes of Protocol Buffers.

For a database change, I'd do it in steps: add the new column, deploy code that handles both shapes, then remove the old column in a later release.

## 5. Scale out, not up

This heading is stronger than the book. Scaling **up** means a bigger machine. Scaling **out** means more machines, each holding part of the data.

![Two panels. Scale up: one machine grows from 8 cores and 64 GB to 128 cores and 2 TB, the same code, joins and transactions still work, but price climbs faster than size and there is one machine to lose. Scale out: three nodes hold users A to H, I to Q and R to Z, and each also holds a copy of another node's data. You now own choosing the split, hot keys, stale copies, failover, and joins or transactions that cross nodes. Machine sizes are illustrative.](/assets/images/ddia-scale-up-out.svg)

Scaling out takes two techniques, and they're usually combined:

- **Replication** keeps copies of the same data on several machines. You survive losing one and can spread reads. A copy can lag, so a user might save a comment, refresh, and not see it.
- **Sharding** splits the data so each machine owns part of it. Writes spread out too. Choose a poor split and one shard gets all the traffic.

The book's warning is that no general design fits every load. Its example compares a system handling 100,000 requests a second of 1 kB each with one handling 3 requests a minute of 2 GB each. Both move 100 MB a second, and they'd look nothing alike.

My order would be: fix the slow query, then buy a bigger machine, then add read copies, and shard last. A single modern server goes a long way, and everything on it can still be joined in one query.

## 6. SQL or NoSQL? Count the joins

The book's example is a résumé, like a LinkedIn profile. One person has several jobs, schools and contact links. That's a tree, and a tree fits in one JSON document.

The region they live in is different. Thousands of people share it. Store it as text in each profile and you have thousands of copies. Store it once and you need a join.

![Diagram and results for 200,000 made-up profiles in Postgres 17. As tables: users links to positions, education and contact, and to a shared regions table. As a document: one JSON object holds name, region, positions, education and contact. Reading one profile took 439 microseconds and 4 queries with tables, 108 microseconds and 1 query with a document. Renaming a region changed 1 row with tables and 400 documents.](/assets/images/ddia-resume-joins.svg)

Reading a whole profile was 4 times faster as a document, because everything sits in one place. Renaming a region touched one row in tables and 400 documents.

So count the joins:

- **Mostly one-to-many, loaded whole**: a document database fits.
- **Many things pointing at shared things**: use a relational database.
- **Connections all the way down**, like "friends of friends who work at X": look at a graph database.

The choice isn't as strict as it was. Both halves of my test ran in Postgres, which stores JSON documents happily, and MongoDB can join.

## 7. Database transactions, and why they matter

A transaction groups several reads and writes so they all happen or none do. If the power fails halfway through a transfer, the money isn't gone from one account and missing from the other.

That part is well known. Less obvious is what happens when two transactions run together. The book's example is a hospital where at least one doctor must stay on call. Two doctors feel ill and click "leave" at the same moment.

![Timeline. Doctor A and doctor B each count two people on call, decide that is enough to leave, and commit. Both commits are accepted and nobody is on call. In 200 forced rounds on Postgres 17, repeatable read ended with nobody on call 200 times. Serializable broke the rule 0 times, because one doctor was told to retry every time.](/assets/images/ddia-write-skew.svg)

Each transaction is correct alone. Each checked the rule first. Together they break it, and the database reports success. This is called **write skew**.

Databases offer **isolation levels**, which set how much concurrent transactions can affect each other. At Postgres's "repeatable read", the rule broke in all 200 of my rounds. At "serializable", it never did, because Postgres cancelled one of the two and asked it to retry. I forced the bad timing, so read that as "possible", not "usual".

A simpler one is the **lost update**. Eight workers each added 1 to a counter 250 times, by reading the value and writing back value + 1:

| Method | Expected | Got |
|---|---|---|
| Read, then write, at the default level | 2,000 | 253 |
| `UPDATE ... SET v = v + 1` | 2,000 | 2,000 |
| `SELECT ... FOR UPDATE`, then write | 2,000 | 2,000 |

The first row is how most people would write it through an ORM, and [read committed is Postgres's default](https://www.postgresql.org/docs/current/transaction-iso.html). I'd search a codebase for that pattern before anything else in this list.

## 8. Indexes make reads fast

The book starts with a database made of two shell functions. One appends `key,value` to a file. The other searches the file for the last line with that key:

```bash
db_set () { echo "$1,$2" >> database.log; }
db_get () { grep "^$1," database.log | sed -e "s/^$1,//" | tail -n 1; }
```

Writing is about as fast as writing can be. Reading scans everything: on my Mac, 79 ms with 1 million entries and 324 ms with 5 million. An index fixes that by storing extra information about where things are.

![Two bar charts from SQLite. Finding one value in 5 million rows took 128 milliseconds with no index and 0.0065 milliseconds with one, about 19,800 times faster. Inserting 1 million rows took 0.6 seconds with no index, 10.8 with one, 23.7 with two, 32.9 with three, 42.1 with four and 50.6 with five.](/assets/images/ddia-index-cost.svg)

In SQLite, an index took a lookup from 128 ms to 0.0065 ms. But every insert now has to update the index too. One index made a million inserts 18 times slower, and five made them 83 times slower. That's a hard case, with random values and a small cache, but the direction holds everywhere.

It's why databases don't index every column for you. You pick indexes from the queries you run, and you drop the ones nobody uses.

## 9. LSM-trees vs B-trees

Most databases store their data in one of these two structures.

A **B-tree** is a tree of fixed-size pages. To change a value, walk down to the right page and update it. Postgres, MySQL and SQLite use them.

An **LSM-tree** collects writes in memory, then saves them as sorted files that never change. A background job merges the files. RocksDB and Cassandra work this way.

![Diagram and results. A B-tree walks down from a root page to a leaf page and edits it in place. An LSM-tree adds writes to a sorted in-memory table, flushes sorted files and merges them in the background; reads check memory, then files from new to old, with Bloom filters skipping most files. With 10 million random keys, random inserts per second: B-tree (LMDB) 184 thousand, LSM (RocksDB) 1,109 thousand. Reading one key: 1.32 against 2.78 microseconds. Asking for a missing key: 1.08 against 0.49 microseconds. Size on disk: 1,882 against 1,272 MB.](/assets/images/ddia-btree-lsm.svg)

The book's rule of thumb is that LSM-trees suit heavy writing and B-trees suit heavy reading. My test agreed. The LSM-tree took random inserts 6 times faster and used a third less disk. The B-tree read existing keys about twice as fast.

The exception was asking for a key that doesn't exist, where the LSM-tree won. It keeps a **Bloom filter** for each file: a small summary that can say "definitely not in here" without opening the file.

One early result was misleading. My first B-tree was SQLite, which wrote 325 GB to disk to store about 1.2 GB. That came from SQLite's journal and my small commits. LMDB, also a B-tree, wrote 1.9 GB with no journal and no forced syncs. Stopping at the first result would have blamed the data structure for one product's settings. The book says much the same about benchmarks: test with your own workload.

## 10. The right database for the question

Some questions touch one record: show me order 1234. Others touch millions: what did we sell last month, by region? The book calls the first kind **operational** (OLTP) and the second **analytical** (OLAP).

Its example for the second is a grocery chain's sales table, with a row for every item sold and often more than 100 columns. A typical question needs three or four of those columns, but a lot of rows.

![Diagram and results for five million rows with seven columns. By row (SQLite), a scan drags whole rows along. By column (DuckDB), a scan reads only the two columns it needs. Summing one column while filtering on another took 138 milliseconds by row and 5.2 milliseconds by column on one thread. Fetching one full row by id took 7 microseconds by row and 265 microseconds by column.](/assets/images/ddia-row-column.svg)

Storing the data column by column means the query reads only what it needs, and similar values compress well. The column store answered the big question 26 times faster and took a fifth of the disk space. It was also about 39 times slower at fetching one row.

This is why companies copy data from the app database into a warehouse. I've written about that side in [OLAP vs open table formats](/notes/2026-09-22-olap-vs-open-table-formats) and the [DuckDB pipeline](/notes/2026-09-23-duckdb-local-first-olap-pipeline) notes. Other questions have their own stores: full-text indexes for words, vector indexes for meaning, graph databases for connections.

Start with the question you ask most. And start with one database, because each extra one is another copy to keep in step (see idea 1).

## 11. How services talk to each other

Services can call each other directly, with REST or RPC, or leave messages in a queue or log.

RPC tries to make a call to another machine look like a local function call. The book argues that's misleading. A local call returns, fails or never ends. A network call has a fourth outcome: no answer, and you can't tell whether the work was done.

![Sequence and simulation. Your service asks the payment service to charge 20 dollars with key 7f3a. The payment is charged but the reply is lost, so your service times out and retries with the same key. The payment service has seen 7f3a, does nothing and answers ok. In a simulation of 10,000 payments with 1% of requests and 2% of replies lost, retries without a key made 10,215 charges and retries with a key made 10,000.](/assets/images/ddia-rpc-retry.svg)

If you don't retry, some payments never happen. If you do, some happen twice: 215 times in my simulation of 10,000. The fix is an **idempotency key**. The caller sends a unique id with the request, and the receiver ignores an id it has already handled. [Stripe's API](https://docs.stripe.com/api/idempotent_requests) works this way.

| | Direct call (REST, RPC) | Message (queue, log) |
|---|---|---|
| Caller waits for the answer | Yes | No |
| Receiver is down | The call fails | The message waits |
| Several receivers | One call each | They all read the same message |
| Good for | "I need the answer now" | "This happened, react when you can" |

Messages don't remove the duplicate problem. Many queues deliver the same message twice after a crash, so the receiver still has to cope.

The second edition also covers **durable execution**, where tools such as Temporal record each step of a workflow so it can resume after a crash. The steps that call other services still need to be safe to repeat.

## What ties them together

Most of the eleven are the same trade seen from different sides. A precomputed timeline, an index, a cache and a warehouse all do extra work on writing so that reading is cheap, and each one is a copy that can go stale. The other recurring theme is that two things happen at once: two versions of the code, two doctors, two retries.

If you only act on one, check the isolation level your database runs at, then look for code that reads a value and writes it back. It's the cheapest of these bugs to find, and it doesn't show up in the logs.

## Caveats

- **This isn't a summary of the book.** It's eleven ideas out of 670 pages, and it skips consensus, clocks, and batch and stream processing.
- **The examples are retold in my own words**, checked against public reader notes and the sources the authors cite, not quoted from the pages. If a detail differs, trust the book.
- **The tests are small and run on one Mac** (Apple M5, 24 GB). Everything fits in memory, and I chose workloads that show each effect. The ratios will be different on your hardware.
- **The products differ in more than one way.** SQLite and DuckDB, or LMDB and RocksDB, aren't identical apart from the idea being tested.

## References

- Martin Kleppmann and Chris Riccomini, [Designing Data-Intensive Applications, 2nd edition](https://martin.kleppmann.com/2026/03/24/designing-data-intensive-applications-2e.html), O'Reilly, 2026 ([book site](https://dataintensive.net/), [references by chapter](https://github.com/ept/ddia2-references))
- Lis Barreto, [DDIA #2: Defining Nonfunctional Requirements](https://dev.to/lis-r-barreto/ddia-2-defining-nonfunctional-requirements-3689), reader notes on chapter 2
- Jeffrey Dean and Luiz André Barroso, [The Tail at Scale](https://research.google/pubs/the-tail-at-scale/), 2013
- Bianca Schroeder and Garth Gibson, [Disk failures in the real world](https://www.usenix.org/legacy/event/fast07/tech/schroeder/schroeder_html/index.html), FAST 2007
- Nelson Minar, [Leap second crashes half the internet](https://www.somebits.com/weblog/tech/bad/leap-second-2012.html), 2012
- Martin Kleppmann, [Schema evolution in Avro, Protocol Buffers and Thrift](https://martin.kleppmann.com/2012/12/05/schema-evolution-in-avro-protocol-buffers-thrift.html), 2012, and [Hermitage](https://github.com/ept/hermitage), tests of isolation levels across databases
- PostgreSQL docs, [Transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html)
- Stripe docs, [Idempotent requests](https://docs.stripe.com/api/idempotent_requests)
- [Lab scripts for this post](https://github.com/inotives/inotives.github.io/tree/master/notes/researches/2026-12-16--ddia-lab)
