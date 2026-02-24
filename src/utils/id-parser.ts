import { SERVICES } from '../config/services.js';

export interface ParsedId {
  id: string;
  prefix: string;
  service: string | null;
  resourceType: string | null;
}

const ID_PREFIX_TO_RESOURCE: Record<string, string> = {
  'ordr_': 'orders',
  'prod_': 'products',
  'var_': 'variants',
  'coll_': 'collections',
  'inv_': 'inventory'
};

export function extractIds(text: string): ParsedId[] {
  const ids: ParsedId[] = [];

  // Match IDs with known prefixes
  const idPattern = /\b(ordr_|prod_|var_|coll_|inv_)[\w]+/gi;
  const matches = text.match(idPattern) || [];

  for (const match of matches) {
    const prefix = match.substring(0, match.indexOf('_') + 1).toLowerCase();
    let service: string | null = null;

    // Find which service this ID belongs to
    for (const [serviceName, config] of Object.entries(SERVICES)) {
      if (config.idPrefixes.some(p => p.toLowerCase() === prefix)) {
        service = serviceName;
        break;
      }
    }

    ids.push({
      id: match,
      prefix,
      service,
      resourceType: ID_PREFIX_TO_RESOURCE[prefix] || null
    });
  }

  return ids;
}

export function getResourceTypeFromId(id: string): string | null {
  for (const [prefix, resource] of Object.entries(ID_PREFIX_TO_RESOURCE)) {
    if (id.toLowerCase().startsWith(prefix)) {
      return resource;
    }
  }
  return null;
}

export function getServiceFromId(id: string): string | null {
  const underscoreIndex = id.indexOf('_');
  if (underscoreIndex === -1) {
    return null;
  }
  const prefix = id.substring(0, underscoreIndex + 1).toLowerCase();

  for (const [serviceName, config] of Object.entries(SERVICES)) {
    if (config.idPrefixes.some(p => p.toLowerCase() === prefix)) {
      return serviceName;
    }
  }

  return null;
}
