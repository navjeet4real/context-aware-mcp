import type { Command } from 'commander';
import { readConfigOrExit } from '../../core/config/reader.js';
import { writeConfig, setSwaggerPath } from '../../core/config/writer.js';
import { setSwaggerPrompt } from '../prompts/set-swagger.js';

export function registerSetSwaggerCommand(program: Command): void {
  program
    .command('set-swagger')
    .description('Set swagger path for a service')
    .option('--service <service>', 'Service name')
    .option('--path <path>', 'Swagger path')
    .action(async (options) => {
      const { config, configPath } = readConfigOrExit(program.opts().config);

      let service: string;
      let swaggerPath: string;

      if (options.service && options.path) {
        service = options.service;
        swaggerPath = options.path;
      } else {
        const result = await setSwaggerPrompt(config, {
          service: options.service,
          path: options.path,
        });
        service = result.service;
        swaggerPath = result.path;
      }

      const updated = setSwaggerPath(config, service, swaggerPath);
      writeConfig(configPath, updated);
      console.log(`Set swagger path for '${service}' to '${swaggerPath}'.`);
    });
}
