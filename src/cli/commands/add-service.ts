import type { Command } from 'commander';
import { readConfigOrExit } from '../../core/config/reader.js';
import { writeConfig, addService } from '../../core/config/writer.js';
import { addServicePrompt } from '../prompts/add-service.js';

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
      const { config, configPath } = readConfigOrExit(program.opts().config);

      let name: string;
      let keywords: string[];
      let idPrefixes: string[];
      let type: 'rest' | 'kafka';
      let localOnly: boolean;

      if (options.name && options.keywords) {
        name = options.name;
        keywords = options.keywords.split(',').map((k: string) => k.trim()).filter(Boolean);
        idPrefixes = options.idPrefixes ? options.idPrefixes.split(',').map((k: string) => k.trim()).filter(Boolean) : [];
        type = options.type as 'rest' | 'kafka';
        localOnly = options.localOnly;
      } else {
        const result = await addServicePrompt({
          name: options.name,
          keywords: options.keywords ? options.keywords.split(',').map((k: string) => k.trim()) : undefined,
          type: options.type !== 'rest' ? options.type : undefined,
          localOnly: options.localOnly || undefined,
        });
        name = result.name;
        keywords = result.keywords;
        idPrefixes = result.idPrefixes;
        type = result.type;
        localOnly = result.localOnly;
      }

      const updated = addService(config, name, { keywords, idPrefixes, type, localOnly, environments: {} });
      writeConfig(configPath, updated);
      console.log(`Added service '${name}'.`);
    });
}
