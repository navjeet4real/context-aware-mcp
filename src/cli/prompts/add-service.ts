import * as p from '@clack/prompts';

export interface AddServicePromptResult {
  name: string;
  keywords: string[];
  idPrefixes: string[];
  swaggerPath?: string;
  type: 'rest' | 'kafka';
  localOnly: boolean;
}

export async function addServicePrompt(prefill: Partial<AddServicePromptResult> = {}): Promise<AddServicePromptResult> {
  p.intro('Add a new service');

  const name = prefill.name ?? await p.text({ message: 'Service name:', placeholder: 'os-payment', validate: (v) => (v ?? '').length === 0 ? 'Required' : undefined });
  if (p.isCancel(name)) { p.cancel('Cancelled.'); process.exit(0); }

  const type = prefill.type ?? await p.select({ message: 'Service type:', options: [{ value: 'rest', label: 'REST API' }, { value: 'kafka', label: 'Kafka' }] });
  if (p.isCancel(type)) { p.cancel('Cancelled.'); process.exit(0); }

  const keywordsRaw = prefill.keywords?.join(',') ?? await p.text({ message: 'Keywords (comma-separated):', placeholder: 'payment,refund,payout' });
  if (p.isCancel(keywordsRaw)) { p.cancel('Cancelled.'); process.exit(0); }

  const prefixesRaw = prefill.idPrefixes?.join(',') ?? await p.text({ message: 'ID prefixes (comma-separated, optional):', placeholder: 'pay_', defaultValue: '' });
  if (p.isCancel(prefixesRaw)) { p.cancel('Cancelled.'); process.exit(0); }

  const localOnly = prefill.localOnly ?? (await p.confirm({ message: 'Local only?', initialValue: false }) as boolean);
  if (p.isCancel(localOnly)) { p.cancel('Cancelled.'); process.exit(0); }

  p.outro(`Service '${name}' configured.`);

  const keywords = typeof keywordsRaw === 'string' ? keywordsRaw.split(',').map(k => k.trim()).filter(Boolean) : keywordsRaw;
  const idPrefixes = typeof prefixesRaw === 'string' ? prefixesRaw.split(',').map(k => k.trim()).filter(Boolean) : prefixesRaw;

  return { name: name as string, keywords, idPrefixes, type: type as 'rest' | 'kafka', localOnly: localOnly as boolean };
}
