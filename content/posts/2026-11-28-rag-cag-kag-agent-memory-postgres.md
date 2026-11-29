---
title: "RAG, CAG and KAG: three ways an agent uses external knowledge, built on one Postgres"
date: 2026-11-28
tags: [ai-agents, agentic-memory, rag, cag, kag, knowledge-graphs, postgresql, pgvector]
series: building-ai-systems
summary: "RAG retrieves passages by vector similarity, CAG preloads a bounded knowledge base into the context and reuses its KV cache, and KAG plans a question as logical steps over a knowledge graph. They solve different problems, and all three can be built on one Postgres with pgvector, full-text search and plain relational tables for entities and edges."
---

A model has two kinds of memory. The first is parametric: what is baked into its weights during training. The second is non-parametric: an external store it can look up, update and audit without retraining. That split comes from the original RAG paper, and it still frames the whole subject.

The diagram below shows the three patterns this note compares. RAG retrieves top-k passages by vector similarity. CAG preloads a small, stable knowledge base into the context once and reuses the precomputed KV cache. KAG builds a knowledge graph, plans the question as logical steps, and answers with a traceable path.

![Three columns. RAG: large, changing knowledge, chunk and embed, retrieve top-k, augment and generate. CAG: stable, bounded knowledge, preload knowledge, precompute KV cache, answer instantly. KAG: expert, multi-hop domains, build knowledge graph, logical-form reasoning, grounded answer.](/assets/images/rag-cag-kag-overview.svg)

Short version:

1. **RAG is the default.** It handles large, changing knowledge. Its weak point is that vector similarity is not relevance, so multi-hop questions and precise facts suffer.
2. **CAG is RAG without the retrieval step, for a bounded base.** It is fast and simple, and it breaks as soon as the knowledge grows past the context window or changes often.
3. **KAG is the expensive one, and the only one that reasons about relationships.** It plans a question as logical forms over a graph, which makes multi-hop answers traceable. It also costs the most to build and maintain.
4. **One Postgres can hold all three.** Pages and chunks with pgvector give you RAG. A versioned prompt cache table gives you CAG. Entities and edges as relational rows give you KAG. The canonical page stays the source of truth in each case.

## The problem all three solve

An agent that answers only from its weights cannot know what your team decided last week, what a term means in your company, or which of three revenue columns finance uses. It also cannot show its work. External knowledge fixes the first problem. The pattern you pick decides how well it fixes the second.

The three patterns differ in one decision: where the knowledge lives at answer time. In RAG it lives in an index and is fetched per question. In CAG it lives in the context, loaded before any question arrives. In KAG it lives in a graph, and the question is planned against that graph before any text is retrieved. Everything else follows from that choice.

## RAG: retrieve, then generate

RAG is the pattern most people mean by agent memory. Lewis and colleagues named it in 2020, pairing a generator with a dense vector index of Wikipedia and training the two together. Modern RAG is simpler than the paper: an instruction-tuned model, an off-the-shelf retriever, and no joint training. The idea survived. The plumbing changed.

The pipeline is familiar. Split documents into chunks. Embed each chunk. Store the embedding with its source page, section and metadata. Embed the question the same way. Retrieve the nearest chunks. Put them in the prompt and generate.

It works because the index is swappable. Edit a page, re-embed its chunks, and the next answer uses the new text. No retraining, no redeploy. That is also why RAG fits large, changing knowledge: the store grows without touching the model.

Its failure modes are well known, and worth naming before building on it.

First, similarity is not relevance. A chunk can be close in vector space and still miss the fact the question needs, especially for numbers, dates and names. Second, a single retrieval step cannot answer a question that needs two facts from two places. The second fact depends on the first, and a single top-k call has no way to know that. Third, retrieval returns passages, not a verdict. If two pages disagree, the model has to notice, and it often does not.

I covered the RAG side of this in more detail in [RAG, GraphRAG, and the enterprise agent wiki](/notes/2026-10-07-rag-graphrag-agent-wiki). The rule from that note still holds here: keep the wiki canonical, and treat the vector index as a derived projection that can be rebuilt.

