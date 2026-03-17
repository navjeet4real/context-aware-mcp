import type { McpConfig } from '../core/config/types.js';

export interface ParsedId {
  id: string;
  prefix: string;
  service: string | null;
  resourceType: string | null;
}

export function buildIdPrefixMap(config: McpConfig): { prefixToService: Record<string, string>; regex: RegExp } {
  const prefixToService: Record<string, string> = {};
  const allPrefixes: string[] = [];

  for (const [serviceName, serviceConfig] of Object.entries(config.services)) {
    for (const prefix of serviceConfig.idPrefixes) {
      prefixToService[prefix.toLowerCase()] = serviceName;
      allPrefixes.push(prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    }
  }

  const regex = allPrefixes.length > 0
    ? new RegExp(`\\b(${allPrefixes.join('|')})[\\w]+`, 'gi')
    : /(?!)/; // never-matching regex if no prefixes

  return { prefixToService, regex };
}

export function extractIds(text: string, config: McpConfig): ParsedId[] {
  const { prefixToService, regex } = buildIdPrefixMap(config);
  const ids: ParsedId[] = [];
  const matches = text.match(regex) || [];

  for (const match of matches) {
    const prefix = match.substring(0, match.indexOf('_') + 1).toLowerCase();
    ids.push({
      id: match,
      prefix,
      service: prefixToService[prefix] || null,
      resourceType: null, // Deferred: S2 recommendation
    });
  }

  return ids;
}

export function getServiceFromId(id: string, config: McpConfig): string | null {
  const underscoreIndex = id.indexOf('_');
  if (underscoreIndex === -1) return null;
  const prefix = id.substring(0, underscoreIndex + 1).toLowerCase();

  for (const [serviceName, serviceConfig] of Object.entries(config.services)) {
    if (serviceConfig.idPrefixes.some(p => p.toLowerCase() === prefix)) {
      return serviceName;
    }
  }
  return null;
}
