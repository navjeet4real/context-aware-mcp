import type { Command } from 'commander';
import { readConfigOrExit } from '../../core/config/reader.js';

export function registerListCommand(program: Command): void {
  program
    .command('list')
    .description('List configured services')
    .option('--json', 'Output as JSON')
    .action(async (options) => {
      const { config } = readConfigOrExit(program.opts().config);

      if (options.json) {
        console.log(JSON.stringify(config.services, null, 2));
        return;
      }

      const services = Object.entries(config.services);
      if (services.length === 0) {
        console.log('No services configured. Run \'add-service\' to add one.');
        return;
      }

      console.log(`\nServices (${services.length}):\n`);
      for (const [name, svc] of services) {
        const envs = Object.keys(svc.environments).join(', ') || 'none';
        const type = svc.type === 'kafka' ? ' [kafka]' : '';
        const local = svc.localOnly ? ' (local-only)' : '';
        console.log(`  ${name}${type}${local}`);
        console.log(`    Keywords: ${svc.keywords.join(', ')}`);
        console.log(`    Environments: ${envs}`);
        if (svc.idPrefixes.length > 0) {
          console.log(`    ID Prefixes: ${svc.idPrefixes.join(', ')}`);
        }
        console.log();
      }
    });
}
