import { describe, it, expect, vi, beforeEach } from 'vitest';
import { writeConfig, addService, removeService, addEnvironment, removeEnvironment, setSwaggerPath } from '../../../src/core/config/writer.js';
import fs from 'node:fs';

vi.mock('node:fs');

const BASE_CONFIG = {
  version: '1.0' as const,
  defaults: { environment: 'qa', swaggerPath: '/api/docs-json' },
  services: {},
  environmentKeywords: {},
};

describe('addService', () => {
  it('adds a new service to config', () => {
    const config = { ...BASE_CONFIG, services: {} };
    const updated = addService(config, 'os-pay', {
      keywords: ['payment', 'refund'],
      idPrefixes: ['pay_'],
      type: 'rest',
      localOnly: false,
      environments: { qa: { url: 'https://qa-pay.example.com' } },
    });
    expect(updated.services['os-pay']).toBeDefined();
    expect(updated.services['os-pay'].keywords).toEqual(['payment', 'refund']);
  });

  it('throws on duplicate service name', () => {
    const config = {
      ...BASE_CONFIG,
      services: { 'os-pay': { keywords: ['pay'], idPrefixes: [], type: 'rest' as const, localOnly: false, environments: {} } },
    };
    expect(() =>
      addService(config, 'os-pay', { keywords: ['pay'], idPrefixes: [], type: 'rest', localOnly: false, environments: {} })
    ).toThrow("Service 'os-pay' already exists");
  });
});

describe('removeService', () => {
  it('removes an existing service', () => {
    const config = {
      ...BASE_CONFIG,
      services: { 'os-pay': { keywords: ['pay'], idPrefixes: [], type: 'rest' as const, localOnly: false, environments: {} } },
    };
    const updated = removeService(config, 'os-pay');
    expect(updated.services['os-pay']).toBeUndefined();
  });

  it('throws on unknown service', () => {
    expect(() => removeService(BASE_CONFIG, 'os-nope')).toThrow("Service 'os-nope' not found");
  });
});

describe('addEnvironment', () => {
  it('adds env to existing service', () => {
    const config = {
      ...BASE_CONFIG,
      services: { 'os-pay': { keywords: ['pay'], idPrefixes: [], type: 'rest' as const, localOnly: false, environments: {} } },
    };
    const updated = addEnvironment(config, 'os-pay', 'qa', 'https://qa.example.com');
    expect(updated.services['os-pay'].environments.qa.url).toBe('https://qa.example.com');
  });

  it('throws on invalid URL', () => {
    const config = {
      ...BASE_CONFIG,
      services: { 'os-pay': { keywords: ['pay'], idPrefixes: [], type: 'rest' as const, localOnly: false, environments: {} } },
    };
    expect(() => addEnvironment(config, 'os-pay', 'qa', 'not-a-url')).toThrow();
  });

  it('throws on unknown service', () => {
    expect(() => addEnvironment(BASE_CONFIG, 'os-nope', 'qa', 'https://qa.example.com')).toThrow("Service 'os-nope' not found");
  });
});

describe('removeEnvironment', () => {
  it('removes an existing environment', () => {
    const config = {
      ...BASE_CONFIG,
      services: { 'os-pay': { keywords: ['pay'], idPrefixes: [], type: 'rest' as const, localOnly: false, environments: { qa: { url: 'https://qa.example.com' } } } },
    };
    const updated = removeEnvironment(config, 'os-pay', 'qa');
    expect(updated.services['os-pay'].environments.qa).toBeUndefined();
  });

  it('throws on unknown service', () => {
    expect(() => removeEnvironment(BASE_CONFIG, 'os-nope', 'qa')).toThrow("Service 'os-nope' not found");
  });

  it('throws on unknown environment', () => {
    const config = {
      ...BASE_CONFIG,
      services: { 'os-pay': { keywords: ['pay'], idPrefixes: [], type: 'rest' as const, localOnly: false, environments: {} } },
    };
    expect(() => removeEnvironment(config, 'os-pay', 'qa')).toThrow("Environment 'qa' not found");
  });
});

describe('setSwaggerPath', () => {
  it('sets swagger path on a service', () => {
    const config = {
      ...BASE_CONFIG,
      services: { 'os-pay': { keywords: ['pay'], idPrefixes: [], type: 'rest' as const, localOnly: false, environments: {} } },
    };
    const updated = setSwaggerPath(config, 'os-pay', '/docs/swagger');
    expect(updated.services['os-pay'].swaggerPath).toBe('/docs/swagger');
  });

  it('throws on unknown service', () => {
    expect(() => setSwaggerPath(BASE_CONFIG, 'os-nope', '/docs')).toThrow("Service 'os-nope' not found");
  });
});

describe('writeConfig', () => {
  it('writes JSON to file', () => {
    vi.mocked(fs.writeFileSync).mockImplementation(() => {});
    writeConfig('/fake/path.json', BASE_CONFIG);
    expect(fs.writeFileSync).toHaveBeenCalledWith(
      '/fake/path.json',
      expect.stringContaining('"version": "1.0"'),
      'utf-8'
    );
  });
});
