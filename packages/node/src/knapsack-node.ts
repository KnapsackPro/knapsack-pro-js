#!/usr/bin/env node

import pkg from '@knapsack-pro/node/package.json' with { type: 'json' };
import {
  KnapsackProCore,
  KnapsackProLogger,
  onQueueFailureType,
  onQueueSuccessType,
} from '@knapsack-pro/core';
import { run, type EventData } from 'node:test';
import { spec } from 'node:test/reporters';
import { finished } from 'node:stream/promises';
import { glob } from 'glob';
import { minimatch } from 'minimatch';
import { dirname, resolve, relative, sep } from 'path';

import * as Urls from './urls.js';
import { extractState, normalizePaths, parseArgv } from './utils.js';

if (process.env.KNAPSACK_PRO_TEST_SUITE_TOKEN_NODE) {
  process.env.KNAPSACK_PRO_TEST_SUITE_TOKEN =
    process.env.KNAPSACK_PRO_TEST_SUITE_TOKEN_NODE;
}

const knapsackProLogger = new KnapsackProLogger();

async function main() {
  knapsackProLogger.debug(
    `[@knapsack-pro/node] Running ${pkg.name}@${pkg.version}`,
  );

  const args = process.argv.slice(2);
  const options = parseArgv(args, knapsackProLogger);
  knapsackProLogger.debug(`options: ${JSON.stringify(options)}`);

  if (options.coverage) {
    knapsackProLogger.info(
      `[@knapsack-pro/node] Detected --experimental-test-coverage. Setting KNAPSACK_PRO_SINGLE_BATCH=true. See ${Urls.KNAPSACK_PRO_SINGLE_BATCH}`,
    );
    process.env.KNAPSACK_PRO_SINGLE_BATCH = 'true';
  }

  const projectPath = process.cwd();
  const knapsackPro = new KnapsackProCore(
    pkg.name,
    pkg.version,
    allPaths(projectPath),
  );

  const onSuccess: onQueueSuccessType = async (scheduledPaths: string[]) => {
    const stream = run({
      ...options,
      files: scheduledPaths.map((path) => resolve(projectPath, path)),
    });

    const testsCompleted: EventData.TestComplete[] = [];
    const testsFailed = new Set<string>();
    let runSucceeded = false;

    stream.on('test:complete', (data) => testsCompleted.push(data));
    stream.on('test:fail', ({ file, todo }) => {
      if (file && !todo) testsFailed.add(relative(projectPath, file));
    });
    stream.on('test:summary', (summary) => {
      if (summary.file === undefined) {
        runSucceeded = summary.success;
      }
    });

    // Print the output like `node --test` does
    const reporter = stream.compose(spec);
    reporter.pipe(process.stdout);
    await finished(reporter);

    const { reportedPaths, failedPaths, unreportedPaths, unexpectedPaths } =
      extractState(scheduledPaths, testsCompleted, testsFailed, projectPath);

    if (unreportedPaths.size > 0) {
      knapsackProLogger.warn(
        `[@knapsack-pro/node] Node did not report the duration of the following paths: ${Array.from(unreportedPaths).join(', ')}`,
      );
    }

    if (unexpectedPaths.size > 0) {
      knapsackProLogger.error(
        `[@knapsack-pro/node] Node run the following paths even if they were not scheduled: ${Array.from(unexpectedPaths).join(', ')}`,
      );
    }

    return {
      recordedPaths: normalizePaths(scheduledPaths, reportedPaths),
      isTestSuiteGreen: runSucceeded && failedPaths.size === 0,
      failedPaths,
    };
  };

  const onError: onQueueFailureType = () => {};

  knapsackPro.runQueueMode(onSuccess, onError);
}

// https://nodejs.org/api/test.html#running-tests-from-the-command-line
const EXTENSIONS = process.features.typescript
  ? '{cjs,mjs,js,cts,mts,ts}'
  : '{cjs,mjs,js}';
const DEFAULT_TEST_FILE_PATTERN =
  '{' +
  ['*.test', '*-test', '*_test', 'test-*', 'test', 'test/**/*']
    .map((pattern) => `**/${pattern}.${EXTENSIONS}`)
    .join(',') +
  '}';

const allPaths = (projectPath: string) => {
  return () => {
    const testFilePattern =
      process.env.KNAPSACK_PRO_TEST_FILE_PATTERN || DEFAULT_TEST_FILE_PATTERN;
    const testFileExcludePattern =
      process.env.KNAPSACK_PRO_TEST_FILE_EXCLUDE_PATTERN;

    const paths = glob
      .sync(testFilePattern, { cwd: projectPath, absolute: true })
      .map((path) => relative(projectPath, path))
      .filter(
        (path) =>
          !testFileExcludePattern ||
          !minimatch(path, testFileExcludePattern, { matchBase: true }),
      )
      .filter((path) => !dirname(path).split(sep).includes('node_modules'));

    if (paths.length === 0) {
      const errorMessage = `[@knapsack-pro/node] Test files cannot be found.\nPlease set KNAPSACK_PRO_TEST_FILE_PATTERN matching your test directory structure.\nLearn more: ${Urls.NO_TESTS_FOUND}`;

      knapsackProLogger.error(errorMessage);
      throw new Error(errorMessage);
    }

    return paths;
  };
};

main();
