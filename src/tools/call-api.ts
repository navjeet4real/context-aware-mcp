import { callApi as callApiService, type ApiResponse } from '../services/api-client.js';
import type { McpConfig } from '../core/config/types.js';
import type { HttpMethod } from '../services/intent-analyzer.js';

export interface CallApiInput {
  service: string;
  endpoint: string;
  method?: HttpMethod;
  environment?: string;
  body?: unknown;
  headers?: Record<string, string>;
  merchantId?: string;
}

export interface CallApiResult extends ApiResponse {
  service: string;
  environment: string;
}

export async function callApiTool(input: CallApiInput, config: McpConfig): Promise<CallApiResult> {
  const {
    service,
    endpoint,
    method = 'GET',
    environment = config.defaults.environment,
    body,
    headers,
    merchantId
  } = input;

  // Validate service
  const serviceConfig = config.services[service];
  if (!serviceConfig) {
    return {
      service,
      environment,
      success: false,
      status: 0,
      statusText: 'Invalid Service',
      headers: {},
      body: null,
      requestUrl: '',
      requestMethod: method,
      timing: 0,
      error: `Unknown service: ${service}. Available: ${Object.keys(config.services).join(', ')}`
    };
  }

  // Validate environment
  if (!serviceConfig.environments[environment]) {
    return {
      service,
      environment,
      success: false,
      status: 0,
      statusText: 'Invalid Environment',
      headers: {},
      body: null,
      requestUrl: '',
      requestMethod: method,
      timing: 0,
      error: `Service ${service} not available in ${environment}. Available: ${Object.keys(serviceConfig.environments).join(', ')}`
    };
  }

  // Make the API call
  const response = await callApiService({
    service,
    environment,
    endpoint,
    method,
    body,
    headers,
    merchantId
  }, config);

  return {
    ...response,
    service,
    environment
  };
}
