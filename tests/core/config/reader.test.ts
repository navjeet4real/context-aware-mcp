import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readConfig, resolveConfigPath, readConfigOrExit } from '../../../src/core/config/reader.js';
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

  it('uses explicit configFlag when file exists', () => {
    vi.mocked(fs.existsSync).mockReturnValue(true);
    expect(resolveConfigPath('/explicit/mcp-config.json')).toBe('/explicit/mcp-config.json');
  });

  it('returns null when configFlag file does not exist', () => {
    vi.mocked(fs.existsSync).mockReturnValue(false);
    expect(resolveConfigPath('/missing/mcp-config.json')).toBeNull();
  });

  it('falls back to global config path', () => {
    const globalPath = path.join(os.homedir(), '.config', 'context-aware-mcp', 'mcp-config.json');
    vi.mocked(fs.existsSync).mockImplementation((p) => String(p) === globalPath);
    expect(resolveConfigPath()).toBe(globalPath);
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

describe('readConfigOrExit', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    delete process.env.MCP_CONFIG_PATH;
  });

  it('returns config and path when config exists', () => {
    vi.mocked(fs.existsSync).mockReturnValue(true);
    vi.mocked(fs.readFileSync).mockReturnValue(VALID_CONFIG);
    const result = readConfigOrExit('/fake/mcp-config.json');
    expect(result.configPath).toBe('/fake/mcp-config.json');
    expect(result.config.services['test-service']).toBeDefined();
  });

  it('calls process.exit(1) when no config found', () => {
    vi.mocked(fs.existsSync).mockReturnValue(false);
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => undefined as never);
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    readConfigOrExit();
    expect(exitSpy).toHaveBeenCalledWith(1);
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('No mcp-config.json found'));
    exitSpy.mockRestore();
    errorSpy.mockRestore();
  });
});