## CAG: preload it, cache it, skip retrieval

Cache-Augmented Generation comes from Chan and colleagues, in a paper titled "Don't Do RAG" (arXiv:2412.15605, December 2024). The argument is blunt: when the knowledge base is small enough to fit in the context window, do not build a retrieval pipeline. Load every document into the model once, precompute the key-value (KV) cache, and reuse it for every query. The query is appended to the cache. There is no retrieval step at inference time.

That removes two things RAG users complain about: retrieval latency, and retrieval errors. The model sees the whole base at once, so it cannot miss a passage because the retriever ranked it eleventh. The paper reports comparable or better results than RAG on its benchmarks, for bounded knowledge bases.

The limits are the point. CAG only works while the base fits in the context window, and while it changes slowly. Every change means rebuilding the cache. Every query pays for the full context, even a one-line question. And the cache is tied to one model and one prompt layout: change either, and the precomputed state is useless.

There is a practical version of this that most teams actually use, and it is worth separating from the paper. Hosted LLM APIs offer prompt caching, where a long shared prefix is cached by the provider and billed at a lower rate. That gives you much of CAG's benefit without managing KV cache files yourself. What it does not give you is control over invalidation: the provider decides the cache lifetime, and a stale prefix is your problem to detect. In the Postgres design below, CAG is therefore a versioned prompt assembly, not a blob of KV cache in a table.

Use CAG when the knowledge is a stable handbook, a product manual, a policy set, or a FAQ collection that fits comfortably in context and changes in releases rather than daily. Do not use it for a wiki that changes every hour, or for a corpus you have never measured. "Small enough to fit" is a number, not a feeling: count the tokens before you commit to it.

## KAG: plan the question, then retrieve

Knowledge Augmented Generation comes from Ant Group's Knowledge Graph team (Liang and colleagues, arXiv:2409.13731, September 2024). It starts from RAG's weak points in professional domains: vector similarity does not capture numerical, temporal or rule-based relationships, and a flat chunk index cannot do multi-hop reasoning well.

KAG adds a knowledge graph and a reasoning step. Its five parts are: an LLM-friendly knowledge representation, mutual indexing between the graph and the original text chunks, a logical-form-guided hybrid reasoning engine, knowledge alignment through semantic reasoning, and model training for KAG. The part that matters most for this note is the third one.

A question is parsed into a logical form before retrieval starts. A logical form is a small program over the graph: find the entity, follow a typed relation, filter by a condition, then fetch the text that supports the result. The graph supplies the plan. Vector search supplies the passages. Each hop is explicit, so the answer carries a path you can inspect.

The paper reports a relative F1 improvement of 19.6% on HotpotQA and 33.5% on 2WikiMultiHopQA against RAG methods. Those are multi-hop question answering benchmarks, not a general guarantee. Read them as evidence that planning helps where the question needs more than one fact, not as a claim that KAG wins everywhere. It also reports use in Ant Group's e-government and e-health question answering, where a wrong answer has a real cost.

KAG costs more than the other two in every dimension. Someone has to extract entities and typed relations, keep them aligned with the source text, and maintain the schema as the domain changes. A graph with wrong edges is worse than no graph, because the reasoning step trusts it. That is the trade this note keeps coming back to: traceability is bought with curation.

GraphRAG, from Microsoft, is the closest relative. It builds a graph over chunks and summarises communities of entities. KAG differs in that it plans retrieval with logical forms and keeps the graph and the chunks mutually indexed, so a graph step can always point back to the text it came from. I wrote about the GraphRAG side in the wiki retrieval note linked above.

## How they compare

