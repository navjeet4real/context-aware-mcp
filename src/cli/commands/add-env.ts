import type { Command } from 'commander';
import { readConfigOrExit } from '../../core/config/reader.js';
import { writeConfig, addEnvironment } from '../../core/config/writer.js';
import { addEnvPrompt } from '../prompts/add-env.js';

export function registerAddEnvCommand(program: Command): void {
  program
    .command('add-env')
    .description('Add an environment to a service')
    .option('--service <service>', 'Service name')
    .option('--env <env>', 'Environment name')
    .option('--url <url>', 'Environment URL')
    .action(async (options) => {
      const { config, configPath } = readConfigOrExit(program.opts().config);

      let service: string;
      let env: string;
      let url: string;

      if (options.service && options.env && options.url) {
        service = options.service;
        env = options.env;
        url = options.url;
      } else {
        const result = await addEnvPrompt(config, {
          service: options.service,
          env: options.env,
          url: options.url,
        });
        service = result.service;
        env = result.env;
        url = result.url;
      }

      const updated = addEnvironment(config, service, env, url);
      writeConfig(configPath, updated);
      console.log(`Added environment '${env}' to service '${service}'.`);
    });
}
