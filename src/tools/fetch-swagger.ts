import { fetchSwagger as fetchSwaggerFromCache, listEndpoints, clearCache, getCacheStats } from '../services/swagger-cache.js';
import type { McpConfig } from '../core/config/types.js';

export interface FetchSwaggerInput {
  service: string;
  environment?: string;
  listPaths?: boolean;
  clearCache?: boolean;
}

export interface FetchSwaggerResult {
  success: boolean;
  service: string;
  environment: string;
  serviceUrl: string | null;
  swagger?: {
    title: string;
    version: string;
    description?: string;
    pathCount: number;
    paths?: string[];
  };
  endpoints?: Array<{
    method: string;
    path: string;
    summary?: string;
  }>;
  error?: string;
  cacheStats?: {
    size: number;
    entries: string[];
  };
}

export async function fetchSwaggerTool(input: FetchSwaggerInput, config: McpConfig): Promise<FetchSwaggerResult> {
  const { service, environment = config.defaults.environment, listPaths = false, clearCache: shouldClearCache = false } = input;

  // Handle cache clear request
  if (shouldClearCache) {
    clearCache(service, environment);
    return {
      success: true,
      service,
      environment,
      serviceUrl: null,
      cacheStats: getCacheStats()
    };
  }

  // Validate service
  const serviceConfig = config.services[service];
  if (!serviceConfig) {
    return {
      success: false,
      service,
      environment,
      serviceUrl: null,
      error: `Unknown service: ${service}. Available: ${Object.keys(config.services).join(', ')}`
    };
  }

  // Check environment availability
  const serviceUrl = serviceConfig.environments[environment]?.url || null;
  if (!serviceUrl) {
    const availableEnvs = Object.keys(serviceConfig.environments).join(', ');
    return {
      success: false,
      service,
      environment,
      serviceUrl: null,
      error: `Service ${service} not available in ${environment}. Available environments: ${availableEnvs}`
    };
  }

  // Fetch swagger
  const spec = await fetchSwaggerFromCache(service, environment, config);
  if (!spec) {
    return {
      success: false,
      service,
      environment,
      serviceUrl,
      error: `Failed to fetch swagger from ${serviceUrl}${serviceConfig.swaggerPath ?? config.defaults.swaggerPath}`
    };
  }

  const result: FetchSwaggerResult = {
    success: true,
    service,
    environment,
    serviceUrl,
    swagger: {
      title: spec.info.title,
      version: spec.info.version,
      description: spec.info.description,
      pathCount: Object.keys(spec.paths).length
    }
  };

  if (listPaths) {
    result.swagger!.paths = Object.keys(spec.paths).sort();
  }

  // Always include endpoints summary
  const endpoints = listEndpoints(spec);
  result.endpoints = endpoints.map(e => ({
    method: e.method,
    path: e.path,
    summary: e.summary
  }));

  return result;
}
