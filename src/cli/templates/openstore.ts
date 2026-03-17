import type { McpConfig } from '../../core/config/types.js';

export function getOpenstoreTemplate(): McpConfig {
  return {
    version: '1.0',
    defaults: { environment: 'qa', swaggerPath: '/api/docs-json' },
    services: {
      'os-order': {
        keywords: ['order', 'orders', 'checkout', 'cart', 'discount', 'discounts', 'coupon', 'payment', 'shipping', 'fulfillment'],
        idPrefixes: ['ordr_'],
        type: 'rest',
        localOnly: false,
        environments: {
          local: { url: 'http://localhost:3001' },
          qa: { url: 'https://qa-os-order.dev.gokwik.io' },
          dev: { url: 'https://dev-os-order.dev.gokwik.io' },
          sandbox: { url: 'https://sandbox-os-order.dev.gokwik.io' },
        },
      },
      'os-item': {
        keywords: ['product', 'products', 'item', 'items', 'variant', 'variants', 'collection', 'collections', 'category', 'categories', 'sku', 'price', 'pricing', 'media', 'images'],
        idPrefixes: ['prod_', 'var_', 'coll_'],
        type: 'rest',
        localOnly: false,
        environments: {
          local: { url: 'http://localhost:3003' },
          qa: { url: 'https://qa-os-item.dev.gokwik.io' },
          dev: { url: 'https://dev-os-item.dev.gokwik.io' },
          sandbox: { url: 'https://sandbox-os-item.dev.gokwik.io' },
        },
      },
      'os-inventory': {
        keywords: ['inventory', 'stock', 'warehouse', 'location', 'locations', 'quantity', 'availability'],
        idPrefixes: ['inv_'],
        type: 'rest',
        localOnly: false,
        environments: {
          local: { url: 'http://localhost:3002' },
          qa: { url: 'https://qa-os-inventory.dev.gokwik.io' },
          dev: { url: 'https://dev-os-inventory.dev.gokwik.io' },
          sandbox: { url: 'https://sandbox-os-inventory.dev.gokwik.io' },
        },
      },
      'os-worker': {
        keywords: ['worker', 'job', 'jobs', 'queue', 'task', 'tasks', 'sync', 'synchronize', 'shopify', 'background'],
        idPrefixes: [],
        type: 'rest',
        localOnly: true,
        environments: {
          local: { url: 'http://localhost:3004' },
        },
      },
      'os-ecosystem': {
        keywords: ['app', 'apps', 'application', 'oauth', 'integration', 'ecosystem', 'api key', 'webhook', 'developer', 'merchant'],
        idPrefixes: [],
        type: 'rest',
        localOnly: false,
        environments: {
          local: { url: 'http://localhost:3005' },
          qa: { url: 'https://qa-os-ecosystem.dev.gokwik.io' },
          dev: { url: 'https://dev-os-ecosystem.dev.gokwik.io' },
          sandbox: { url: 'https://sandbox-os-ecosystem.dev.gokwik.io' },
        },
      },
      'os-edd': {
        keywords: ['edd', 'estimated delivery', 'delivery date', 'tracking', 'shipment', 'carrier', 'courier', 'eta'],
        idPrefixes: [],
        type: 'rest',
        localOnly: false,
        environments: {
          local: { url: 'http://localhost:3006' },
          qa: { url: 'https://qa-os-edd.dev.gokwik.io' },
          dev: { url: 'https://dev-os-edd.dev.gokwik.io' },
          sandbox: { url: 'https://sandbox-os-edd.dev.gokwik.io' },
        },
      },
      'os-bulk-ops': {
        keywords: ['bulk', 'bulk ops', 'import', 'export', 'batch', 'migration', 'bulk operation', 'bulk job'],
        idPrefixes: [],
        type: 'rest',
        localOnly: false,
        environments: {
          local: { url: 'http://localhost:3007' },
          qa: { url: 'https://qa-os-bulk-ops.dev.gokwik.io' },
          dev: { url: 'https://dev-os-bulk-ops.dev.gokwik.io' },
          sandbox: { url: 'https://sandbox-os-bulk-ops.dev.gokwik.io' },
        },
      },
      'os-resources': {
        keywords: ['resource', 'resources', 'media', 'asset', 'assets', 'file', 'files', 'upload', 'content library'],
        idPrefixes: [],
        type: 'rest',
        localOnly: false,
        environments: {
          local: { url: 'http://localhost:3008' },
          qa: { url: 'https://qa-os-resources.dev.gokwik.io' },
          dev: { url: 'https://dev-os-resources.dev.gokwik.io' },
          sandbox: { url: 'https://sandbox-os-resources.dev.gokwik.io' },
        },
      },
      kafka: {
        keywords: ['kafka', 'topic', 'topics', 'message', 'messages', 'event', 'events', 'consumer', 'producer', 'partition', 'partitions', 'offset', 'offsets', 'lag', 'consumer group', 'consumer-group'],
        idPrefixes: [],
        type: 'kafka',
        localOnly: false,
        environments: {},
      },
    },
    environmentKeywords: {
      qa: ['from qa', 'in qa', 'qa environment', 'qa env', 'on qa'],
      dev: ['from dev', 'in dev', 'dev environment', 'dev env', 'development', 'on dev'],
      local: ['from local', 'locally', 'local environment', 'localhost', 'on local'],
      sandbox: ['from sandbox', 'in sandbox', 'sandbox environment', 'sandbox env', 'on sandbox'],
    },
  };
}
