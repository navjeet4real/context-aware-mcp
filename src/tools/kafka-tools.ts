import { getKafkaClient, TopicMetadata, KafkaMessageResult, ConsumerGroupInfo, ConsumerGroupOffset } from '../services/kafka-client.js';
import type { McpConfig } from '../core/config/types.js';

// Tool input interfaces
export interface KafkaListTopicsInput {
  pattern?: string;
}

export interface KafkaDescribeTopicInput {
  topic: string;
}

export interface KafkaReadMessagesInput {
  topic: string;
  limit?: number;
  partition?: number;
  fromBeginning?: boolean;
}

export interface KafkaConsumerGroupsInput {
  groupId?: string;
  topic?: string;
}

// Tool output interfaces
export interface KafkaListTopicsResult {
  success: boolean;
  topics: string[];
  count: number;
  pattern?: string;
  error?: string;
}

export interface KafkaDescribeTopicResult {
  success: boolean;
  topic?: TopicMetadata;
  offsets?: Array<{ partition: number; offset: string; high: string; low: string }>;
  error?: string;
}

export interface KafkaReadMessagesResult {
  success: boolean;
  messages: KafkaMessageResult[];
  count: number;
  topic: string;
  error?: string;
}

export interface KafkaConsumerGroupsResult {
  success: boolean;
  groups?: ConsumerGroupInfo[];
  offsets?: ConsumerGroupOffset | null;
  error?: string;
}

// Tool definitions for MCP registration
export const kafkaToolDefinitions = [
  {
    name: 'kafka_list_topics',
    description: 'List all Kafka topics. Optionally filter by pattern (regex).',
    inputSchema: {
      type: 'object' as const,
      properties: {
        pattern: {
          type: 'string',
          description: 'Optional regex pattern to filter topics (e.g., "order" to find order-related topics)',
        },
      },
      required: [],
    },
  },
  {
    name: 'kafka_describe_topic',
    description: 'Get detailed metadata about a Kafka topic including partitions, replicas, and current offsets.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        topic: {
          type: 'string',
          description: 'Name of the topic to describe',
        },
      },
      required: ['topic'],
    },
  },
  {
    name: 'kafka_read_messages',
    description: 'Read recent messages from a Kafka topic. Useful for debugging event flows.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        topic: {
          type: 'string',
          description: 'Name of the topic to read from',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of messages to read (default: 10, max: 100)',
        },
        partition: {
          type: 'number',
          description: 'Specific partition to read from (optional, reads from all if not specified)',
        },
        fromBeginning: {
          type: 'boolean',
          description: 'Start reading from the beginning of the topic (default: false, reads latest)',
        },
      },
      required: ['topic'],
    },
  },
  {
    name: 'kafka_consumer_groups',
    description: 'List consumer groups and their offsets. Check consumer lag and group status.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        groupId: {
          type: 'string',
          description: 'Specific consumer group ID to get details for',
        },
        topic: {
          type: 'string',
          description: 'Topic to check consumer group offsets for (requires groupId)',
        },
      },
      required: [],
    },
  },
];

// Tool implementations
export async function kafkaListTopics(input: KafkaListTopicsInput, config: McpConfig): Promise<KafkaListTopicsResult> {
  if (!config.kafka) {
    return {
      success: false,
      topics: [],
      count: 0,
      error: 'Kafka not configured',
    };
  }
  try {
    const client = getKafkaClient(config.kafka);
    const topics = await client.listTopics(input.pattern);

    return {
      success: true,
      topics,
      count: topics.length,
      pattern: input.pattern,
    };
  } catch (error) {
    return {
      success: false,
      topics: [],
      count: 0,
      pattern: input.pattern,
      error: error instanceof Error ? error.message : 'Unknown error listing topics',
    };
  }
}

export async function kafkaDescribeTopic(input: KafkaDescribeTopicInput, config: McpConfig): Promise<KafkaDescribeTopicResult> {
  if (!config.kafka) {
    return {
      success: false,
      error: 'Kafka not configured',
    };
  }
  try {
    const client = getKafkaClient(config.kafka);
    const topic = await client.describeTopic(input.topic);

    if (!topic) {
      return {
        success: false,
        error: `Topic '${input.topic}' not found`,
      };
    }

    const offsets = await client.getTopicOffsets(input.topic);

    return {
      success: true,
      topic,
      offsets,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error describing topic',
    };
  }
}

export async function kafkaReadMessages(input: KafkaReadMessagesInput, config: McpConfig): Promise<KafkaReadMessagesResult> {
  if (!config.kafka) {
    return {
      success: false,
      messages: [],
      count: 0,
      topic: input.topic,
      error: 'Kafka not configured',
    };
  }
  try {
    const client = getKafkaClient(config.kafka);
    const limit = Math.min(input.limit || 10, 100); // Cap at 100 messages

    const messages = await client.readMessages(
      input.topic,
      limit,
      input.partition,
      input.fromBeginning || false
    );

    return {
      success: true,
      messages,
      count: messages.length,
      topic: input.topic,
    };
  } catch (error) {
    return {
      success: false,
      messages: [],
      count: 0,
      topic: input.topic,
      error: error instanceof Error ? error.message : 'Unknown error reading messages',
    };
  }
}

export async function kafkaConsumerGroups(input: KafkaConsumerGroupsInput, config: McpConfig): Promise<KafkaConsumerGroupsResult> {
  if (!config.kafka) {
    return {
      success: false,
      error: 'Kafka not configured',
    };
  }
  try {
    const client = getKafkaClient(config.kafka);

    // If groupId and topic provided, get specific offsets
    if (input.groupId && input.topic) {
      const offsets = await client.getConsumerGroupOffsets(input.groupId, input.topic);
      return {
        success: true,
        offsets,
      };
    }

    // Otherwise list all consumer groups
    const groups = await client.listConsumerGroups();

    // Filter by groupId if provided
    const filteredGroups = input.groupId
      ? groups.filter(g => g.groupId.toLowerCase().includes(input.groupId!.toLowerCase()))
      : groups;

    return {
      success: true,
      groups: filteredGroups,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error getting consumer groups',
    };
  }
}
