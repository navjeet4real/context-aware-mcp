import type { McpConfig } from '../core/config/types.js';
import { getAvailableServices } from '../services/intent-analyzer.js';

export interface ListServicesInput {
  environment?: string;
  showKeywords?: boolean;
}

export interface ServiceInfo {
  name: string;
  url: string;
  keywords?: string[];
  idPrefixes?: string[];
  localOnly: boolean;
}

export interface ListServicesResult {
  environment: string;
  services: ServiceInfo[];
  environmentKeywords: Record<string, string[]>;
}

export function listServicesTool(input: ListServicesInput = {}, config: McpConfig): ListServicesResult {
  const { environment = config.defaults.environment, showKeywords = true } = input;

  const availableServiceNames = getAvailableServices(environment, config);

  const services: ServiceInfo[] = availableServiceNames.map(name => {
    const serviceConfig = config.services[name];
    const serviceInfo: ServiceInfo = {
      name,
      url: serviceConfig.environments[environment]?.url ?? '',
      localOnly: serviceConfig.localOnly || false
    };

    if (showKeywords) {
      serviceInfo.keywords = serviceConfig.keywords;
      serviceInfo.idPrefixes = serviceConfig.idPrefixes;
    }

    return serviceInfo;
  });

  return {
    environment,
    services,
    environmentKeywords: config.environmentKeywords
  };
}