| | RAG | CAG | KAG |
|---|---|---|---|
| Knowledge shape | Large, changing documents | Small, stable, bounded | Expert domain, connected facts |
| Unit of knowledge | Chunk | Whole base, preloaded | Entity and typed relation |
| At answer time | Retrieve top-k, then generate | Append query to cached context | Plan logical form, traverse graph, fetch text |
| Latency | Retrieval plus generation | Lowest, no retrieval step | Highest, several planned steps |
| Freshness | Edit a page, re-embed, done | Rebuild the whole cache | Update graph and chunks together |
| Best question | "What does the page say?" | "Answer from this handbook" | "What changed, what depends on it, who owns the follow-up?" |
| Failure mode | Wrong chunks, missed hops | Base outgrows context, stale cache | Wrong edges, schema drift |
| What you curate | Chunking and ranking | The base and its version | Entities, relations, logical forms |

The table makes the choice look cleaner than it is. In practice the question type decides, not the pattern. A team that only ever asks "what does the runbook say" does not need KAG. A team that asks multi-hop questions every day will keep hitting RAG's ceiling no matter how much they tune retrieval.

## One Postgres, three projections

The rest of this note is a concrete design. One Postgres database holds the canonical knowledge and three derived projections. The canonical page is the source of truth. Each projection can be rebuilt from it.

![One Postgres database with three projections. Canonical pages at the top. Below it, chunks with pgvector and full-text search for RAG, a versioned prompt cache table for CAG, and entities and edges tables for KAG. An MCP service sits in front, and agents reach it through a small set of tools.](/assets/images/rag-cag-kag-postgres-stack.svg)

The MCP layer matters as much as the schema. Agents should not get a database password and invent SQL against these tables. They get a small set of tools: hybrid search, read a page, traverse the graph, and read a cached prompt. That boundary is what makes the memory governable. I described it in [Durable Team Agent Memory with PostgreSQL and MCP](/notes/2026-10-14-postgres-mcp-team-agent-memory), and the same tools serve all three patterns here.

### The canonical tables

Start with pages, chunks, entities and edges. Everything else is derived.

```sql
create extension if not exists vector;
create extension if not exists pg_trgm;

create table pages (
  id          bigint generated always as identity primary key,
  slug        text not null unique,
  title       text not null,
  category    text not null,
  body        text not null,
  status      text not null default 'published'
              check (status in ('draft', 'published', 'archived', 'superseded')),
  owner       text,
  version     int not null default 1,
  updated_at  timestamptz not null default now()
);

create table chunks (
  id          bigint generated always as identity primary key,
  page_id     bigint not null references pages (id) on delete cascade,
  section     text,
  body        text not null,
  embedding   vector(1536),
  search      tsvector generated always as
              (to_tsvector('english', coalesce(body, ''))) stored
);

create table entities (
  id          bigint generated always as identity primary key,
  name        text not null,
  type        text not null,
  page_id     bigint references pages (id) on delete set null,
  unique (name, type)
);

create table edges (
  id          bigint generated always as identity primary key,
  source_id   bigint not null references entities (id) on delete cascade,
  target_id   bigint not null references entities (id) on delete cascade,
  relation    text not null,
  page_id     bigint references pages (id) on delete set null,
  unique (source_id, target_id, relation)
);
```

Two details in that schema deserve a note. First, the embedding dimension is 1536 because that is what the example embedding model produces. Pick the dimension your model actually returns, and do not mix models in one column. Second, every chunk, entity and edge points back to its page. That provenance is what lets an agent cite a source, and what lets you invalidate a projection when the page changes.

### RAG in Postgres: hybrid search, not vector only

Create the vector index and the text index, then combine them. pgvector offers HNSW and IVFFlat. Use HNSW for a read-heavy base where recall matters, and IVFFlat where the table is rebuilt often and build time is the constraint. The operator class must match the distance you query with: `vector_cosine_ops` for cosine distance.

```sql
create index chunks_embedding_idx
  on chunks using hnsw (embedding vector_cosine_ops);

create index chunks_search_idx
  on chunks using gin (search);
```

Hybrid search is a rank fusion, not a single query. Run the vector search and the full-text search, then combine the ranks. Reciprocal Rank Fusion is the usual way: a chunk that ranks well in both lists outranks one that ranks well in only one. The SQL below is simplified, and it is meant to be read as the shape of the query, not copied as production code.

