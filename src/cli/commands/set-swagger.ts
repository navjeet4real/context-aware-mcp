import type { Command } from 'commander';
import { readConfigOrExit } from '../../core/config/reader.js';
import { writeConfig, setSwaggerPath } from '../../core/config/writer.js';

export function registerSetSwaggerCommand(program: Command): void {
  program
    .command('set-swagger')
    .description('Set swagger path for a service')
    .option('--service <service>', 'Service name')
    .option('--path <path>', 'Swagger path')
    .action(async (options) => {
      if (!options.service || !options.path) {
        console.error('Required: --service and --path');
        process.exit(1);
      }

      const { config, configPath } = readConfigOrExit(program.opts().config);
      const updated = setSwaggerPath(config, options.service, options.path);
      writeConfig(configPath, updated);
      console.log(`Set swagger path for '${options.service}' to '${options.path}'.`);
    });
}
