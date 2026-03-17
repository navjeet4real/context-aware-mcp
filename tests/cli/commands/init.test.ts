import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const CLI_PATH = path.resolve('dist/cli/index.js');

describe('init command', () => {
  const testDir = '/tmp/context-aware-mcp-test-init';

  beforeEach(() => {
    fs.mkdirSync(testDir, { recursive: true });
  });

  afterEach(() => {
    fs.rmSync(testDir, { recursive: true, force: true });
  });

  it('creates blank config', () => {
    execSync(`node "${CLI_PATH}" init`, { cwd: testDir });
    const config = JSON.parse(fs.readFileSync(`${testDir}/mcp-config.json`, 'utf-8'));
    expect(config.version).toBe('1.0');
    expect(Object.keys(config.services)).toHaveLength(0);
  });

  it('creates openstore config', () => {
    execSync(`node "${CLI_PATH}" init --template openstore`, { cwd: testDir });
    const config = JSON.parse(fs.readFileSync(`${testDir}/mcp-config.json`, 'utf-8'));
    expect(config.services['os-order']).toBeDefined();
  });

  it('refuses to overwrite existing config', () => {
    fs.writeFileSync(`${testDir}/mcp-config.json`, '{}');
    expect(() => execSync(`node "${CLI_PATH}" init`, { cwd: testDir })).toThrow();
  });
});
