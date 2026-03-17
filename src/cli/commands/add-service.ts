import type { Command } from 'commander';
import { readConfigOrExit } from '../../core/config/reader.js';
import { writeConfig, addService } from '../../core/config/writer.js';

export function registerAddServiceCommand(program: Command): void {
  program
    .command('add-service')
    .description('Add a new service to config')
    .option('--name <name>', 'Service name')
    .option('--keywords <keywords>', 'Comma-separated keywords')
    .option('--id-prefixes <prefixes>', 'Comma-separated ID prefixes')
    .option('--type <type>', 'Service type (rest|kafka)', 'rest')
    .option('--local-only', 'Mark as local-only', false)
    .action(async (options) => {
      if (!options.name || !options.keywords) {
        console.error('Required: --name and --keywords');
        process.exit(1);
      }

      const { config, configPath } = readConfigOrExit(program.opts().config);

      const keywords = options.keywords.split(',').map((k: string) => k.trim()).filter(Boolean);
      const idPrefixes = options.idPrefixes ? options.idPrefixes.split(',').map((k: string) => k.trim()).filter(Boolean) : [];

      const updated = addService(config, options.name, {
        keywords,
        idPrefixes,
        type: options.type as 'rest' | 'kafka',
        localOnly: options.localOnly,
        environments: {},
      });

      writeConfig(configPath, updated);
      console.log(`Added service '${options.name}'.`);
    });
}
