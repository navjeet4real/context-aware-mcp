export type Environment = 'local' | 'qa' | 'dev' | 'sandbox';

export type ServiceType = 'rest' | 'kafka';

export interface ServiceConfig {
  keywords: string[];
  idPrefixes: string[];
  urls: Partial<Record<Environment, string>>;
  localOnly?: boolean;
  type?: ServiceType;
}

// Kafka-specific configuration
export interface KafkaConfig {
  brokers: string[];
  ssl: boolean;
  sasl?: {
    mechanism: 'scram-sha-512';
    username: string;
    password: string;
  };
  clientId: string;
}

// Helper to parse Kafka brokers from env
const parseKafkaBrokers = (): string[] => {
  const brokers = process.env.MCP_KAFKA_BROKERS;
  return brokers ? brokers.split(',').map(b => b.trim()) : ['localhost:9092'];
};

// Get Kafka configuration from environment
export const getKafkaConfig = (): KafkaConfig => {
  const username = process.env.MCP_KAFKA_USERNAME;
  const password = process.env.MCP_KAFKA_PASSWORD;

  return {
    clientId: 'context-aware-mcp',
    brokers: parseKafkaBrokers(),
    ssl: process.env.MCP_KAFKA_SSL === 'true',
    sasl: username && password ? {
      mechanism: 'scram-sha-512',
      username,
      password,
    } : undefined,
  };
};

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
      dev: getEnv('OS_ORDER_DEV_URL', 'https://dev-os-order.dev.gokwik.io'),
      sandbox: getEnv('OS_ORDER_SANDBOX_URL', 'https://sandbox-os-order.dev.gokwik.io')
    }
  },
  'os-item': {
    keywords: ['product', 'products', 'item', 'items', 'variant', 'variants', 'collection', 'collections', 'category', 'categories', 'sku', 'price', 'pricing', 'media', 'images'],
    idPrefixes: ['prod_', 'var_', 'coll_'],
    urls: {
      local: getEnv('OS_ITEM_LOCAL_URL', 'http://localhost:3003'),
      qa: getEnv('OS_ITEM_QA_URL', 'https://qa-os-item.dev.gokwik.io'),
      dev: getEnv('OS_ITEM_DEV_URL', 'https://dev-os-item.dev.gokwik.io'),
      sandbox: getEnv('OS_ITEM_SANDBOX_URL', 'https://sandbox-os-item.dev.gokwik.io')
    }
  },
  'os-inventory': {
    keywords: ['inventory', 'stock', 'warehouse', 'location', 'locations', 'quantity', 'availability'],
    idPrefixes: ['inv_'],
    urls: {
      local: getEnv('OS_INVENTORY_LOCAL_URL', 'http://localhost:3002'),
      qa: getEnv('OS_INVENTORY_QA_URL', 'https://qa-os-inventory.dev.gokwik.io'),
      dev: getEnv('OS_INVENTORY_DEV_URL', 'https://dev-os-inventory.dev.gokwik.io'),
      sandbox: getEnv('OS_INVENTORY_SANDBOX_URL', 'https://sandbox-os-inventory.dev.gokwik.io')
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
  'os-ecosystem': {
    keywords: ['app', 'apps', 'application', 'oauth', 'integration', 'ecosystem', 'api key', 'webhook', 'developer', 'merchant'],
    idPrefixes: [],
    urls: {
      local: getEnv('OS_ECOSYSTEM_LOCAL_URL', 'http://localhost:3005'),
      qa: getEnv('OS_ECOSYSTEM_QA_URL', 'https://qa-os-ecosystem.dev.gokwik.io'),
      dev: getEnv('OS_ECOSYSTEM_DEV_URL', 'https://dev-os-ecosystem.dev.gokwik.io'),
      sandbox: getEnv('OS_ECOSYSTEM_SANDBOX_URL', 'https://sandbox-os-ecosystem.dev.gokwik.io')
    }
  },
  'os-edd': {
    keywords: ['edd', 'estimated delivery', 'delivery date', 'tracking', 'shipment', 'carrier', 'courier', 'eta'],
    idPrefixes: [],
    urls: {
      local: getEnv('OS_EDD_LOCAL_URL', 'http://localhost:3006'),
      qa: getEnv('OS_EDD_QA_URL', 'https://qa-os-edd.dev.gokwik.io'),
      dev: getEnv('OS_EDD_DEV_URL', 'https://dev-os-edd.dev.gokwik.io'),
      sandbox: getEnv('OS_EDD_SANDBOX_URL', 'https://sandbox-os-edd.dev.gokwik.io')
    }
  },
  'os-bulk-ops': {
    keywords: ['bulk', 'bulk ops', 'import', 'export', 'batch', 'migration', 'bulk operation', 'bulk job'],
    idPrefixes: [],
    urls: {
      local: getEnv('OS_BULK_OPS_LOCAL_URL', 'http://localhost:3007'),
      qa: getEnv('OS_BULK_OPS_QA_URL', 'https://qa-os-bulk-ops.dev.gokwik.io'),
      dev: getEnv('OS_BULK_OPS_DEV_URL', 'https://dev-os-bulk-ops.dev.gokwik.io'),
      sandbox: getEnv('OS_BULK_OPS_SANDBOX_URL', 'https://sandbox-os-bulk-ops.dev.gokwik.io')
    }
  },
  'os-resources': {
    keywords: ['resource', 'resources', 'media', 'asset', 'assets', 'file', 'files', 'upload', 'content library'],
    idPrefixes: [],
    urls: {
      local: getEnv('OS_RESOURCES_LOCAL_URL', 'http://localhost:3008'),
      qa: getEnv('OS_RESOURCES_QA_URL', 'https://qa-os-resources.dev.gokwik.io'),
      dev: getEnv('OS_RESOURCES_DEV_URL', 'https://dev-os-resources.dev.gokwik.io'),
      sandbox: getEnv('OS_RESOURCES_SANDBOX_URL', 'https://sandbox-os-resources.dev.gokwik.io')
    }
  },
  'kafka': {
    keywords: ['kafka', 'topic', 'topics', 'message', 'messages', 'event', 'events', 'consumer', 'producer', 'partition', 'partitions', 'offset', 'offsets', 'lag', 'consumer group', 'consumer-group'],
    idPrefixes: [],
    urls: {},
    type: 'kafka'
  }
};

export const ENVIRONMENT_KEYWORDS: Record<Environment, string[]> = {
  qa: ['from qa', 'in qa', 'qa environment', 'qa env', 'on qa'],
  dev: ['from dev', 'in dev', 'dev environment', 'dev env', 'development', 'on dev'],
  local: ['from local', 'locally', 'local environment', 'localhost', 'on local'],
  sandbox: ['from sandbox', 'in sandbox', 'sandbox environment', 'sandbox env', 'on sandbox']
};

export const DEFAULT_ENVIRONMENT: Environment = 'qa';
// Dynamic merchant ID - configurable via environment variable
export const DEFAULT_MERCHANT_ID = process.env.DEFAULT_MERCHANT_ID || '';
export const SWAGGER_ENDPOINT = '/api/docs-json';
