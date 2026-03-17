import type { Command } from 'commander';
import fs from 'node:fs';
import path from 'node:path';
import { getOpenstoreTemplate } from '../templates/openstore.js';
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
    .option('--template <template>', 'Template to use (blank|openstore)', 'blank')
    .action(async (options) => {
      const configPath = path.join(process.cwd(), 'mcp-config.json');

      if (fs.existsSync(configPath)) {
        console.error('mcp-config.json already exists. Delete it first or use add-service to modify.');
        process.exit(1);
      }

      const template = options.template === 'openstore' ? getOpenstoreTemplate() : BLANK_CONFIG;
      fs.writeFileSync(configPath, JSON.stringify(template, null, 2) + '\n', 'utf-8');
      console.log(`Created mcp-config.json (${options.template} template)`);
    });
}
