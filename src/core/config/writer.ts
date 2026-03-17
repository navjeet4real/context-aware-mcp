import fs from 'node:fs';
import { EnvironmentSchema } from './schema.js';
import type { McpConfig, ServiceConfig } from './types.js';

export function writeConfig(configPath: string, config: McpConfig): void {
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n', 'utf-8');
}

export function addService(
  config: McpConfig,
  name: string,
  service: Omit<ServiceConfig, 'idPrefixes' | 'swaggerPath'> & { idPrefixes?: string[]; swaggerPath?: string }
): McpConfig {
  if (config.services[name]) {
    throw new Error(`Service '${name}' already exists. Use 'add-env' to add environments.`);
  }
  return {
    ...config,
    services: {
      ...config.services,
      [name]: {
        keywords: service.keywords,
        idPrefixes: service.idPrefixes ?? [],
        swaggerPath: service.swaggerPath,
        type: service.type ?? 'rest',
        localOnly: service.localOnly ?? false,
        environments: service.environments ?? {},
      },
    },
  };
}

export function removeService(config: McpConfig, name: string): McpConfig {
  if (!config.services[name]) {
    throw new Error(`Service '${name}' not found. Available: ${Object.keys(config.services).join(', ')}`);
  }
  const { [name]: _, ...rest } = config.services;
  return { ...config, services: rest };
}

export function addEnvironment(config: McpConfig, serviceName: string, envName: string, url: string): McpConfig {
  EnvironmentSchema.parse({ url });
  const service = config.services[serviceName];
  if (!service) {
    throw new Error(`Service '${serviceName}' not found. Available: ${Object.keys(config.services).join(', ')}`);
  }
  return {
    ...config,
    services: {
      ...config.services,
      [serviceName]: {
        ...service,
        environments: {
          ...service.environments,
          [envName]: { url },
        },
      },
    },
  };
}

export function removeEnvironment(config: McpConfig, serviceName: string, envName: string): McpConfig {
  const service = config.services[serviceName];
  if (!service) {
    throw new Error(`Service '${serviceName}' not found.`);
  }
  if (!service.environments[envName]) {
    throw new Error(`Environment '${envName}' not found on service '${serviceName}'.`);
  }
  const { [envName]: _, ...restEnvs } = service.environments;
  return {
    ...config,
    services: {
      ...config.services,
      [serviceName]: { ...service, environments: restEnvs },
    },
  };
}

export function setSwaggerPath(config: McpConfig, serviceName: string, swaggerPath: string): McpConfig {
  const service = config.services[serviceName];
  if (!service) {
    throw new Error(`Service '${serviceName}' not found.`);
  }
  return {
    ...config,
    services: {
      ...config.services,
      [serviceName]: { ...service, swaggerPath },
    },
  };
}
