import { expect, it } from 'vitest';

import { logEnv } from '../src/diagnostics.js';

it('logs Knapsack Pro environment variables in order and omits tokens', () => {
  const messages: string[] = [];

  logEnv(
    { warn: (message) => messages.push(message) },
    {
      KNAPSACK_PRO_Z: '',
      KNAPSACK_PRO_TEST_SUITE_TOKEN: 'secret',
      OTHER_ENV_VAR: 'ignored',
      KNAPSACK_PRO_A: 'first',
    },
  );

  expect(messages).toEqual([
    'KNAPSACK_PRO_*',
    '==============',
    'KNAPSACK_PRO_A=first',
    'KNAPSACK_PRO_Z=',
  ]);
});
