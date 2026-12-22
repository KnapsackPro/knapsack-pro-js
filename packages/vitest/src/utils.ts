import { relative, resolve } from 'path';
import type { Vitest, TestModule, TestModuleState } from 'vitest/node';

// This is similar to `exit()` but does not `process.exit()` to allow Knapsack Pro to execute the next batch:
// https://github.com/vitest-dev/vitest/blob/f441c6fab25e579c5b7dd3dd50538416f415fbae/packages/vitest/src/node/core.ts#L1645
export const closeWithTimeout = async (
  vitest: Vitest,
  delay: number,
): Promise<{ timedOut: boolean }> => {
  let timer: NodeJS.Timeout | undefined = undefined;
  let timedOut = false;
  const timeoutPromise = new Promise<void>((resolve) => {
    timer = setTimeout(() => {
      timedOut = true;
      resolve();
    }, delay);
  });

  await Promise.race([vitest.close(), timeoutPromise]);

  clearTimeout(timer);

  return { timedOut };
};

// Extracts test states and folds the following durations:
//   - `duration` hooks and test
//   - `collectDuration` import and transform
//   - `setupDuration` setupFiles duration
export const extractState = (testModules: TestModule[]) => {
  const recordedPaths: Record<string, number> = {};
  const failedPaths: Set<string> = new Set();

  for (const testModule of testModules) {
    const startupDuration =
      (testModule.diagnostic().collectDuration +
        testModule.diagnostic().setupDuration) /
      1000;

    // `moduleId` is normally an absolute path with forward slashes
    // but it may be a virtual path (not existing on disk).
    if (testModule.errors().length > 0) {
      const filePath = relative(
        testModule.project.vitest.config.root,
        testModule.moduleId,
      );
      const duration = testModule.diagnostic().duration / 1000;
      recordedPaths[filePath] =
        (recordedPaths[filePath] ?? 0) + startupDuration + duration;
      failedPaths.add(filePath);
      continue;
    }

    for (const testCase of testModule.children.allTests()) {
      const filePath = relative(
        testCase.project.vitest.config.root,
        testCase.module.moduleId,
      );

      // Vitest fills `location` when invoked with `--includeTaskLocation`
      const path =
        testCase.location === undefined
          ? filePath
          : `${filePath}:${testCase.location.line}`;

      const duration = (testCase.diagnostic()?.duration ?? 0) / 1000;

      if (path in recordedPaths) {
        recordedPaths[path] += duration;
      } else {
        recordedPaths[path] = startupDuration + duration;
      }

      if (testCase.result().state === 'failed') {
        failedPaths.add(path);
      }
    }
  }

  return { recordedPaths, failedPaths };
};

export const normalizePaths = (
  scheduledPaths: string[],
  recordedPaths: Record<string, number>,
) => {
  return Object.entries(recordedPaths).reduce<Record<string, number>>(
    (acc, [path, time]) => {
      if (scheduledPaths.includes(path)) {
        return { ...acc, [path]: (acc[path] ?? 0) + time };
      } else {
        const filePath = path.replace(/:\d+$/, '');
        return { ...acc, [filePath]: (acc[filePath] ?? 0) + time };
      }
    },
    scheduledPaths.reduce((acc, path) => ({ ...acc, [path]: 0 }), {}),
  );
};

const FINISHED_STATES: TestModuleState[] = ['passed', 'failed', 'skipped'];

export const extractBatchState = (
  scheduledPaths: string[],
  cwd: string,
  vitest: Vitest,
) => {
  const unhandledErrorCount = vitest.config.dangerouslyIgnoreUnhandledErrors
    ? 0
    : vitest.state.getUnhandledErrors().length;
  const testModules = vitest.state.getTestModules();
  const incompletePaths = scheduledPaths.filter((path) => {
    const moduleId = resolve(cwd, path.replace(/:\d+$/, '')).replaceAll(
      '\\',
      '/',
    );
    const modules = testModules.filter(
      (testModule) => testModule.moduleId === moduleId,
    );
    return (
      modules.length === 0 ||
      modules.some(
        (testModule) => !FINISHED_STATES.includes(testModule.state()),
      )
    );
  });
  const { recordedPaths, failedPaths } = extractState(testModules);

  const retryPaths = unhandledErrorCount > 0 ? scheduledPaths : incompletePaths;
  for (const path of retryPaths) {
    failedPaths.add(path);
  }

  return {
    recordedPaths: normalizePaths(scheduledPaths, recordedPaths),
    isTestSuiteGreen:
      unhandledErrorCount === 0 &&
      incompletePaths.length === 0 &&
      testModules.every((testModule) => testModule.ok()),
    failedPaths,
  };
};
