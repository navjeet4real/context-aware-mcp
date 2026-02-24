import { SERVICES, DEFAULT_MERCHANT_ID, type Environment } from '../config/services.js';
import type { HttpMethod } from './intent-analyzer.js';

export interface ApiRequest {
  service: string;
  environment: Environment;
  endpoint: string;
  method: HttpMethod;
  body?: unknown;
  headers?: Record<string, string>;
  merchantId?: string | null;
}

export interface ApiResponse {
  success: boolean;
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: unknown;
  requestUrl: string;
  requestMethod: string;
  timing: number;
  error?: string;
}

export async function callApi(request: ApiRequest): Promise<ApiResponse> {
  const { service, environment, endpoint, method, body, headers, merchantId } = request;

  const serviceConfig = SERVICES[service];
  if (!serviceConfig) {
    return {
      success: false,
      status: 0,
      statusText: 'Unknown Service',
      headers: {},
      body: null,
      requestUrl: '',
      requestMethod: method,
      timing: 0,
      error: `Unknown service: ${service}`
    };
  }

  const baseUrl = serviceConfig.urls[environment];
  if (!baseUrl) {
    return {
      success: false,
      status: 0,
      statusText: 'Environment Not Available',
      headers: {},
      body: null,
      requestUrl: '',
      requestMethod: method,
      timing: 0,
      error: `Service ${service} is not available in ${environment} environment`
    };
  }

  // Normalize endpoint
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${baseUrl}${normalizedEndpoint}`;

  // Build headers
  const requestHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...headers
  };

  // Add merchant ID - use provided merchantId, or fall back to env var for any environment
  const effectiveMerchantId = merchantId || DEFAULT_MERCHANT_ID || null;
  if (effectiveMerchantId) {
    requestHeaders['merchant-mid'] = effectiveMerchantId;
  }

  const startTime = Date.now();

  try {
    const fetchOptions: RequestInit = {
      method,
      headers: requestHeaders
    };

    if (body && ['POST', 'PUT', 'PATCH'].includes(method)) {
      fetchOptions.body = JSON.stringify(body);
    }

    const response = await fetch(url, fetchOptions);
    const timing = Date.now() - startTime;

    // Parse response headers
    const responseHeaders: Record<string, string> = {};
    response.headers.forEach((value, key) => {
      responseHeaders[key] = value;
    });

    // Parse response body
    let responseBody: unknown;
    const contentType = response.headers.get('content-type') || '';

    if (contentType.includes('application/json')) {
      try {
        responseBody = await response.json();
      } catch {
        responseBody = await response.text();
      }
    } else {
      responseBody = await response.text();
    }

    return {
      success: response.ok,
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
      body: responseBody,
      requestUrl: url,
      requestMethod: method,
      timing
    };
  } catch (error) {
    const timing = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : String(error);

    return {
      success: false,
      status: 0,
      statusText: 'Network Error',
      headers: {},
      body: null,
      requestUrl: url,
      requestMethod: method,
      timing,
      error: errorMessage
    };
  }
}

export function getServiceUrl(service: string, environment: Environment): string | null {
  const config = SERVICES[service];
  if (!config) return null;
  return config.urls[environment] || null;
}
