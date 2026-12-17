import type { KnapsackProLogger } from '@knapsack-pro/core';
import { relative } from 'path';
import { parseArgs } from 'node:util';
import type { EventData } from 'node:test';

export function parseArgv(args: string[], logger: KnapsackProLogger) {
  const options = {
    'experimental-test-isolation': { type: 'string' },
    'experimental-test-coverage': { type: 'boolean' },
    'test-concurrency': { type: 'string' },
    'test-coverage-branches': { type: 'string' },
    'test-coverage-exclude': { type: 'string', multiple: true },
    'test-coverage-functions': { type: 'string' },
    'test-coverage-include': { type: 'string', multiple: true },
    'test-coverage-include-all': { type: 'boolean' },
    'test-coverage-lines': { type: 'string' },
    'test-forbid-only': { type: 'boolean' },
    'test-force-exit': { type: 'boolean' },
    'test-global-setup': { type: 'string' },
    'test-isolation': { type: 'string' },
    'test-random-seed': { type: 'string' },
    'test-randomize': { type: 'boolean' },
    'test-reporter': { type: 'string', multiple: true },
    'test-reporter-destination': { type: 'string', multiple: true },
    'test-timeout': { type: 'string' },
    'test-update-snapshots': { type: 'boolean' },
  } as const;

  const { values: parsedValues, tokens } = parseArgs({
    args,
    strict: false,
    options,
    tokens: true,
  });

  for (const token of tokens) {
    if (token.kind === 'option' && !Object.hasOwn(options, token.name)) {
      logger.warn(
        `[@knapsack-pro/node] Ignoring unsupported option ${token.rawName}`,
      );
    } else if (token.kind === 'positional') {
      logger.warn(
        `[@knapsack-pro/node] Ignoring unsupported positional argument ${JSON.stringify(token.value)}`,
      );
    }
  }

  const values = parsedValues as {
    [Flag in keyof typeof options]?: (typeof options)[Flag] extends {
      multiple: true;
    }
      ? string[]
      : (typeof options)[Flag]['type'] extends 'boolean'
        ? boolean
        : string;
  };

  const toNumber = (value: string | undefined) =>
    value === undefined ? undefined : Number(value);

  return {
    concurrency: toNumber(values['test-concurrency']),
    coverage: values['experimental-test-coverage'],
    branchCoverage: toNumber(values['test-coverage-branches']),
    coverageExcludeGlobs: values['test-coverage-exclude'],
    functionCoverage: toNumber(values['test-coverage-functions']),
    coverageIncludeGlobs: values['test-coverage-include'],
    coverageIncludeAll: values['test-coverage-include-all'],
    lineCoverage: toNumber(values['test-coverage-lines']),
    forbidOnly: values['test-forbid-only'],
    forceExit: values['test-force-exit'],
    globalSetupPath: values['test-global-setup'],
    isolation: (values['test-isolation'] ??
      values['experimental-test-isolation']) as 'process' | 'none' | undefined,
    randomSeed: toNumber(values['test-random-seed']),
    randomize: values['test-randomize'],
    reporters: values['test-reporter'],
    destinations: values['test-reporter-destination'],
    timeout: toNumber(values['test-timeout']),
    updateSnapshots: values['test-update-snapshots'],
  };
}

export const extractState = (
  scheduledPaths: string[],
  reportedTests: EventData.TestComplete[],
  reportedFailedTests: Set<string>,
  projectPath: string,
) => {
  const scheduledPathsSet = new Set(scheduledPaths);
  const reportedPaths: Record<string, number> = {};
  const failedPaths: Set<string> = new Set();
  const unexpectedPaths: Set<string> = new Set();

  for (const test of reportedTests) {
    // Given:
    //
    //   const { describe, it } = require('node:test');
    //
    //   describe('math', () => {
    //     it('adds', () => {});
    //   });
    //
    // EventData.TestComplete[] would be:
    //
    //   { nesting: 1, name: 'adds', file: '/tmp/math.test.js' }
    //   { nesting: 0, name: 'math', file: '/tmp/math.test.js' }
    //   { nesting: 0, name: '/tmp/math.test.js', file: '/tmp/math.test.js' }
    if (test.nesting !== 0 || test.name !== test.file) continue;

    const path = relative(projectPath, test.file);
    if (!scheduledPathsSet.has(path)) {
      unexpectedPaths.add(path);
      continue;
    }

    reportedPaths[path] = test.details.duration_ms / 1000;

    if (!test.details.passed) {
      failedPaths.add(path);
    }

    // Needed to detect a failure in an `after` hook
    if (reportedFailedTests.has(path)) failedPaths.add(path);
  }

  const unreportedPaths = new Set(
    scheduledPaths.filter((path) => !(path in reportedPaths)),
  );
  unreportedPaths.forEach((path) => failedPaths.add(path));

  return { reportedPaths, failedPaths, unreportedPaths, unexpectedPaths };
};

export const normalizePaths = (
  scheduledPaths: string[],
  reportedPaths: Record<string, number>,
) => {
  return Object.entries(reportedPaths).reduce<Record<string, number>>(
    (acc, [path, time]) => {
      return { ...acc, [path]: (acc[path] ?? 0) + time };
    },
    scheduledPaths.reduce((acc, path) => ({ ...acc, [path]: 0 }), {}),
  );
};
