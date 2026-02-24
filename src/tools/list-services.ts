import { SERVICES, type Environment } from '../config/services.js';
import { getAvailableServices } from '../services/intent-analyzer.js';

export interface ListServicesInput {
  environment?: Environment;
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
  environment: Environment;
  services: ServiceInfo[];
  environmentKeywords: {
    qa: string[];
    dev: string[];
    local: string[];
  };
}

export function listServicesTool(input: ListServicesInput = {}): ListServicesResult {
  const { environment = 'qa', showKeywords = true } = input;

  const availableServiceNames = getAvailableServices(environment);

  const services: ServiceInfo[] = availableServiceNames.map(name => {
    const config = SERVICES[name];
    const serviceInfo: ServiceInfo = {
      name,
      url: config.urls[environment]!,
      localOnly: config.localOnly || false
    };

    if (showKeywords) {
      serviceInfo.keywords = config.keywords;
      serviceInfo.idPrefixes = config.idPrefixes;
    }

    return serviceInfo;
  });

  return {
    environment,
    services,
    environmentKeywords: {
      qa: ['from qa', 'in qa', 'qa environment'],
      dev: ['from dev', 'in dev', 'development'],
      local: ['from local', 'locally', 'localhost']
    }
  };
}
