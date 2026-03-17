#!/usr/bin/env node

import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, '..', '..', '.env') });

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema, type CallToolRequest, type ListToolsRequest } from '@modelcontextprotocol/sdk/types.js';

import { readConfigOrExit } from '../core/config/reader.js';
import type { McpConfig } from '../core/config/types.js';
import { smartApiCall, type SmartApiCallInput } from '../tools/smart-api-call.js';
import { fetchSwaggerTool, type FetchSwaggerInput } from '../tools/fetch-swagger.js';
import { callApiTool, type CallApiInput } from '../tools/call-api.js';
import { listServicesTool, type ListServicesInput } from '../tools/list-services.js';
import {
  kafkaToolDefinitions, kafkaListTopics, kafkaDescribeTopic, kafkaReadMessages, kafkaConsumerGroups,
  type KafkaListTopicsInput, type KafkaDescribeTopicInput, type KafkaReadMessagesInput, type KafkaConsumerGroupsInput,
} from '../tools/kafka-tools.js';

const { config } = readConfigOrExit();

const serviceNames = Object.keys(config.services).filter(s => config.services[s].type !== 'kafka');
const envNames = [...new Set(Object.values(config.services).flatMap(s => Object.keys(s.environments)))];

const server = new Server(
  { name: 'context-aware-mcp', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async (_request: ListToolsRequest) => {
  return {
    tools: [
      {
        name: 'smart_api_call',
        description: `Intelligent API routing from natural language queries. Available services: ${serviceNames.join(', ')}. Environments: ${envNames.join(', ')}.`,
        inputSchema: {
          type: 'object' as const,
          properties: {
            query: { type: 'string', description: 'Natural language query' },
            body: { type: 'object', description: 'Request body for POST/PUT' },
            headers: { type: 'object', description: 'Additional headers', additionalProperties: { type: 'string' } },
            autoExecute: { type: 'boolean', description: 'Auto-execute detected call', default: true },
          },
          required: ['query'],
        },
      },
      {
        name: 'fetch_swagger',
        description: `Fetch OpenAPI spec for a service. Services: ${serviceNames.join(', ')}`,
        inputSchema: {
          type: 'object' as const,
          properties: {
            service: { type: 'string', description: 'Service name', enum: serviceNames },
            environment: { type: 'string', description: 'Target environment', enum: envNames, default: config.defaults.environment },
            listPaths: { type: 'boolean', default: false },
            clearCache: { type: 'boolean', default: false },
          },
          required: ['service'],
        },
      },
      {
        name: 'call_api',
        description: 'Direct API call to a specific service endpoint.',
        inputSchema: {
          type: 'object' as const,
          properties: {
            service: { type: 'string', enum: serviceNames },
            endpoint: { type: 'string', description: 'API endpoint path' },
            method: { type: 'string', enum: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'], default: 'GET' },
            environment: { type: 'string', enum: envNames, default: config.defaults.environment },
            body: { type: 'object' },
            headers: { type: 'object', additionalProperties: { type: 'string' } },
            merchantId: { type: 'string' },
          },
          required: ['service', 'endpoint'],
        },
      },
      {
        name: 'list_services',
        description: 'List available services and their keywords',
        inputSchema: {
          type: 'object' as const,
          properties: {
            environment: { type: 'string', enum: envNames, default: config.defaults.environment },
            showKeywords: { type: 'boolean', default: true },
          },
        },
      },
      ...kafkaToolDefinitions,
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request: CallToolRequest) => {
  const { name, arguments: args } = request.params;
  try {
    let result: unknown;
    switch (name) {
      case 'smart_api_call': result = await smartApiCall(args as unknown as SmartApiCallInput, config); break;
      case 'fetch_swagger': result = await fetchSwaggerTool(args as unknown as FetchSwaggerInput, config); break;
      case 'call_api': result = await callApiTool(args as unknown as CallApiInput, config); break;
      case 'list_services': result = listServicesTool(args as unknown as ListServicesInput, config); break;
      case 'kafka_list_topics': result = await kafkaListTopics(args as unknown as KafkaListTopicsInput, config); break;
      case 'kafka_describe_topic': result = await kafkaDescribeTopic(args as unknown as KafkaDescribeTopicInput, config); break;
      case 'kafka_read_messages': result = await kafkaReadMessages(args as unknown as KafkaReadMessagesInput, config); break;
      case 'kafka_consumer_groups': result = await kafkaConsumerGroups(args as unknown as KafkaConsumerGroupsInput, config); break;
      default: return { content: [{ type: 'text' as const, text: `Unknown tool: ${name}` }], isError: true };
    }
    return { content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }] };
  } catch (error) {
    return { content: [{ type: 'text' as const, text: `Error executing ${name}: ${error instanceof Error ? error.message : String(error)}` }], isError: true };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Context-Aware MCP server running on stdio');
}

main().catch((error) => { console.error('Fatal error:', error); process.exit(1); });
