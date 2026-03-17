import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const CLI_PATH = path.resolve('dist/cli/index.js');

describe('add-service command', () => {
  const testDir = '/tmp/context-aware-mcp-test-svc';

  beforeEach(() => {
    fs.mkdirSync(testDir, { recursive: true });
    fs.writeFileSync(`${testDir}/mcp-config.json`, JSON.stringify({
      version: '1.0', defaults: { environment: 'qa', swaggerPath: '/api/docs-json' }, services: {}, environmentKeywords: {},
    }));
  });

  afterEach(() => { fs.rmSync(testDir, { recursive: true, force: true }); });

  it('adds a service via flags', () => {
    execSync(`node "${CLI_PATH}" add-service --name os-pay --keywords "payment,refund" --config ${testDir}/mcp-config.json`, { cwd: testDir });
    const config = JSON.parse(fs.readFileSync(`${testDir}/mcp-config.json`, 'utf-8'));
    expect(config.services['os-pay']).toBeDefined();
    expect(config.services['os-pay'].keywords).toEqual(['payment', 'refund']);
  });
});
