import type { Command } from 'commander';
import { readConfigOrExit } from '../../core/config/reader.js';
import { writeConfig, removeService } from '../../core/config/writer.js';

export function registerRemoveServiceCommand(program: Command): void {
  program
    .command('remove-service')
    .description('Remove a service from config')
    .option('--name <name>', 'Service name')
    .action(async (options) => {
      if (!options.name) {
        console.error('Required: --name');
        process.exit(1);
      }

      const { config, configPath } = readConfigOrExit(program.opts().config);
      const updated = removeService(config, options.name);
      writeConfig(configPath, updated);
      console.log(`Removed service '${options.name}'.`);
    });
}
