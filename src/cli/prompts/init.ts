import * as p from '@clack/prompts';

export async function initPrompt(): Promise<{ template: string }> {
  p.intro('context-aware-mcp init');

  const template = await p.select({
    message: 'Which template?',
    options: [
      { value: 'blank', label: 'Blank', hint: 'Empty config — add services manually' },
      { value: 'openstore', label: 'OpenStore', hint: 'Pre-filled with OpenStore services' },
    ],
  });

  if (p.isCancel(template)) { p.cancel('Init cancelled.'); process.exit(0); }

  return { template: template as string };
}
