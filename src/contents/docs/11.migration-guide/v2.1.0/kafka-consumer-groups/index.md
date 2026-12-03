---
title: Kafka Consumer Group IDs Follow kestra.queue.prefix in Kestra 2.1
h1: Keep Your Kafka Consumer Group IDs When Upgrading to Kestra 2.1
sidebarTitle: Kafka Consumer Group IDs
icon: /src/contents/docs/icons/migration-guide.svg
release: 2.1.0
editions: ["EE"]
description: In 2.1.0, Kafka consumer group IDs start with kestra.queue.prefix when it is set, so upgraded instances get new consumer groups. Set kestra.queue.kafka.client.consumer-prefix to keep the 2.0 group IDs.
---

In Kestra 2.1.0, the Kafka consumer group IDs of an instance that sets `kestra.queue.prefix` change. Set `kestra.queue.kafka.client.consumer-prefix` before you upgrade to keep the IDs from 2.0.

This applies only to Enterprise Edition instances that use the Kafka queue and set `kestra.queue.prefix`. Without `kestra.queue.prefix`, the group IDs don't change.

## What changed

A consumer group ID is a prefix followed by a hash of the topic name. Topic names don't change in 2.1.0, so the hash stays the same, but the prefix changes:

| Version | Consumer group prefix |
|---|---|
| 2.0 | Always `kestra_subscriber_` |
| 2.1.0 | `kestra.queue.kafka.client.consumer-prefix` if set, otherwise `kestra.queue.prefix` followed by `__`, otherwise `kestra_subscriber_` |

For example, with `kestra.queue.prefix: dev`, the group `kestra_subscriber_1a2b3c4d` becomes `dev__1a2b3c4d`.

A renamed group has no committed offsets. Kestra starts its consumers from the earliest offset, so after the upgrade they read every message still retained in their topics. The 2.0 groups stay in Kafka, empty and with no members. Anything tied to the group names also stops matching, such as Kafka ACLs on consumer groups or consumer lag monitoring.

## What to do

Before you upgrade, set the consumer group prefix to the 2.0 value:

```yaml
kestra:
  queue:
    type: kafka
    prefix: dev
    kafka:
      client:
        consumer-prefix: kestra_subscriber_
```

The instance then keeps its 2.0 consumer group IDs and their committed offsets, and your ACLs and monitoring keep working.

To use the new `<prefix>__` group IDs instead, upgrade without `consumer-prefix`, then:

1. Update the Kafka ACLs and the monitoring that refer to consumer group names.
2. Delete the empty `kestra_subscriber_*` groups once the new groups have caught up.

The `kestra.kafka.client.prefix` and `kestra.kafka.defaults.consumer-prefix` properties are removed. In 2.0 they had no effect on consumer group IDs, so remove them from your configuration.

For every Kafka property, see the [Kafka configuration](../../../configuration/06.enterprise-and-advanced/index.md#elasticsearch-kafka-and-indexing).

<!-- TODO(runtime test): documented from queue-kafka v1.0.0 (KafkaConfig.ClientConfig.consumerGroupPrefix, ConsumerGroups.groupId, KafkaConsumerFactory sets auto.offset.reset=earliest for group consumers) and kestra-ee releases/v2.0.x (ConsumerGroups.groupId(topicName) always uses kestra_subscriber_; client.prefix and defaults.consumer-prefix have no callers). The rename was reproduced by the issue author (docs#6572). Not yet verified on a 2.0 → 2.1 upgrade: that consumer-prefix: kestra_subscriber_ resumes from the 2.0 committed offsets. -->
