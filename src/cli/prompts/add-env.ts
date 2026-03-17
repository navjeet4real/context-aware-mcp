import * as p from '@clack/prompts';
import type { McpConfig } from '../../core/config/types.js';

export interface AddEnvPromptResult {
  service: string;
  env: string;
  url: string;
}

export async function addEnvPrompt(config: McpConfig, prefill: Partial<AddEnvPromptResult> = {}): Promise<AddEnvPromptResult> {
  p.intro('Add an environment');

  const serviceNames = Object.keys(config.services);
  if (serviceNames.length === 0) {
    p.cancel('No services configured. Run add-service first.');
    process.exit(1);
  }

  const service = prefill.service ?? await p.select({
    message: 'Which service?',
    options: serviceNames.map(s => ({ value: s, label: s })),
  });
  if (p.isCancel(service)) { p.cancel('Cancelled.'); process.exit(0); }

  const env = prefill.env ?? await p.text({ message: 'Environment name:', placeholder: 'qa', validate: (v) => (v ?? '').length === 0 ? 'Required' : undefined });
  if (p.isCancel(env)) { p.cancel('Cancelled.'); process.exit(0); }

  const url = prefill.url ?? await p.text({ message: 'URL:', placeholder: 'https://qa-service.example.com', validate: (v) => { try { new URL(v ?? ''); return undefined; } catch { return 'Must be a valid URL'; } } });
  if (p.isCancel(url)) { p.cancel('Cancelled.'); process.exit(0); }

  p.outro(`Environment '${env}' added to '${service}'.`);

  return { service: service as string, env: env as string, url: url as string };
}
