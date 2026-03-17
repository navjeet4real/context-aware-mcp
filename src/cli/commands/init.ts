import type { Command } from 'commander';
import fs from 'node:fs';
import path from 'node:path';
import { getOpenstoreTemplate } from '../templates/openstore.js';
import { initPrompt } from '../prompts/init.js';
import type { McpConfig } from '../../core/config/types.js';

const BLANK_CONFIG: McpConfig = {
  version: '1.0',
  defaults: { environment: 'qa', swaggerPath: '/api/docs-json' },
  services: {},
  environmentKeywords: {
    qa: ['from qa', 'in qa', 'qa environment'],
    dev: ['from dev', 'in dev', 'development'],
    local: ['locally', 'from local', 'localhost'],
  },
};

export function registerInitCommand(program: Command): void {
  program
    .command('init')
    .description('Initialize a new mcp-config.json')
    .option('--template <template>', 'Template to use (blank|openstore)')
    .action(async (options) => {
      const configPath = program.opts().config
        ? path.resolve(program.opts().config)
        : path.join(process.cwd(), 'mcp-config.json');

      if (fs.existsSync(configPath)) {
        console.error('mcp-config.json already exists. Delete it first or use add-service to modify.');
        process.exit(1);
      }

      const templateName = options.template ?? (process.stdin.isTTY ? (await initPrompt()).template : 'blank');
      const template = templateName === 'openstore' ? getOpenstoreTemplate() : BLANK_CONFIG;
      fs.writeFileSync(configPath, JSON.stringify(template, null, 2) + '\n', 'utf-8');
      console.log(`Created mcp-config.json (${templateName} template)`);
    });
}
