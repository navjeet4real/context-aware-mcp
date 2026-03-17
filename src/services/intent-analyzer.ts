import type { McpConfig } from '../core/config/types.js';
import { extractIds, type ParsedId } from '../utils/id-parser.js';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

// Kafka-specific operation types
export type KafkaOperation = 'list' | 'describe' | 'read' | 'consume' | 'produce';

// Kafka operation keywords for intent detection
const KAFKA_OPERATION_KEYWORDS: Record<KafkaOperation, string[]> = {
  list: ['list', 'show', 'all', 'topics'],
  describe: ['describe', 'info', 'details', 'metadata', 'partitions'],
  read: ['read', 'get', 'fetch', 'messages', 'view'],
  consume: ['consume', 'consumer', 'group', 'lag', 'offset'],
  produce: ['produce', 'publish', 'send', 'write'],
};

export interface AnalyzedIntent {
  service: string | null;
  environment: string;
  method: HttpMethod;
  ids: ParsedId[];
  confidence: number;
  matchedKeywords: string[];
  suggestedEndpoint: string | null;
  merchantId: string | null;
}

const METHOD_KEYWORDS: Record<HttpMethod, string[]> = {
  GET: ['get', 'fetch', 'retrieve', 'show', 'list', 'find', 'search', 'view', 'read', 'check'],
  POST: ['create', 'add', 'new', 'insert', 'submit', 'post'],
  PUT: ['update', 'modify', 'change', 'edit', 'set', 'put'],
  DELETE: ['delete', 'remove', 'destroy', 'cancel'],
  PATCH: ['patch', 'partial update']
};

export function analyzeIntent(query: string, config: McpConfig): AnalyzedIntent {
  const lowerQuery = query.toLowerCase();

  // 1. Detect environment
  const environment = detectEnvironment(lowerQuery, config);

  // 2. Extract IDs
  const ids = extractIds(query, config);

  // 3. Detect HTTP method
  const method = detectMethod(lowerQuery);

  // 4. Find matching service
  const { service, matchedKeywords, confidence } = detectService(lowerQuery, ids, config);

  // 5. Extract merchant ID if specified
  const merchantId = extractMerchantId(query);

  // 6. Suggest endpoint based on IDs and method
  const suggestedEndpoint = buildSuggestedEndpoint(ids, method);

  return {
    service,
    environment,
    method,
    ids,
    confidence,
    matchedKeywords,
    suggestedEndpoint,
    merchantId
  };
}

function detectEnvironment(query: string, config: McpConfig): string {
  for (const [env, keywords] of Object.entries(config.environmentKeywords)) {
    for (const keyword of keywords) {
      if (query.includes(keyword)) {
        return env;
      }
    }
  }
  return config.defaults.environment;
}

function detectMethod(query: string): HttpMethod {
  for (const [method, keywords] of Object.entries(METHOD_KEYWORDS) as [HttpMethod, string[]][]) {
    for (const keyword of keywords) {
      // Check for word boundaries
      const regex = new RegExp(`\\b${keyword}\\b`, 'i');
      if (regex.test(query)) {
        return method;
      }
    }
  }
  return 'GET'; // Default to GET
}

function detectService(query: string, ids: ParsedId[], config: McpConfig): { service: string | null; matchedKeywords: string[]; confidence: number } {
  // First check if any ID directly indicates a service
  for (const id of ids) {
    if (id.service) {
      return {
        service: id.service,
        matchedKeywords: [id.prefix],
        confidence: 0.95
      };
    }
  }

  // Then match keywords
  let bestMatch: { service: string; keywords: string[]; score: number } | null = null;

  for (const [serviceName, serviceConfig] of Object.entries(config.services)) {
    const matchedKeywords: string[] = [];

    for (const keyword of serviceConfig.keywords) {
      const regex = new RegExp(`\\b${keyword}\\b`, 'i');
      if (regex.test(query)) {
        matchedKeywords.push(keyword);
      }
    }

    if (matchedKeywords.length > 0) {
      const score = matchedKeywords.length / serviceConfig.keywords.length;
      if (!bestMatch || score > bestMatch.score ||
          (score === bestMatch.score && matchedKeywords.length > bestMatch.keywords.length)) {
        bestMatch = { service: serviceName, keywords: matchedKeywords, score };
      }
    }
  }

  if (bestMatch) {
    return {
      service: bestMatch.service,
      matchedKeywords: bestMatch.keywords,
      confidence: Math.min(0.5 + (bestMatch.keywords.length * 0.15), 0.9)
    };
  }

  return { service: null, matchedKeywords: [], confidence: 0 };
}

function extractMerchantId(query: string): string | null {
  // Look for patterns like "merchant abc123", "merchant-mid abc123", "using merchant abc123"
  const patterns = [
    /merchant[- ]?(?:mid|id)?[:\s]+([a-zA-Z0-9_-]+)/i,
    /using merchant\s+([a-zA-Z0-9_-]+)/i,
    /for merchant\s+([a-zA-Z0-9_-]+)/i
  ];

  for (const pattern of patterns) {
    const match = query.match(pattern);
    if (match) {
      return match[1];
    }
  }

  return null;
}

function buildSuggestedEndpoint(ids: ParsedId[], method: HttpMethod): string | null {
  if (ids.length === 0) {
    return null;
  }

  const primaryId = ids[0];
  if (primaryId.resourceType) {
    if (method === 'GET' || method === 'PUT' || method === 'DELETE' || method === 'PATCH') {
      return `/api/${primaryId.resourceType}/${primaryId.id}`;
    }
  }

  return null;
}

export function getAvailableServices(environment: string, config: McpConfig): string[] {
  return Object.entries(config.services)
    .filter(([_, serviceConfig]) => {
      if (serviceConfig.localOnly && environment !== 'local') {
        return false;
      }
      // Kafka service doesn't have REST URLs but is always available
      if (serviceConfig.type === 'kafka') {
        return true;
      }
      return serviceConfig.environments[environment] !== undefined;
    })
    .map(([name]) => name);
}

// Detect Kafka-specific operation from query
export function detectKafkaOperation(query: string): KafkaOperation | null {
  const lowerQuery = query.toLowerCase();

  for (const [operation, keywords] of Object.entries(KAFKA_OPERATION_KEYWORDS) as [KafkaOperation, string[]][]) {
    for (const keyword of keywords) {
      const regex = new RegExp(`\\b${keyword}\\b`, 'i');
      if (regex.test(lowerQuery)) {
        return operation;
      }
    }
  }

  return null;
}

// Check if query is Kafka-related
export function isKafkaQuery(query: string): boolean {
  const lowerQuery = query.toLowerCase();
  const kafkaKeywords = ['kafka', 'topic', 'topics', 'message', 'messages', 'event', 'events',
    'consumer', 'producer', 'partition', 'partitions', 'offset', 'offsets', 'lag', 'consumer group'];

  for (const keyword of kafkaKeywords) {
    const regex = new RegExp(`\\b${keyword}\\b`, 'i');
    if (regex.test(lowerQuery)) {
      return true;
    }
  }

  return false;
}

// Extract topic name from query
export function extractTopicName(query: string): string | null {
  // Common patterns for topic names
  const patterns = [
    /(?:topic|from|in)\s+['""]?([a-zA-Z0-9_.-]+)['""]?/i,
    /['""]([a-zA-Z0-9_.-]+)['""]?\s+topic/i,
    /topic[:\s]+['""]?([a-zA-Z0-9_.-]+)['""]?/i,
  ];

  for (const pattern of patterns) {
    const match = query.match(pattern);
    if (match) {
      return match[1];
    }
  }

  return null;
}
