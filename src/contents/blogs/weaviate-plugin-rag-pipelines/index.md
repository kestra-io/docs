---
title: "Durable RAG Pipelines with Kestra and Weaviate"
description: "The Weaviate team rewrote the Kestra Weaviate plugin. Build RAG pipelines that survive failures, stay auditable, and compress vectors at scale."
date: 2026-12-09T10:00:00
category: Solutions
author:
  name: Martin-Pierre Roset
  linkedin: https://www.linkedin.com/in/martin-pierre-roset/
  image: "mproset"
image: ./main.webp
---

The Weaviate team rewrote the [Weaviate plugin](/plugins/plugin-weaviate) for Kestra on their Java client v6. [Plugin 2.1.0](https://github.com/kestra-io/plugin-weaviate/releases/tag/v2.1.0) replaces raw GraphQL queries with typed searches, moves queries and batch inserts to gRPC, and adds server-side batching, vector quantization, and multi-tenancy. Weaviate deprecated GraphQL in favor of its native client libraries and APIs, which perform better, so the plugin dropped it too.

[Plugin 2.3.0](https://github.com/kestra-io/plugin-weaviate/releases/tag/v2.3.0) adds nine search options to `Query` and two tasks, `Update` and `ReferenceCreate`.

## What the Weaviate team changed

The rewrite landed in two pull requests, [#144](https://github.com/kestra-io/plugin-weaviate/pull/144) and [#145](https://github.com/kestra-io/plugin-weaviate/pull/145):

- `Query` takes a `searchType` (`FETCH_OBJECTS`, `BM25`, `HYBRID`, `NEAR_TEXT`, or `NEAR_VECTOR`) with `query`, `vector`, `filters`, and `returnProperties`, instead of a GraphQL string. Queries and batch inserts go over gRPC.
- `BatchCreate` has five batching modes, including server-side batching, and returns `insertedCount`, `failedCount`, and the `errors` for rejected objects.
- `SchemaCreate` adds vector quantization, multi-tenancy, per-property index options, and collections defined in Weaviate's own JSON.

A third pull request, [#154](https://github.com/kestra-io/plugin-weaviate/pull/154), shipped in 2.3.0. See [Search options added in 2.3.0](#search-options-added-in-230).

The [plugin docs](/plugins/plugin-weaviate) include a full example flow that uses every task and option.

:::alert{type="warning"}
2.1.0 has breaking changes. GraphQL queries no longer work, query rows change from `{ClassName: {...}}` to `{uuid, properties, metadata}`, and the plugin needs Weaviate 1.32 or later. See [Upgrading](#upgrading-from-the-graphql-plugin) below.
:::

## A RAG pipeline that survives failures

A RAG pipeline is two flows: one keeps the knowledge base in Weaviate current, the other answers questions from it. The ingest flow does most of the work, so it's where failures need handling.

For this example, the knowledge base is the 35 pages of the Kestra docs under "Workflow components", split into 373 chunks of about 1,500 characters. Weaviate computes the vectors itself through its `text2vec-ollama` module, with the `nomic-embed-text` model. The ingest flow runs every night:

![The topology of the docs_ingest flow: the nightly trigger, then create_collection, chunk, to_ion, load, the stop_on_rejects check with its fail task, prune, and summary](./ingest-topology.webp)

```yaml
id: docs_ingest
namespace: ai.weaviate

concurrency:
  limit: 1
  behavior: QUEUE

triggers:
  - id: nightly
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "0 2 * * *"

tasks:
  - id: create_collection
    type: io.kestra.plugin.weaviate.SchemaCreate
    url: "{{ vars.weaviate_url }}"
    skipIfExists: true
    retry:
      type: exponential
      interval: PT30S
      maxInterval: PT10M
      maxAttempts: 5
    definition: |
      {
        "class": "KestraDocs",
        "properties": [
          { "name": "title", "dataType": ["text"] },
          { "name": "section", "dataType": ["text"] },
          { "name": "text", "dataType": ["text"] },
          { "name": "url", "dataType": ["text"], "tokenization": "field", "indexSearchable": false },
          { "name": "ingestRun", "dataType": ["text"], "tokenization": "field", "indexSearchable": false }
        ],
        "vectorConfig": {
          "content": {
            "vectorizer": {
              "text2vec-ollama": {
                "apiEndpoint": "http://localhost:11434",
                "model": "nomic-embed-text",
                "properties": ["title", "section", "text"]
              }
            },
            "vectorIndexType": "hnsw",
            "vectorIndexConfig": { "rq": { "enabled": true, "bits": 8, "rescoreLimit": 200 } }
          }
        }
      }

  - id: chunk
    type: io.kestra.plugin.scripts.python.Commands
    namespaceFiles:
      enabled: true
      include:
        - docs/**
        - chunk_docs.py
    env:
      EXECUTION_ID: "{{ execution.id }}"
    commands:
      - python3 chunk_docs.py
    outputFiles:
      - chunks.jsonl

  - id: to_ion
    type: io.kestra.plugin.serdes.json.JsonToIon
    from: "{{ outputs.chunk.outputFiles['chunks.jsonl'] }}"

  - id: load
    type: io.kestra.plugin.weaviate.BatchCreate
    url: "{{ vars.weaviate_url }}"
    className: KestraDocs
    objects: "{{ outputs.to_ion.uri }}"
    uuidKey: id
    mode: RATE_LIMIT
    objectsPerMinute: 1200
    failOnError: false
    retry:
      type: exponential
      interval: PT30S
      maxInterval: PT10M
      maxAttempts: 5

  - id: stop_on_rejects
    type: io.kestra.plugin.core.flow.If
    condition: "{{ outputs.load.failedCount > 0 }}"
    then:
      - id: fail
        type: io.kestra.plugin.core.execution.Fail
        errorMessage: "Weaviate rejected {{ outputs.load.failedCount }} chunks, so stale chunks were kept. First error: {{ outputs.load.errors[0].message }}"

  - id: prune
    type: io.kestra.plugin.weaviate.Delete
    url: "{{ vars.weaviate_url }}"
    className: KestraDocs
    filters:
      - property: ingestRun
        operator: NOT_EQUAL
        value: "{{ execution.id }}"

  - id: summary
    type: io.kestra.plugin.core.log.Log
    message: "Upserted {{ outputs.load.insertedCount }} chunks ({{ outputs.load.mode }}), deleted {{ outputs.prune.deletedCount }} stale chunks."
```

The variables, labels, task runner, and `grpcPort` of our local setup are left out above. Four choices make the flow safe to run again and again:

- The chunking script derives each chunk's ID from its page, section, and position. With `uuidKey: id`, a rerun replaces each chunk instead of adding a copy, so a retry or a manual rerun never duplicates the knowledge base.
- Every task that calls Weaviate retries. Weaviate restarts during upgrades, and embedding providers return rate-limit errors. An exponential retry waits 30 seconds, then a minute, then two, up to 10 minutes between attempts.
- `mode: RATE_LIMIT` caps the load at 1,200 objects a minute, which keeps a hosted vectorizer under its quota. With a local model, the default `AUTO` mode is faster.
- Each run stamps its chunks with its execution ID. `prune` then deletes the chunks with an older stamp, which belong to pages that no longer exist. If Weaviate rejected any chunk, `stop_on_rejects` fails the execution before `prune`, so a bad run never deletes content it failed to replace.

To check the retries, we stopped Weaviate for 51 seconds and started the flow. `create_collection` failed twice, passed on its third attempt once Weaviate was back, and the rest of the run finished without anyone touching it:

![The logs of the docs_ingest execution: create_collection succeeded on attempt 3 of 3 once Weaviate was back, then chunk loaded the 35 pages and produced 373 chunks](./ingest-retry.webp)

To check the pruning, we deleted the page on disabling tasks from the knowledge base and ran the flow again: it upserted 369 chunks and deleted the page's 4 stale ones.

The second flow answers a question. `Query` runs a hybrid search, which blends keyword and vector search, and an Ollama model writes the answer from the eight best chunks:

```yaml
id: docs_ask
namespace: ai.weaviate

inputs:
  - id: question
    type: STRING
    defaults: How do I retry a failed task with exponential backoff?

tasks:
  - id: retrieve
    type: io.kestra.plugin.weaviate.Query
    url: "{{ vars.weaviate_url }}"
    className: KestraDocs
    searchType: HYBRID
    query: "{{ inputs.question }}"
    alpha: 0.6
    targetVector: content
    limit: 8
    returnProperties: [title, section, url, text]
    returnMetadata: [SCORE]
    fetchType: FETCH

  - id: answer
    type: io.kestra.plugin.ai.completion.ChatCompletion
    provider:
      type: io.kestra.plugin.ai.provider.Ollama
      endpoint: http://localhost:11434
      modelName: llama3.2:3b
    messages:
      - type: SYSTEM
        content: |
          Answer the question in a few sentences, using only the numbered context. Name the exact
          properties and values to set, as written in the context, and do not write code blocks. End with
          the URLs of the context entries you used. If the context does not contain the answer, say so.
      - type: USER
        content: |
          Context:
          {% for row in outputs.retrieve.rows %}
          [{{ loop.index }}] {{ row.properties.title }} / {{ row.properties.section }} ({{ row.properties.url }})
          {{ row.properties.text }}
          {% endfor %}

          Question: {{ inputs.question }}

outputs:
  - id: answer
    type: STRING
    value: "{{ outputs.answer.textOutput }}"
  - id: sources
    type: JSON
    value: "{{ outputs.retrieve.rows | jq('[.[] | {score: .metadata.score, page: .properties.title, section: .properties.section, url: .properties.url}]') | first }}"
```

We asked the default question, "How do I retry a failed task with exponential backoff?". The eight chunks all came from the retries page, from "Retry options" (score 1.00) down to "Timeout vs. Max Retry Duration" (0.60). The answer named `type: exponential` with `interval` and `maxInterval`, and mentioned `delayFactor`, which matches the docs.

The limit matters. With `limit: 5`, the section that documents `interval`, `maxInterval`, and `delayFactor` was the seventh result and didn't make the cut, and the model invented a YAML block instead. Checking what was retrieved, and not only the answer, is how you catch that.

## Observability and governance

Kestra keeps a record of every run of these flows: who or what started it, the inputs, each task's attempts and duration, and the outputs. For a RAG pipeline, that covers:

- What was loaded: `BatchCreate` returns `insertedCount`, `failedCount`, and an `errors` list with the reason for each rejected object, plus `mode` and `requestCount` for how the objects were sent. `Delete` returns `deletedCount` and `success`, which is false when it stopped before deleting every match.
- What an answer was based on: `docs_ask` stores the question, the chunks it retrieved with their scores and URLs, and the answer, in the execution's outputs. When someone asks why the assistant said something, the context it saw is still there.
- What the model did: the `ChatCompletion` task adds an artifact to the execution with the provider, the model, the answer, and the tokens it used.
- Who can change it: API keys for Weaviate and for embedding providers are Kestra [secrets](/docs/concepts/secret), passed to Weaviate in `headers`. In Kestra Enterprise, the `ai.weaviate` namespace gets its own [RBAC](/docs/enterprise/auth/rbac) permissions, and the [audit logs](/docs/enterprise/governance/audit-logs) record every change to these flows.

In our run of `docs_ask`, the answer took 1,557 input and 261 output tokens:

![The Artifacts tab of the docs_ask execution: provider Ollama, model llama3.2:3b, the answer, and 1,557 input and 261 output tokens](./ask-artifacts.webp)

The small model also got a detail wrong: it said retries stop once `maxInterval` is exceeded, while the docs say it caps the wait between attempts. A larger model avoids most of these, and the stored context and answer let you find the ones it doesn't.

Multi-tenancy keeps teams' data apart. With `SchemaCreate.multiTenancy`, each tenant's objects live in their own shard. `BatchCreate`, `Query`, and `Delete` then need a `tenant`, and only see that tenant's objects:

```yaml
- id: create_notes
  type: io.kestra.plugin.weaviate.SchemaCreate
  className: TeamNotes
  skipIfExists: true
  multiTenancy:
    autoTenantCreation: true
    autoTenantActivation: true
    tenants: [platform, data]

- id: platform_notes
  type: io.kestra.plugin.weaviate.Query
  className: TeamNotes
  tenant: platform
  searchType: NEAR_TEXT
  query: "{{ inputs.question }}"
```

A tenant that isn't in use can be set to inactive, which frees its memory, or offloaded to cloud storage until someone needs it again. See Weaviate's [tenant states](https://docs.weaviate.io/weaviate/starter-guides/managing-resources/tenant-states).

## Compressing vectors when volumes grow

Weaviate keeps its vector index in memory. A 768-dimension vector in float32 takes 3 KB, so 10 million of them need about 30 GB of RAM before the index itself. Quantization stores a compressed copy in memory instead, and Weaviate re-scores the best candidates with the full vectors to keep recall close to the uncompressed index. `SchemaCreate.quantization` sets it when the collection is created:

| `type` | Memory saved | Notes |
|---|---|---|
| `RQ` (rotational) | about 4x with `bits: 8`, about 32x with `bits: 1` | No training. Weaviate's recommended default. |
| `BQ` (binary) | about 32x | Best for high-dimensional vectors. |
| `SQ` (scalar) | about 4x | Trains on the first objects. |
| `PQ` (product) | configurable with `segments` and `centroids` | Trains on the first objects. |
| `NONE` | none | Overrides a server-wide default. |

This flow loads precomputed embeddings into a collection compressed with RQ:

```yaml
id: vectors_bulk_load
namespace: ai.weaviate

inputs:
  - id: count
    type: INT
    defaults: 20000
  - id: dimensions
    type: INT
    defaults: 768
  - id: bits
    type: INT
    defaults: 8

tasks:
  - id: create_collection
    type: io.kestra.plugin.weaviate.SchemaCreate
    url: "{{ vars.weaviate_url }}"
    className: "Embeddings_RQ{{ inputs.bits }}"
    vectorizer: NONE
    skipIfExists: true
    quantization:
      type: RQ
      bits: "{{ inputs.bits }}"
    fields:
      source: text
      chunk: int

  - id: embeddings
    type: io.kestra.plugin.scripts.python.Commands
    env:
      COUNT: "{{ inputs.count }}"
      DIMENSIONS: "{{ inputs.dimensions }}"
    commands:
      - python3 generate_embeddings.py
    outputFiles:
      - embeddings.jsonl

  - id: to_ion
    type: io.kestra.plugin.serdes.json.JsonToIon
    from: "{{ outputs.embeddings.outputFiles['embeddings.jsonl'] }}"

  - id: load
    type: io.kestra.plugin.weaviate.BatchCreate
    url: "{{ vars.weaviate_url }}"
    className: "Embeddings_RQ{{ inputs.bits }}"
    objects: "{{ outputs.to_ion.uri }}"
    uuidKey: id
    vectorKey: vector
    retry:
      type: exponential
      interval: PT30S
      maxInterval: PT10M
      maxAttempts: 5
```

In a real pipeline, the `embeddings` task is your embedding job. Here it writes random vectors, which is enough to measure loading. `vectorKey: vector` tells `BatchCreate` to store the `vector` field as the object's vector instead of as a property.

`BatchCreate` has no `mode`, so it uses `AUTO`, which picks server-side batching on Weaviate 1.36 and later. Weaviate then sets the pace from its own load instead of the client guessing a batch size. In our test, 20,000 vectors of 768 dimensions loaded in 3 seconds, and 100,000 with `bits: 1` in 16 seconds, with no batch size to tune:

![The logs of a vectors_bulk_load execution: batching mode AUTO resolved to SERVER_SIDE, and 100,000 objects were inserted into Embeddings_RQ1 with 0 rejected](./bulk-load.webp)

Two limits to know about:

- Quantization is set when the collection is created. To change it, create a new collection and reload, which the flow above makes a matter of changing one input.
- The plugin doesn't expose `rescoreLimit` or PQ's encoder settings, because the v6 Java client sends them in a form the server ignores. To set them, define the collection in JSON with `definition`, as `docs_ingest` does with `"rq": { "rescoreLimit": 200 }`.

## Search options added in 2.3.0

The `docs_ask` flow above ranks chunks by relevance alone. Plugin 2.3.0 gives `Query` nine more ways to decide what comes back:

| Option | What it does |
|---|---|
| `boost` | Favors results by date, number, property value, or filter |
| `diversity` | Leaves out near-duplicates |
| `searchType: NEAR_OBJECT` | Finds objects similar to an existing one |
| `rerank` | Reorders vector search results with the collection's reranker |
| `fusionType` | Chooses how `HYBRID` combines its scores |
| `autolimit` | Leaves out weak matches |
| `sort` | Orders `FETCH_OBJECTS` results |
| `fetchAll` | Returns the whole collection, past the server's result limit |
| `returnReferences` | Returns linked objects with each result |

This query returns the articles closest to a given one and ranks those published near January 2024 higher:

```yaml
- id: similar_and_recent
  type: io.kestra.plugin.weaviate.Query
  url: "{{ vars.weaviate_url }}"
  className: Articles
  searchType: NEAR_OBJECT
  objectId: "{{ inputs.article_id }}"
  boost:
    weight: 1
    conditions:
      - type: TIME_DECAY
        property: publishedAt
        origin: "2024-01-01T00:00:00Z"
        scale: 30d
  fetchType: FETCH
```

In the pull request's test, a 2020 article ranked first without `boost`, and a 2024 article ranked first with it.

`Update` changes some properties of an object and keeps the others. `ReferenceCreate` links an object to others, and `returnReferences` returns those links in a query.

Limits:

- `boost` needs Weaviate 1.38. `diversity` needs 1.37, or 1.38 with `HYBRID`. Older servers ignore both instead of failing.
- `fetchAll` can't be combined with filters.
- `rerank` only works with the `NEAR_*` searches for now.
- `NEAR_OBJECT` doesn't work on collections with several named vectors.
- `ReferenceCreate` adds references one at a time. If it fails partway, a retry can duplicate the links already added.

## Upgrading from the GraphQL plugin

If your flows use an earlier version of the plugin:

- Replace each GraphQL `query` with `searchType`, `query`, `limit`, `returnProperties`, and `filters`.
- Read results from `row.properties.title` instead of `row.ClassName.title`, and `row.uuid` instead of `_additional.id`.
- `BatchCreate` now fails when Weaviate rejects an object. Set `failOnError: false` to collect rejects in `errors` instead.
- `SchemaCreate` defaults to `vectorizer: NONE`. Set `vectorizer` if you relied on the server's default.
- Open the gRPC port (50051 by default) from your Kestra workers to Weaviate.
- Aggregations, `groupBy`, and generative search are not in the new `Query`. Call the Weaviate REST API with `io.kestra.plugin.core.http.Request` for those.

The [plugin docs](/plugins/plugin-weaviate) list every change.

## Run it yourself

You need a Weaviate server, 1.32 or later. [Weaviate Cloud](https://weaviate.io/deployment/serverless) has a free sandbox: set `url` to your cluster URL and `apiKey` to a secret, and the plugin finds the gRPC endpoint by itself. To run Weaviate locally instead, use its Docker image or a release binary, and add Ollama for embeddings.

Then start with the Weaviate [blueprints](/blueprints?q=weaviate), or with the example flow in the [plugin docs](/plugins/plugin-weaviate), which uses every task and option.

To start from flows that already run, use the [Kestra recipe](https://github.com/weaviate/recipes/tree/main/integrations/data-platforms/kestra) in Weaviate's recipes repository. `docker compose up` starts Weaviate, an embedding model, and Kestra, with no API keys. Its catalog sync follows the same pattern as `docs_ingest`: each product's ID comes from its URL, so a rerun updates the product instead of duplicating it, and products that left the catalog are deleted. Other flows compare keyword, vector, and hybrid search on one query, and build a video recommender.

Thanks to Duda Nogueira, who wrote these releases and the recipe, and to the Weaviate team.
