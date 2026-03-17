import type { Command } from 'commander';
import fs from 'node:fs';
import { ConfigSchema } from '../../core/config/schema.js';
import { resolveConfigPath } from '../../core/config/reader.js';

export function registerValidateCommand(program: Command): void {
  program
    .command('validate')
    .description('Validate mcp-config.json')
    .action(async () => {
      const configPath = resolveConfigPath(program.opts().config);
      if (!configPath) {
        console.error('No mcp-config.json found.');
        process.exit(1);
      }

      const raw = fs.readFileSync(configPath, 'utf-8');
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        console.error(`Invalid JSON: ${configPath}`);
        process.exit(1);
      }

      const result = ConfigSchema.safeParse(parsed);
      if (result.success) {
        const serviceCount = Object.keys(result.data.services).length;
        console.log(`Valid! ${serviceCount} service(s) configured.`);
      } else {
        console.error('Validation errors:');
        for (const issue of result.error.issues) {
          console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
        }
        process.exit(1);
      }
    });
}
