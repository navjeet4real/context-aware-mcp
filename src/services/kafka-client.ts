import { Kafka, Admin, Consumer, EachMessagePayload, KafkaMessage, logLevel, type SASLOptions } from 'kafkajs';
import type { KafkaConfig } from '../core/config/types.js';

export interface TopicMetadata {
  name: string;
  partitions: Array<{
    partitionId: number;
    leader: number;
    replicas: number[];
    isr: number[];
  }>;
}

export interface KafkaMessageResult {
  partition: number;
  offset: string;
  key: string | null;
  value: string | null;
  timestamp: string;
  headers: Record<string, string>;
}

export interface ConsumerGroupInfo {
  groupId: string;
  state: string;
  members: Array<{
    memberId: string;
    clientId: string;
    clientHost: string;
  }>;
}

export interface ConsumerGroupOffset {
  groupId: string;
  topic: string;
  partitions: Array<{
    partition: number;
    offset: string;
    metadata: string | null;
  }>;
}

class KafkaClient {
  private kafka: Kafka | null = null;
  private admin: Admin | null = null;
  private isConnected: boolean = false;
  private config: KafkaConfig;

  constructor(config: KafkaConfig) {
    this.config = config;
  }

  private getKafkaInstance(): Kafka {
    if (!this.kafka) {
      this.kafka = new Kafka({
        clientId: this.config.clientId,
        brokers: this.config.brokers,
        ssl: this.config.ssl,
        sasl: (this.config.sasl ?? undefined) as SASLOptions | undefined,
        logLevel: logLevel.WARN,
      });
    }
    return this.kafka;
  }

  private async getAdmin(): Promise<Admin> {
    if (!this.admin) {
      this.admin = this.getKafkaInstance().admin();
    }
    if (!this.isConnected) {
      await this.admin.connect();
      this.isConnected = true;
    }
    return this.admin;
  }

  async disconnect(): Promise<void> {
    if (this.admin && this.isConnected) {
      await this.admin.disconnect();
      this.isConnected = false;
    }
  }

  async listTopics(pattern?: string): Promise<string[]> {
    const admin = await this.getAdmin();
    const topics = await admin.listTopics();

    if (pattern) {
      const regex = new RegExp(pattern, 'i');
      return topics.filter(topic => regex.test(topic));
    }

    return topics.sort();
  }

  async describeTopic(topicName: string): Promise<TopicMetadata | null> {
    const admin = await this.getAdmin();

    try {
      const metadata = await admin.fetchTopicMetadata({ topics: [topicName] });
      const topicInfo = metadata.topics[0];

      if (!topicInfo || topicInfo.name !== topicName) {
        return null;
      }

      return {
        name: topicInfo.name,
        partitions: topicInfo.partitions.map(p => ({
          partitionId: p.partitionId,
          leader: p.leader,
          replicas: p.replicas,
          isr: p.isr,
        })),
      };
    } catch (error) {
      console.error(`Error describing topic ${topicName}:`, error);
      return null;
    }
  }

  async readMessages(
    topicName: string,
    limit: number = 10,
    partition?: number,
    fromBeginning: boolean = false
  ): Promise<KafkaMessageResult[]> {
    const kafka = this.getKafkaInstance();
    const groupId = `mcp-debug-${Date.now()}`;
    const consumer = kafka.consumer({ groupId });

    const messages: KafkaMessageResult[] = [];
    let messageCount = 0;

    try {
      await consumer.connect();

      await consumer.subscribe({
        topic: topicName,
        fromBeginning
      });

      // Set up a promise that resolves when we have enough messages or timeout
      const readPromise = new Promise<KafkaMessageResult[]>((resolve) => {
        const timeout = setTimeout(() => {
          resolve(messages);
        }, 10000); // 10 second timeout

        consumer.run({
          eachMessage: async ({ topic, partition, message }: EachMessagePayload) => {
            const headers: Record<string, string> = {};
            if (message.headers) {
              for (const [key, value] of Object.entries(message.headers)) {
                headers[key] = value ? value.toString() : '';
              }
            }

            messages.push({
              partition,
              offset: message.offset,
              key: message.key ? message.key.toString() : null,
              value: message.value ? message.value.toString() : null,
              timestamp: message.timestamp,
              headers,
            });

            messageCount++;
            if (messageCount >= limit) {
              clearTimeout(timeout);
              resolve(messages);
            }
          },
        });
      });

      const result = await readPromise;
      return result;
    } catch (error) {
      console.error(`Error reading messages from ${topicName}:`, error);
      throw error;
    } finally {
      try {
        await consumer.disconnect();
      } catch (e) {
        // Ignore disconnect errors
      }
    }
  }

  async listConsumerGroups(): Promise<ConsumerGroupInfo[]> {
    const admin = await this.getAdmin();

    try {
      const { groups } = await admin.listGroups();
      const groupIds = groups.map(g => g.groupId);

      if (groupIds.length === 0) {
        return [];
      }

      const descriptions = await admin.describeGroups(groupIds);

      return descriptions.groups.map(group => ({
        groupId: group.groupId,
        state: group.state,
        members: group.members.map(member => ({
          memberId: member.memberId,
          clientId: member.clientId,
          clientHost: member.clientHost,
        })),
      }));
    } catch (error) {
      console.error('Error listing consumer groups:', error);
      return [];
    }
  }

  async getConsumerGroupOffsets(groupId: string, topic: string): Promise<ConsumerGroupOffset | null> {
    const admin = await this.getAdmin();

    try {
      const offsets = await admin.fetchOffsets({ groupId, topics: [topic] });
      const topicOffsets = offsets.find(o => o.topic === topic);

      if (!topicOffsets) {
        return null;
      }

      return {
        groupId,
        topic,
        partitions: topicOffsets.partitions.map(p => ({
          partition: p.partition,
          offset: p.offset,
          metadata: p.metadata,
        })),
      };
    } catch (error) {
      console.error(`Error getting offsets for group ${groupId}:`, error);
      return null;
    }
  }

  async getTopicOffsets(topic: string): Promise<Array<{ partition: number; offset: string; high: string; low: string }>> {
    const admin = await this.getAdmin();

    try {
      const offsets = await admin.fetchTopicOffsets(topic);
      return offsets.map(o => ({
        partition: o.partition,
        offset: o.offset,
        high: o.high,
        low: o.low,
      }));
    } catch (error) {
      console.error(`Error getting topic offsets for ${topic}:`, error);
      return [];
    }
  }
}

// Singleton instance (keyed by config to support different configs)
let kafkaClientInstance: KafkaClient | null = null;

export const getKafkaClient = (config: KafkaConfig): KafkaClient => {
  if (!kafkaClientInstance) {
    kafkaClientInstance = new KafkaClient(config);
  }
  return kafkaClientInstance;
};

export { KafkaClient };