```sql
with vector_hits as (
  select id, row_number() over (order by embedding <=> $1) as rank
  from chunks
  where page_id in (select id from pages where status = 'published')
  order by embedding <=> $1
  limit 20
),
text_hits as (
  select id, row_number() over (order by ts_rank(search, plainto_tsquery('english', $2)) desc) as rank
  from chunks
  where search @@ plainto_tsquery('english', $2)
  order by ts_rank(search, plainto_tsquery('english', $2)) desc
  limit 20
)
select c.id, c.page_id, c.section, c.body,
       1.0 / (60 + coalesce(v.rank, 999))
       + 1.0 / (60 + coalesce(t.rank, 999)) as score
from chunks c
left join vector_hits v on v.id = c.id
left join text_hits t on t.id = c.id
where v.id is not null or t.id is not null
order by score desc
limit 10;
```

Note what the query filters on: only published pages. A retired page should not outrank a current one because its embedding is closer. Status, scope and owner travel with the result, for the same reason. That rule came from the wiki retrieval note, and it applies here without change.

### CAG in Postgres: cache the prompt, not the KV cache

Postgres cannot hold a live KV cache for an external model, and it should not try. What it can hold is the assembled prompt, its hash, its version, and the provider's cache reference. That is enough to know whether the cache is fresh, and to rebuild it when it is not.

```sql
create table prompt_caches (
  id                bigint generated always as identity primary key,
  cache_key         text not null unique,
  model             text not null,
  prompt_hash       text not null,
  prompt_text       text not null,
  source_version    int not null,
  provider_cache_id text,
  expires_at        timestamptz,
  created_at        timestamptz not null default now()
);
```

The rebuild rule is simple. When a source page in the base changes, bump `source_version`, reassemble the prompt, hash it, and store the new row. A query first checks the hash: if it matches the current base, use the cache; if it does not, rebuild before answering. Never answer from a cache whose hash you have not checked.

Two numbers decide whether CAG is worth it. The first is the token count of the base, measured, not guessed. The second is the change rate: how often a rebuild is triggered. If the base is 50,000 tokens and changes twice a month, CAG is cheap. If it is 50,000 tokens and changes twice a day, you are rebuilding a cache more often than you are using it, and RAG would have been simpler.

### KAG in Postgres: entities, edges, and a recursive query

A graph in Postgres does not need a graph database. Two tables and a recursive common table expression cover the traversal KAG needs, at the scale of a team knowledge base. Apache AGE adds openCypher on top of Postgres if you want that query language, but start with plain tables: they are easier to inspect, easier to back up, and available on every managed Postgres.

A two-hop traversal looks like this. Start from one entity, follow edges out, and collect the pages that support each step.

```sql
with recursive hops as (
  select e.id, e.name, e.type, 0 as depth, array[e.id] as path
  from entities e
  where e.name = $1
  union all
  select t.id, t.name, t.type, h.depth + 1, h.path || t.id
  from hops h
  join edges g on g.source_id = h.id
  join entities t on t.id = g.target_id
  where h.depth < 2
    and not t.id = any(h.path)
)
select h.name, h.type, h.depth, p.slug as source_page
from hops h
left join entities e on e.id = h.id
left join pages p on p.id = e.page_id
order by h.depth, h.name;
```

The `path` array stops the traversal from looping back on itself. The depth limit stops it from wandering the whole graph. Both are guardrails, not optimisations: a graph query without a depth limit is a good way to learn how large your graph is, at query time.

A logical form is then a stored plan, not a string the model invents fresh each time. Keep it as data: a sequence of steps, each naming an entity type, a relation, and a filter. The agent fills in the values from the question, runs the traversal, fetches the supporting chunks, and answers with the path attached. If a step returns nothing, the agent says so instead of guessing the missing hop. That is the difference between a grounded answer and a confident one.

