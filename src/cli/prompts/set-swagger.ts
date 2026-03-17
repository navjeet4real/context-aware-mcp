import * as p from '@clack/prompts';
import type { McpConfig } from '../../core/config/types.js';

export interface SetSwaggerPromptResult {
  service: string;
  path: string;
}

export async function setSwaggerPrompt(config: McpConfig, prefill: Partial<SetSwaggerPromptResult> = {}): Promise<SetSwaggerPromptResult> {
  p.intro('Set swagger path');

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

  const swaggerPath = prefill.path ?? await p.text({ message: 'Swagger path:', placeholder: '/api/docs-json', validate: (v) => (v ?? '').length === 0 ? 'Required' : undefined });
  if (p.isCancel(swaggerPath)) { p.cancel('Cancelled.'); process.exit(0); }

  p.outro(`Swagger path set for '${service}'.`);

  return { service: service as string, path: swaggerPath as string };
}
