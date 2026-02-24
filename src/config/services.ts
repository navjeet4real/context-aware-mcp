export type Environment = 'local' | 'qa' | 'dev';

export interface ServiceConfig {
  keywords: string[];
  idPrefixes: string[];
  urls: Partial<Record<Environment, string>>;
  localOnly?: boolean;
}

// Helper to get environment variable with fallback
const getEnv = (key: string, fallback: string): string =>
  process.env[key] || fallback;

export const SERVICES: Record<string, ServiceConfig> = {
  'os-order': {
    keywords: ['order', 'orders', 'checkout', 'cart', 'discount', 'discounts', 'coupon', 'payment', 'shipping', 'fulfillment'],
    idPrefixes: ['ordr_'],
    urls: {
      local: getEnv('OS_ORDER_LOCAL_URL', 'http://localhost:3001'),
      qa: getEnv('OS_ORDER_QA_URL', 'https://qa-os-order.dev.gokwik.io'),
      dev: getEnv('OS_ORDER_DEV_URL', 'https://dev-os-order.dev.gokwik.io')
    }
  },
  'os-item': {
    keywords: ['product', 'products', 'item', 'items', 'variant', 'variants', 'collection', 'collections', 'category', 'categories', 'sku', 'price', 'pricing', 'media', 'images'],
    idPrefixes: ['prod_', 'var_', 'coll_'],
    urls: {
      local: getEnv('OS_ITEM_LOCAL_URL', 'http://localhost:3003'),
      qa: getEnv('OS_ITEM_QA_URL', 'https://qa-os-item.dev.gokwik.io'),
      dev: getEnv('OS_ITEM_DEV_URL', 'https://dev-os-item.dev.gokwik.io')
    }
  },
  'os-inventory': {
    keywords: ['inventory', 'stock', 'warehouse', 'location', 'locations', 'quantity', 'availability'],
    idPrefixes: ['inv_'],
    urls: {
      local: getEnv('OS_INVENTORY_LOCAL_URL', 'http://localhost:3002'),
      qa: getEnv('OS_INVENTORY_QA_URL', 'https://qa-os-inventory.dev.gokwik.io'),
      dev: getEnv('OS_INVENTORY_DEV_URL', 'https://dev-os-inventory.dev.gokwik.io')
    }
  },
  'os-worker': {
    keywords: ['worker', 'job', 'jobs', 'queue', 'task', 'tasks', 'sync', 'synchronize', 'shopify', 'background'],
    idPrefixes: [],
    urls: {
      local: getEnv('OS_WORKER_LOCAL_URL', 'http://localhost:3004')
    },
    localOnly: true
  },
  'os-devecosystem': {
    keywords: ['app', 'apps', 'application', 'oauth', 'integration', 'ecosystem', 'api key', 'webhook'],
    idPrefixes: [],
    urls: {
      local: getEnv('OS_DEVECOSYSTEM_LOCAL_URL', 'http://localhost:3005')
    },
    localOnly: true
  }
};

export const ENVIRONMENT_KEYWORDS: Record<Environment, string[]> = {
  qa: ['from qa', 'in qa', 'qa environment', 'qa env', 'on qa'],
  dev: ['from dev', 'in dev', 'dev environment', 'dev env', 'development', 'on dev'],
  local: ['from local', 'locally', 'local environment', 'localhost', 'on local']
};

export const DEFAULT_ENVIRONMENT: Environment = 'qa';
// Dynamic merchant ID - configurable via environment variable
export const DEFAULT_MERCHANT_ID = process.env.DEFAULT_MERCHANT_ID || '';
export const SWAGGER_ENDPOINT = '/api/docs-json';
