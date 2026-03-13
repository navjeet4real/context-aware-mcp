#!/usr/bin/env node

import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, '..', '.env') });

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  type CallToolRequest,
  type ListToolsRequest
} from '@modelcontextprotocol/sdk/types.js';

import { smartApiCall, type SmartApiCallInput } from './tools/smart-api-call.js';
import { fetchSwaggerTool, type FetchSwaggerInput } from './tools/fetch-swagger.js';
import { callApiTool, type CallApiInput } from './tools/call-api.js';
import { listServicesTool, type ListServicesInput } from './tools/list-services.js';
import {
  kafkaToolDefinitions,
  kafkaListTopics,
  kafkaDescribeTopic,
  kafkaReadMessages,
  kafkaConsumerGroups,
  type KafkaListTopicsInput,
  type KafkaDescribeTopicInput,
  type KafkaReadMessagesInput,
  type KafkaConsumerGroupsInput,
} from './tools/kafka-tools.js';

const server = new Server(
  {
    name: 'openstore',
    version: '1.0.0'
  },
  {
    capabilities: {
      tools: {}
    }
  }
);

// Define tools
server.setRequestHandler(ListToolsRequestSchema, async (_request: ListToolsRequest) => {
  return {
    tools: [
      {
        name: 'smart_api_call',
        description: `Intelligent API routing from natural language queries. Automatically detects:
- Target service (os-order, os-item, os-inventory, os-worker, os-devecosystem)
- Environment (QA default, Dev, Local) from phrases like "from qa", "locally"
- HTTP method from action words (get/fetch → GET, create → POST, update → PUT, delete → DELETE)
- Resource IDs from prefixes (ordr_, prod_, var_, coll_, inv_)
- Merchant ID from "merchant abc123" or "using merchant xyz"

Examples:
- "fetch order ordr_123 from QA" → GET to qa-os-order
- "get inventory for prod_456 locally" → GET to local os-inventory
- "create product in dev" → POST to dev-os-item`,
        inputSchema: {
          type: 'object',
          properties: {
            query: {
              type: 'string',
              description: 'Natural language query describing what you want to do'
            },
            body: {
              type: 'object',
              description: 'Request body for POST/PUT requests'
            },
            headers: {
              type: 'object',
              description: 'Additional headers to include',
              additionalProperties: { type: 'string' }
            },
            autoExecute: {
              type: 'boolean',
              description: 'If true (default), automatically execute the detected API call',
              default: true
            }
          },
          required: ['query']
        }
      },
      {
        name: 'fetch_swagger',
        description: `Fetch and cache swagger/OpenAPI spec for a service. Returns available endpoints.

Services: os-order, os-item, os-inventory, os-worker (local), os-devecosystem (local)
Environments: qa (default), dev, local`,
        inputSchema: {
          type: 'object',
          properties: {
            service: {
              type: 'string',
              description: 'Service name (os-order, os-item, os-inventory, os-worker, os-ecosystem, os-edd, os-bulk-ops, os-resources)',
              enum: ['os-order', 'os-item', 'os-inventory', 'os-worker', 'os-ecosystem', 'os-edd', 'os-bulk-ops', 'os-resources']
            },
            environment: {
              type: 'string',
              description: 'Target environment',
              enum: ['qa', 'dev', 'local', 'sandbox'],
              default: 'qa'
            },
            listPaths: {
              type: 'boolean',
              description: 'Include full path list in response',
              default: false
            },
            clearCache: {
              type: 'boolean',
              description: 'Clear cached swagger for this service/environment',
              default: false
            }
          },
          required: ['service']
        }
      },
      {
        name: 'call_api',
        description: `Direct API call to a specific service endpoint. Use this when you know exactly which endpoint to call.

For merchant-mid header: Set DEFAULT_MERCHANT_ID env var or pass merchantId parameter.`,
        inputSchema: {
          type: 'object',
          properties: {
            service: {
              type: 'string',
              description: 'Service name',
              enum: ['os-order', 'os-item', 'os-inventory', 'os-worker', 'os-ecosystem', 'os-edd', 'os-bulk-ops', 'os-resources']
            },
            endpoint: {
              type: 'string',
              description: 'API endpoint path (e.g., /api/orders/ordr_123)'
            },
            method: {
              type: 'string',
              description: 'HTTP method',
              enum: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
              default: 'GET'
            },
            environment: {
              type: 'string',
              description: 'Target environment',
              enum: ['qa', 'dev', 'local', 'sandbox'],
              default: 'qa'
            },
            body: {
              type: 'object',
              description: 'Request body for POST/PUT/PATCH'
            },
            headers: {
              type: 'object',
              description: 'Additional headers',
              additionalProperties: { type: 'string' }
            },
            merchantId: {
              type: 'string',
              description: 'Merchant ID for merchant-mid header'
            }
          },
          required: ['service', 'endpoint']
        }
      },
      {
        name: 'list_services',
        description: 'List available OpenStore services and their routing keywords',
        inputSchema: {
          type: 'object',
          properties: {
            environment: {
              type: 'string',
              description: 'Filter by environment availability',
              enum: ['qa', 'dev', 'local', 'sandbox'],
              default: 'qa'
            },
            showKeywords: {
              type: 'boolean',
              description: 'Include keyword mappings',
              default: true
            }
          }
        }
      },
      // Kafka tools for os-worker debugging
      ...kafkaToolDefinitions
    ]
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request: CallToolRequest) => {
  const { name, arguments: args } = request.params;

  try {
    let result: unknown;

    switch (name) {
      case 'smart_api_call':
        result = await smartApiCall(args as unknown as SmartApiCallInput);
        break;

      case 'fetch_swagger':
        result = await fetchSwaggerTool(args as unknown as FetchSwaggerInput);
        break;

      case 'call_api':
        result = await callApiTool(args as unknown as CallApiInput);
        break;

      case 'list_services':
        result = listServicesTool(args as unknown as ListServicesInput);
        break;

      // Kafka tools
      case 'kafka_list_topics':
        result = await kafkaListTopics(args as unknown as KafkaListTopicsInput);
        break;

      case 'kafka_describe_topic':
        result = await kafkaDescribeTopic(args as unknown as KafkaDescribeTopicInput);
        break;

      case 'kafka_read_messages':
        result = await kafkaReadMessages(args as unknown as KafkaReadMessagesInput);
        break;

      case 'kafka_consumer_groups':
        result = await kafkaConsumerGroups(args as unknown as KafkaConsumerGroupsInput);
        break;

      default:
        return {
          content: [
            {
              type: 'text',
              text: `Unknown tool: ${name}`
            }
          ],
          isError: true
        };
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2)
        }
      ]
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
      content: [
        {
          type: 'text',
          text: `Error executing ${name}: ${errorMessage}`
        }
      ],
      isError: true
    };
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('OpenStore MCP server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
