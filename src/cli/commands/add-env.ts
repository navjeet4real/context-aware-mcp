import type { Command } from 'commander';
import { readConfigOrExit } from '../../core/config/reader.js';
import { writeConfig, addEnvironment } from '../../core/config/writer.js';

export function registerAddEnvCommand(program: Command): void {
  program
    .command('add-env')
    .description('Add an environment to a service')
    .option('--service <service>', 'Service name')
    .option('--env <env>', 'Environment name')
    .option('--url <url>', 'Environment URL')
    .action(async (options) => {
      if (!options.service || !options.env || !options.url) {
        console.error('Required: --service, --env, and --url');
        process.exit(1);
      }

      const { config, configPath } = readConfigOrExit(program.opts().config);
      const updated = addEnvironment(config, options.service, options.env, options.url);
      writeConfig(configPath, updated);
      console.log(`Added environment '${options.env}' to service '${options.service}'.`);
    });
}
