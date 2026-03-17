import { describe, it, expect } from 'vitest';
import { ConfigSchema, ServiceSchema } from '../../../src/core/config/schema.js';

describe('ConfigSchema', () => {
  it('validates a minimal valid config', () => {
    const config = {
      version: '1.0',
      services: {},
    };
    const result = ConfigSchema.safeParse(config);
    expect(result.success).toBe(true);
  });

  it('applies defaults for missing optional fields', () => {
    const config = { version: '1.0' };
    const result = ConfigSchema.parse(config);
    expect(result.defaults.environment).toBe('qa');
    expect(result.defaults.swaggerPath).toBe('/api/docs-json');
    expect(result.services).toEqual({});
    expect(result.environmentKeywords).toEqual({});
  });

  it('validates a full config with services', () => {
    const config = {
      version: '1.0',
      services: {
        'os-order': {
          keywords: ['order', 'checkout'],
          idPrefixes: ['ordr_'],
          type: 'rest',
          environments: {
            qa: { url: 'https://qa-os-order.example.com' },
          },
        },
      },
    };
    const result = ConfigSchema.safeParse(config);
    expect(result.success).toBe(true);
  });

  it('rejects service with no keywords', () => {
    const service = {
      keywords: [],
      environments: { qa: { url: 'https://example.com' } },
    };
    const result = ServiceSchema.safeParse(service);
    expect(result.success).toBe(false);
  });

  it('rejects invalid URL in environment', () => {
    const service = {
      keywords: ['test'],
      environments: { qa: { url: 'not-a-url' } },
    };
    const result = ServiceSchema.safeParse(service);
    expect(result.success).toBe(false);
  });

  it('defaults type to rest and localOnly to false', () => {
    const service = {
      keywords: ['test'],
      environments: { qa: { url: 'https://example.com' } },
    };
    const result = ServiceSchema.parse(service);
    expect(result.type).toBe('rest');
    expect(result.localOnly).toBe(false);
  });

  it('allows kafka type with empty environments', () => {
    const service = {
      keywords: ['kafka'],
      type: 'kafka',
      environments: {},
    };
    const result = ServiceSchema.safeParse(service);
    expect(result.success).toBe(true);
  });
});
