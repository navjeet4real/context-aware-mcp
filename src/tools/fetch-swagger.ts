import { fetchSwagger as fetchSwaggerFromCache, listEndpoints, clearCache, getCacheStats } from '../services/swagger-cache.js';
import { SERVICES, type Environment } from '../config/services.js';

export interface FetchSwaggerInput {
  service: string;
  environment?: Environment;
  listPaths?: boolean;
  clearCache?: boolean;
}

export interface FetchSwaggerResult {
  success: boolean;
  service: string;
  environment: Environment;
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

export async function fetchSwaggerTool(input: FetchSwaggerInput): Promise<FetchSwaggerResult> {
  const { service, environment = 'qa', listPaths = false, clearCache: shouldClearCache = false } = input;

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
  const serviceConfig = SERVICES[service];
  if (!serviceConfig) {
    return {
      success: false,
      service,
      environment,
      serviceUrl: null,
      error: `Unknown service: ${service}. Available: ${Object.keys(SERVICES).join(', ')}`
    };
  }

  // Check environment availability
  const serviceUrl = serviceConfig.urls[environment];
  if (!serviceUrl) {
    const availableEnvs = Object.keys(serviceConfig.urls).join(', ');
    return {
      success: false,
      service,
      environment,
      serviceUrl: null,
      error: `Service ${service} not available in ${environment}. Available environments: ${availableEnvs}`
    };
  }

  // Fetch swagger
  const spec = await fetchSwaggerFromCache(service, environment);
  if (!spec) {
    return {
      success: false,
      service,
      environment,
      serviceUrl,
      error: `Failed to fetch swagger from ${serviceUrl}/api/docs-json`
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
