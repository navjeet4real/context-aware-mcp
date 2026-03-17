import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readConfig, resolveConfigPath } from '../../../src/core/config/reader.js';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

vi.mock('node:fs');

const VALID_CONFIG = JSON.stringify({
  version: '1.0',
  services: {
    'test-service': {
      keywords: ['test'],
      environments: { qa: { url: 'https://qa.example.com' } },
    },
  },
});

describe('resolveConfigPath', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    delete process.env.MCP_CONFIG_PATH;
  });

  it('uses MCP_CONFIG_PATH env var when set', () => {
    process.env.MCP_CONFIG_PATH = '/custom/path/mcp-config.json';
    vi.mocked(fs.existsSync).mockReturnValue(true);
    expect(resolveConfigPath()).toBe('/custom/path/mcp-config.json');
  });

  it('falls back to CWD mcp-config.json', () => {
    vi.mocked(fs.existsSync).mockImplementation((p) => {
      return String(p) === path.join(process.cwd(), 'mcp-config.json');
    });
    expect(resolveConfigPath()).toBe(path.join(process.cwd(), 'mcp-config.json'));
  });

  it('returns null when no config found', () => {
    vi.mocked(fs.existsSync).mockReturnValue(false);
    expect(resolveConfigPath()).toBeNull();
  });
});

describe('readConfig', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('reads and validates a config file', () => {
    vi.mocked(fs.existsSync).mockReturnValue(true);
    vi.mocked(fs.readFileSync).mockReturnValue(VALID_CONFIG);
    const config = readConfig('/fake/mcp-config.json');
    expect(config.services['test-service'].keywords).toEqual(['test']);
  });

  it('throws on invalid JSON', () => {
    vi.mocked(fs.existsSync).mockReturnValue(true);
    vi.mocked(fs.readFileSync).mockReturnValue('not json');
    expect(() => readConfig('/fake/mcp-config.json')).toThrow();
  });

  it('throws on schema validation failure', () => {
    vi.mocked(fs.existsSync).mockReturnValue(true);
    vi.mocked(fs.readFileSync).mockReturnValue(JSON.stringify({ version: '1.0', services: { bad: { keywords: [] } } }));
    expect(() => readConfig('/fake/mcp-config.json')).toThrow();
  });
});