Extraction is the hard part, and it is honest to say so. An LLM reads a page and proposes entities and edges, with the source page attached to each one. A person reviews the proposals for the relations that matter: ownership, dependency, definition, supersession. Unreviewed edges stay marked as such, and the reasoning step should treat them as weaker evidence. A graph built by bulk extraction with no review will produce confident, traceable, wrong answers.

### A worked question, through all three

Take the question: "Which policy superseded the refund rule, and what changed?"

RAG embeds the question, retrieves the top chunks about refunds, and generates an answer from them. It may find the new policy, or it may find the old rule and stop there. The answer reads well either way, which is the problem.

CAG answers from the preloaded policy handbook, fast, and with the whole context in view. It works if the handbook is current. If the superseding policy was published after the last cache rebuild, CAG answers confidently from the old text.

KAG parses the question into steps: find the entity for the refund rule, follow the `superseded_by` edge, fetch the new policy page, then fetch the chunk that states what changed. Each step returns a page. The answer cites the path: refund rule, superseded by, new policy. If the edge does not exist, the answer is "I cannot find a superseding policy in the graph", which is a better outcome than a fluent guess.

That is the real comparison. RAG is fast to build and hard to audit. CAG is fast to answer and hard to keep fresh. KAG is slow to build and easy to audit. Pick the property you need most, and accept the cost that comes with it.

## What I would build first

Build RAG first. It is the only pattern that works on day one with no curation, and it covers the most questions. Add CAG second, for one stable base you already know fits in context: a handbook, a runbook set, a policy collection. Add KAG third, for one domain where multi-hop questions are common and wrong answers are costly. Do not build all three at once.

The implementation path, in order:

1. Create the pages and chunks tables, with pgvector and full-text search.
2. Add hybrid search behind one MCP tool, with status filtering.
3. Add optimistic concurrency on page updates, so two agents cannot silently overwrite each other.
4. Add audit fields: who wrote it, which agent, when, from what source.
5. Pick one stable base and add the prompt cache table for it, with hash checking.
6. Add entities and edges for one domain only, with human review of relations.
7. Add the recursive traversal tool and the logical-form plan as data.
8. Add a small read-only UI so non-technical teammates can correct a page without learning SQL.

Each step is useful on its own. None of them needs the next one to justify it.

## What not to do

Do not store embeddings as the source of truth. An embedding is a projection of a page. If the page changes and the embedding does not, the index is lying. Rebuild the projection when the page changes, or accept that your answers are stale.

Do not store KV cache blobs in Postgres. The cache belongs to the model provider, or to a cache service built for that job. Postgres stores the prompt, the hash and the version, which is what you need to decide whether the cache is fresh.

Do not expose the database to agents. The MCP tools are the interface. An agent that can run arbitrary SQL against the memory tables can also read pages it should not see, and can write without going through version checks.

Do not build a graph for everything. Most pages never need to be entities. A page that is only ever read as prose should stay prose. Extract a graph where the relationships are the question, and leave the rest as text.

## References

- Lewis and colleagues, [Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks](https://arxiv.org/abs/2005.11401) (2020)
- Chan and colleagues, [Don't Do RAG: When Cache-Augmented Generation is All You Need for Knowledge Tasks](https://arxiv.org/abs/2412.15605) (2024)
- Liang and colleagues, [KAG: Boosting LLMs in Professional Domains via Knowledge Augmented Generation](https://arxiv.org/abs/2409.13731) (2024)
- [pgvector](https://github.com/pgvector/pgvector)
- [Apache AGE](https://github.com/apache/age)
- [Model Context Protocol](https://modelcontextprotocol.io/)
- Earlier notes on this site: [RAG, GraphRAG, and the enterprise agent wiki](/notes/2026-10-07-rag-graphrag-agent-wiki), [Durable Team Agent Memory with PostgreSQL and MCP](/notes/2026-10-14-postgres-mcp-team-agent-memory), [NVIDIA Auto Ontology, and why our agent knowledge layer is a wiki instead](/notes/2026-11-04-nvidia-auto-ontology-vs-agent-wiki)
