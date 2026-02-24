import { callApi as callApiService, type ApiResponse } from '../services/api-client.js';
import { SERVICES, type Environment } from '../config/services.js';
import type { HttpMethod } from '../services/intent-analyzer.js';

export interface CallApiInput {
  service: string;
  endpoint: string;
  method?: HttpMethod;
  environment?: Environment;
  body?: unknown;
  headers?: Record<string, string>;
  merchantId?: string;
}

export interface CallApiResult extends ApiResponse {
  service: string;
  environment: Environment;
}

export async function callApiTool(input: CallApiInput): Promise<CallApiResult> {
  const {
    service,
    endpoint,
    method = 'GET',
    environment = 'qa',
    body,
    headers,
    merchantId
  } = input;

  // Validate service
  const serviceConfig = SERVICES[service];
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
      error: `Unknown service: ${service}. Available: ${Object.keys(SERVICES).join(', ')}`
    };
  }

  // Validate environment
  if (!serviceConfig.urls[environment]) {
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
      error: `Service ${service} not available in ${environment}. Available: ${Object.keys(serviceConfig.urls).join(', ')}`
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
  });

  return {
    ...response,
    service,
    environment
  };
}
