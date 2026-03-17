import type { Command } from 'commander';
import { readConfigOrExit } from '../../core/config/reader.js';
import { writeConfig, removeEnvironment } from '../../core/config/writer.js';

export function registerRemoveEnvCommand(program: Command): void {
  program
    .command('remove-env')
    .description('Remove an environment from a service')
    .option('--service <service>', 'Service name')
    .option('--env <env>', 'Environment name')
    .action(async (options) => {
      if (!options.service || !options.env) {
        console.error('Required: --service and --env');
        process.exit(1);
      }

      const { config, configPath } = readConfigOrExit(program.opts().config);
      const updated = removeEnvironment(config, options.service, options.env);
      writeConfig(configPath, updated);
      console.log(`Removed environment '${options.env}' from service '${options.service}'.`);
    });
}
