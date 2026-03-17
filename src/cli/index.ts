#!/usr/bin/env node

import { Command } from 'commander';
import { registerInitCommand } from './commands/init.js';
import { registerAddServiceCommand } from './commands/add-service.js';
import { registerAddEnvCommand } from './commands/add-env.js';
import { registerSetSwaggerCommand } from './commands/set-swagger.js';
import { registerRemoveServiceCommand } from './commands/remove-service.js';
import { registerRemoveEnvCommand } from './commands/remove-env.js';
import { registerListCommand } from './commands/list.js';
import { registerBuildCommand } from './commands/build.js';
import { registerInstallCommand } from './commands/install.js';
import { registerValidateCommand } from './commands/validate.js';

const program = new Command();

program
  .name('context-aware-mcp')
  .description('CLI for managing context-aware MCP server configuration')
  .version('1.0.0')
  .option('--config <path>', 'Path to mcp-config.json');

registerInitCommand(program);
registerAddServiceCommand(program);
registerAddEnvCommand(program);
registerSetSwaggerCommand(program);
registerRemoveServiceCommand(program);
registerRemoveEnvCommand(program);
registerListCommand(program);
registerBuildCommand(program);
registerInstallCommand(program);
registerValidateCommand(program);

program.parse();
