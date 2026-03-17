import type { McpConfig } from '../core/config/types.js';

interface CachedSwagger {
  spec: SwaggerSpec;
  fetchedAt: number;
}

interface SwaggerSpec {
  openapi?: string;
  swagger?: string;
  info: {
    title: string;
    version: string;
    description?: string;
  };
  paths: Record<string, SwaggerPathItem>;
  components?: {
    schemas?: Record<string, unknown>;
  };
}

interface SwaggerPathItem {
  get?: SwaggerOperation;
  post?: SwaggerOperation;
  put?: SwaggerOperation;
  delete?: SwaggerOperation;
  patch?: SwaggerOperation;
}

interface SwaggerOperation {
  summary?: string;
  description?: string;
  operationId?: string;
  tags?: string[];
  parameters?: SwaggerParameter[];
  requestBody?: {
    description?: string;
    required?: boolean;
    content?: Record<string, { schema: unknown }>;
  };
  responses?: Record<string, { description: string }>;
}

interface SwaggerParameter {
  name: string;
  in: 'path' | 'query' | 'header' | 'cookie';
  required?: boolean;
  description?: string;
  schema?: unknown;
}

export interface EndpointInfo {
  path: string;
  method: string;
  summary?: string;
  description?: string;
  parameters?: SwaggerParameter[];
  hasRequestBody?: boolean;
}

// Cache with 15 minute TTL
const CACHE_TTL_MS = 15 * 60 * 1000;
const swaggerCache = new Map<string, CachedSwagger>();

function getCacheKey(service: string, environment: string): string {
  return `${service}:${environment}`;
}

export async function fetchSwagger(service: string, environment: string, config: McpConfig): Promise<SwaggerSpec | null> {
  const cacheKey = getCacheKey(service, environment);

  // Check cache
  const cached = swaggerCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.spec;
  }

  const serviceConfig = config.services[service];
  if (!serviceConfig) {
    return null;
  }

  const baseUrl = serviceConfig.environments[environment]?.url;
  if (!baseUrl) {
    return null;
  }

  const swaggerPath = serviceConfig.swaggerPath ?? config.defaults.swaggerPath;

  try {
    const response = await fetch(`${baseUrl}${swaggerPath}`);
    if (!response.ok) {
      console.error(`Failed to fetch swagger for ${service} (${environment}): ${response.status}`);
      return null;
    }

    const spec = await response.json() as SwaggerSpec;

    // Cache the result
    swaggerCache.set(cacheKey, {
      spec,
      fetchedAt: Date.now()
    });

    return spec;
  } catch (error) {
    console.error(`Error fetching swagger for ${service} (${environment}):`, error);
    return null;
  }
}

export function clearCache(service?: string, environment?: string): void {
  if (service && environment) {
    swaggerCache.delete(getCacheKey(service, environment));
  } else if (service) {
    for (const key of swaggerCache.keys()) {
      if (key.startsWith(`${service}:`)) {
        swaggerCache.delete(key);
      }
    }
  } else {
    swaggerCache.clear();
  }
}

export function listEndpoints(spec: SwaggerSpec): EndpointInfo[] {
  const endpoints: EndpointInfo[] = [];

  for (const [path, pathItem] of Object.entries(spec.paths)) {
    for (const [method, operation] of Object.entries(pathItem)) {
      if (['get', 'post', 'put', 'delete', 'patch'].includes(method)) {
        const op = operation as SwaggerOperation;
        endpoints.push({
          path,
          method: method.toUpperCase(),
          summary: op.summary,
          description: op.description,
          parameters: op.parameters,
          hasRequestBody: !!op.requestBody
        });
      }
    }
  }

  return endpoints;
}

export function findEndpoint(spec: SwaggerSpec, path: string, method: string): SwaggerOperation | null {
  const pathItem = spec.paths[path];
  if (!pathItem) {
    // Try to find a matching path with parameters
    for (const [specPath, item] of Object.entries(spec.paths)) {
      if (pathMatches(specPath, path)) {
        const operation = item[method.toLowerCase() as keyof SwaggerPathItem];
        if (operation) {
          return operation as SwaggerOperation;
        }
      }
    }
    return null;
  }

  const operation = pathItem[method.toLowerCase() as keyof SwaggerPathItem];
  return operation as SwaggerOperation || null;
}

function pathMatches(specPath: string, actualPath: string): boolean {
  // Convert spec path like /api/orders/{id} to regex
  const regexStr = specPath
    .replace(/\{[^}]+\}/g, '[^/]+')
    .replace(/\//g, '\\/');

  const regex = new RegExp(`^${regexStr}$`);
  return regex.test(actualPath);
}

export function getCacheStats(): { size: number; entries: string[] } {
  return {
    size: swaggerCache.size,
    entries: Array.from(swaggerCache.keys())
  };
}
