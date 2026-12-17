import { ExecSyncOptions, spawnSync } from 'child_process';

import type { KnapsackProLogger } from './knapsack-pro-logger.js';

type Command = {
  label: string;
  command: string;
  args: string[];
  options?: ExecSyncOptions;
};

export const logDiagnostics = (
  logger: KnapsackProLogger,
  endpoint: string,
): void => {
  commands(endpoint).forEach((command) => logCommand(logger, command));
  logEnv(logger, process.env);
};

const commands = (endpoint: string): Command[] => {
  const url = new URL(endpoint);
  const port = url.port || (url.protocol === 'https:' ? '443' : '80');

  return [
    {
      label: `curl ${url.protocol}//${url.hostname}:${port}`,
      command: 'curl',
      args: [`${url.protocol}//${url.hostname}:${port}`],
    },
  ];
};

const logCommand = (logger: KnapsackProLogger, diagnostic: Command): void => {
  logger.warn(diagnostic.label);
  logger.warn('='.repeat(diagnostic.label.length));

  const result = spawnSync(
    diagnostic.command,
    diagnostic.args,
    diagnostic.options,
  );

  logger.warn(`Exit status: ${result.status}`);
  ((result.stderr ?? '').toString() + (result.stdout ?? '').toString())
    .split('\n')
    .forEach((line) => logger.warn(line));
};

export const logEnv = (
  logger: Pick<KnapsackProLogger, 'warn'>,
  env: NodeJS.ProcessEnv,
): void => {
  logger.warn('KNAPSACK_PRO_*');
  logger.warn('==============');

  Object.entries(env)
    .filter(([key]) => key.startsWith('KNAPSACK_PRO') && !key.includes('TOKEN'))
    .sort(([leftKey], [rightKey]) => leftKey.localeCompare(rightKey))
    .forEach(([key, value]) => logger.warn(`${key}=${value ?? ''}`));
};
