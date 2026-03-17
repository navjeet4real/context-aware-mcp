import { analyzeIntent, type AnalyzedIntent, type HttpMethod } from '../services/intent-analyzer.js';
import { fetchSwagger, listEndpoints, type EndpointInfo } from '../services/swagger-cache.js';
import { callApi, type ApiResponse } from '../services/api-client.js';
import type { McpConfig } from '../core/config/types.js';

export interface SmartApiCallInput {
  query: string;
  body?: unknown;
  headers?: Record<string, string>;
  autoExecute?: boolean;
}

export interface SmartApiCallResult {
  intent: AnalyzedIntent;
  serviceUrl: string | null;
  swagger?: {
    available: boolean;
    matchingEndpoints?: EndpointInfo[];
  };
  apiResponse?: ApiResponse;
  suggestion?: string;
}

export async function smartApiCall(input: SmartApiCallInput, config: McpConfig): Promise<SmartApiCallResult> {
  const { query, body, headers, autoExecute = true } = input;

  // Analyze the intent
  const intent = analyzeIntent(query, config);

  // If no service detected, return with suggestions
  if (!intent.service) {
    return {
      intent,
      serviceUrl: null,
      suggestion: buildNoServiceSuggestion(intent, config)
    };
  }

  // Check if service is available in requested environment
  const serviceConfig = config.services[intent.service];
  if (serviceConfig.localOnly && intent.environment !== 'local') {
    return {
      intent,
      serviceUrl: null,
      suggestion: `Service ${intent.service} is only available locally. Use "locally" or "from local" in your query.`
    };
  }

  const serviceUrl = serviceConfig.environments[intent.environment]?.url || null;
  if (!serviceUrl) {
    return {
      intent,
      serviceUrl: null,
      suggestion: `Service ${intent.service} is not available in ${intent.environment} environment.`
    };
  }

  // Fetch swagger spec
  const swagger = await fetchSwagger(intent.service, intent.environment, config);
  const swaggerResult = {
    available: !!swagger,
    matchingEndpoints: swagger ? findMatchingEndpoints(swagger, intent) : undefined
  };

  // If we have a suggested endpoint and autoExecute is true, make the API call
  let apiResponse: ApiResponse | undefined;

  if (autoExecute && intent.suggestedEndpoint && swagger) {
    apiResponse = await callApi({
      service: intent.service,
      environment: intent.environment,
      endpoint: intent.suggestedEndpoint,
      method: intent.method,
      body,
      headers,
      merchantId: intent.merchantId
    }, config);
  }

  return {
    intent,
    serviceUrl,
    swagger: swaggerResult,
    apiResponse,
    suggestion: !apiResponse ? buildNextStepSuggestion(intent, swaggerResult.matchingEndpoints) : undefined
  };
}

function findMatchingEndpoints(swagger: unknown, intent: AnalyzedIntent): EndpointInfo[] {
  // Cast swagger to expected type - the actual implementation handles typing
  const endpoints = listEndpoints(swagger as Parameters<typeof listEndpoints>[0]);

  if (intent.ids.length > 0 && intent.ids[0].resourceType) {
    const resourceType = intent.ids[0].resourceType;
    return endpoints.filter(e =>
      e.path.toLowerCase().includes(resourceType.toLowerCase()) &&
      e.method === intent.method
    );
  }

  // Match by keywords
  return endpoints.filter(e => {
    const pathLower = e.path.toLowerCase();
    return intent.matchedKeywords.some(kw => pathLower.includes(kw.toLowerCase()));
  }).slice(0, 10); // Limit results
}

function buildNoServiceSuggestion(intent: AnalyzedIntent, config: McpConfig): string {
  const availableServices = Object.keys(config.services).join(', ');
  return `Could not determine which service to use. Detected keywords: ${intent.matchedKeywords.length > 0 ? intent.matchedKeywords.join(', ') : 'none'}. Available services: ${availableServices}. Try including specific keywords like "order", "product", "inventory", etc.`;
}

function buildNextStepSuggestion(intent: AnalyzedIntent, endpoints?: EndpointInfo[]): string {
  if (!endpoints || endpoints.length === 0) {
    return `Use fetch_swagger to explore available endpoints for ${intent.service}.`;
  }

  const endpointList = endpoints.slice(0, 5).map(e => `  ${e.method} ${e.path}`).join('\n');
  return `Matching endpoints found:\n${endpointList}\n\nUse call_api to execute a specific endpoint.`;
}
