---
title: "DDIA lab: small tests behind the eleven-ideas post"
date: 2026-12-16
---

# DDIA lab

Scripts behind `content/posts/2026-12-16-ddia-eleven-system-design-ideas.md`. Run on an Apple M5 Mac with 24 GB of memory.

```bash
python3 -m venv v && ./v/bin/pip install rocksdict lmdb duckdb psycopg2-binary
docker run -d --rm --name ddia-lab-pg -e POSTGRES_PASSWORD=lab -p 127.0.0.1:55432:5432 postgres:17-alpine
```

| Script | What it tests | Result |
|---|---|---|
| `sim.py` | Tail latency, timeline arithmetic, lost fields, payment retries | 63.0% of pages slow at 100 calls; 10,215 charges for 10,000 payments |
| `transactions.py` | Write skew and lost updates (Postgres) | 200 of 200 rounds broken at repeatable read, 0 at serializable; 253 of 2,000 counts kept |
| `resume.py` | Tables against a JSON document (Postgres) | 439 against 108 µs to read; 1 against 400 records to rename |
| `store.py` | Log file database, index cost, row against column storage | 128 ms scan, 6.5 µs with an index; 0.6 to 50.6 s for 1M inserts with 0 to 5 indexes |
| `btree_vs_lsm.py lmdb 10000000` (or `lsm`, `btree`, `btree16`) | B-tree against LSM-tree | 184k against 1,109k inserts a second; 1.32 against 2.78 µs a read |

Notes:

- `btree` is SQLite. It wrote 325 GB to disk for 1.16 GB of data, because it journals every page and commits 1,000 random rows at a time. That is SQLite's journaling, not B-trees in general, so the post uses LMDB.
- `btree_vs_lsm.py` reads disk counters through macOS `proc_pid_rusage`, so it is macOS only.
- The scripts write several GB of data files to the current folder. Delete them afterwards.
