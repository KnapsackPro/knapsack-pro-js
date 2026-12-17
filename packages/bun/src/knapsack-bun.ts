#!/usr/bin/env bun

import pkg from '@knapsack-pro/bun/package.json' with { type: 'json' };
import {
  KnapsackProCore,
  KnapsackProLogger,
  onQueueFailureType,
  onQueueSuccessType,
} from '@knapsack-pro/core';
import { mkdirSync } from 'fs';
import { glob } from 'glob';
import { minimatch } from 'minimatch';
import { dirname, resolve, relative, sep } from 'path';

import * as Urls from './urls.js';
import { extractState, normalizePaths, runBunTest } from './utils.js';

const MINIMUM_BUN_VERSION = '1.4.0';

if (process.env.KNAPSACK_PRO_TEST_SUITE_TOKEN_BUN) {
  process.env.KNAPSACK_PRO_TEST_SUITE_TOKEN =
    process.env.KNAPSACK_PRO_TEST_SUITE_TOKEN_BUN;
}

const knapsackProLogger = new KnapsackProLogger();

async function main() {
  knapsackProLogger.debug(
    `[@knapsack-pro/bun] Running ${pkg.name}@${pkg.version}`,
  );

  const options = process.argv.slice(2);

  if (options.includes('--coverage')) {
    knapsackProLogger.info(
      `[@knapsack-pro/bun] Detected --coverage. Setting KNAPSACK_PRO_SINGLE_BATCH=true. See ${Urls.KNAPSACK_PRO_SINGLE_BATCH}`,
    );
    process.env.KNAPSACK_PRO_SINGLE_BATCH = 'true';
  }

  const version = Bun.version;
  if (!Bun.semver.satisfies(version, `>=${MINIMUM_BUN_VERSION}`)) {
    throw new Error(
      `[@knapsack-pro/bun] Bun ${version} is not supported. Upgrade to Bun >=${MINIMUM_BUN_VERSION}.`,
    );
  }

  const projectPath = process.cwd();
  const knapsackPro = new KnapsackProCore(
    pkg.name,
    pkg.version,
    allPaths(projectPath),
  );

  mkdirSync('.knapsack-pro', { recursive: true });
  const junitPath = resolve(projectPath, '.knapsack-pro', 'bun-junit.xml');

  const onSuccess: onQueueSuccessType = async (scheduledPaths: string[]) => {
    const { status, reportedTests } = runBunTest({
      paths: scheduledPaths,
      options,
      projectPath,
      junitPath,
    });

    const { reportedPaths, failedPaths, unreportedPaths, unexpectedPaths } =
      extractState(scheduledPaths, reportedTests);

    if (unreportedPaths.size > 0) {
      knapsackProLogger.warn(
        `[@knapsack-pro/bun] Bun did not report the duration of the following paths: ${Array.from(unreportedPaths).join(', ')}`,
      );
    }

    if (unexpectedPaths.size > 0) {
      knapsackProLogger.error(
        `[@knapsack-pro/bun] Bun run the following paths even if they were not scheduled: ${Array.from(unexpectedPaths).join(', ')}`,
      );
    }

    return {
      recordedPaths: normalizePaths(scheduledPaths, reportedPaths),
      isTestSuiteGreen: status === 0 && failedPaths.size === 0,
      failedPaths,
    };
  };

  const onError: onQueueFailureType = () => {};

  knapsackPro.runQueueMode(onSuccess, onError);
}

// https://bun.com/docs/test/discovery
const EXTENSIONS = '{js,jsx,ts,tsx,mjs,cjs,mts,cts}';
const DEFAULT_TEST_FILE_PATTERN =
  '{' +
  ['.test', '_test', '.spec', '_spec']
    .map((suffix) => `**/*${suffix}.${EXTENSIONS}`)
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
      const errorMessage = `[@knapsack-pro/bun] Test files cannot be found.\nPlease set KNAPSACK_PRO_TEST_FILE_PATTERN matching your test directory structure.\nLearn more: ${Urls.NO_TESTS_FOUND}`;

      knapsackProLogger.error(errorMessage);
      throw new Error(errorMessage);
    }

    return paths;
  };
};

main();
