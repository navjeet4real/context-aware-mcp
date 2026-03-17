import type { Command } from 'commander';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { readConfigOrExit } from '../../core/config/reader.js';

export function registerInstallCommand(program: Command): void {
  program
    .command('install')
    .description('Generate MCP config for Claude Code or VS Code')
    .option('--scope <scope>', 'project or user', 'project')
    .option('--target <target>', 'claude, vscode, or all', 'claude')
    .action(async (options) => {
      const { config } = readConfigOrExit(program.opts().config);

      const mcpEntry = {
        command: 'node',
        args: [path.join(process.cwd(), 'dist', 'server', 'index.js')],
        env: {
          MCP_CONFIG_PATH: path.join(process.cwd(), 'mcp-config.json'),
          DEFAULT_MERCHANT_ID: '${DEFAULT_MERCHANT_ID}',
          ...(config.kafka ? {
            MCP_KAFKA_USERNAME: '${MCP_KAFKA_USERNAME}',
            MCP_KAFKA_PASSWORD: '${MCP_KAFKA_PASSWORD}',
          } : {}),
        },
      };

      const targets = options.target === 'all' ? ['claude', 'vscode'] : [options.target];

      for (const target of targets) {
        if (target === 'claude') {
          const filePath = options.scope === 'user'
            ? path.join(os.homedir(), '.claude.json')
            : path.join(process.cwd(), '.mcp.json');
          writeMcpJson(filePath, mcpEntry);
        } else if (target === 'vscode') {
          const dir = path.join(process.cwd(), '.vscode');
          fs.mkdirSync(dir, { recursive: true });
          writeMcpJson(path.join(dir, 'mcp.json'), mcpEntry);
        }
      }
    });
}

function writeMcpJson(filePath: string, entry: object): void {
  let existing: Record<string, unknown> = {};
  if (fs.existsSync(filePath)) {
    try { existing = JSON.parse(fs.readFileSync(filePath, 'utf-8')); } catch { /* start fresh */ }
  }
  const mcpServers = (existing.mcpServers as Record<string, unknown>) || {};
  mcpServers['context-aware-mcp'] = entry;
  existing.mcpServers = mcpServers;
  fs.writeFileSync(filePath, JSON.stringify(existing, null, 2) + '\n', 'utf-8');
  console.log(`Written: ${filePath}`);
}
