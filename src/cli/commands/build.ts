import type { Command } from 'commander';
import { execSync } from 'node:child_process';

export function registerBuildCommand(program: Command): void {
  program
    .command('build')
    .description('Compile TypeScript')
    .option('--watch', 'Watch mode')
    .action(async (options) => {
      const cmd = options.watch ? 'npx tsc --watch' : 'npx tsc';
      try {
        execSync(cmd, { stdio: 'inherit', cwd: process.cwd() });
        if (!options.watch) console.log('Build successful.');
      } catch {
        console.error('Build failed.');
        process.exit(1);
      }
    });
}
