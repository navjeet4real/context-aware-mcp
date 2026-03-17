import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { ConfigSchema } from './schema.js';
import type { McpConfig } from './types.js';

export function resolveConfigPath(configFlag?: string): string | null {
  // 1. Explicit flag
  if (configFlag) {
    return fs.existsSync(configFlag) ? configFlag : null;
  }

  // 2. MCP_CONFIG_PATH env var
  const envPath = process.env.MCP_CONFIG_PATH;
  if (envPath && fs.existsSync(envPath)) {
    return envPath;
  }

  // 3. CWD
  const cwdPath = path.join(process.cwd(), 'mcp-config.json');
  if (fs.existsSync(cwdPath)) {
    return cwdPath;
  }

  // 4. Global fallback
  const globalPath = path.join(os.homedir(), '.config', 'context-aware-mcp', 'mcp-config.json');
  if (fs.existsSync(globalPath)) {
    return globalPath;
  }

  return null;
}

export function readConfig(configPath: string): McpConfig {
  const raw = fs.readFileSync(configPath, 'utf-8');
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`Invalid JSON in config file: ${configPath}`);
  }
  return ConfigSchema.parse(parsed);
}

export function readConfigOrExit(configFlag?: string): { config: McpConfig; configPath: string } {
  const configPath = resolveConfigPath(configFlag);
  if (!configPath) {
    console.error('No mcp-config.json found. Run \'npx context-aware-mcp init\' to create one.');
    process.exit(1);
  }
  const config = readConfig(configPath);
  return { config, configPath };
}
