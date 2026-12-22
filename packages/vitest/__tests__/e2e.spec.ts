import { mkdir, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { describe, it, expect, beforeEach, afterEach, beforeAll } from 'vitest';
import { fileURLToPath } from 'node:url';

describe('#e2e', () => {
  beforeAll(() => {
    const buildCoreResult = spawnSync('npm', ['run', 'build'], {
      cwd: join(process.cwd(), '..', 'core'),
    });
    if (buildCoreResult.status !== 0) throw '@knapsack-pro/core build failed';
    if (buildCoreResult.error) throw buildCoreResult.error;

    const buildVitestResult = spawnSync('npm', ['run', 'build']);
    if (buildVitestResult.status !== 0)
      throw '@knapsack-pro/vitest build failed';
    if (buildVitestResult.error) throw buildVitestResult.error;
  });

  let root: string;

  beforeEach(async () => {
    root = await realpath(
      await mkdir(join(process.cwd(), tmpdir()), { recursive: true }),
    );
    await mkdir(join(root, 'tests'));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  function writePassingTest(filename = 'passing.test.ts') {
    return writeFile(
      join(root, 'tests', filename),
      `import { test, expect } from 'vitest';
        test('passes', () => {
          expect(1).toEqual(1);
        });`,
    );
  }

  function writeFailingTest() {
    return writeFile(
      join(root, 'tests', 'failing.test.ts'),
      `import { test, expect } from 'vitest';
        test('fails', () => {
          expect(1).toEqual(2);
        });`,
    );
  }

  function runKnapsackPro(args: string[] = [], env: NodeJS.ProcessEnv = {}) {
    const cli = fileURLToPath(
      new URL('../lib/knapsack-vitest.js', import.meta.url),
    );
    const result = spawnSync(
      process.execPath,
      [cli, '--reporter=verbose', ...args],
      {
        cwd: root,
        stdio: ['inherit', 'pipe', 'pipe'],
        encoding: 'utf8',
        env: {
          ...process.env,
          KNAPSACK_PRO_ENDPOINT: 'https://api-staging.knapsackpro.com',
          KNAPSACK_PRO_TEST_SUITE_TOKEN_VITEST:
            'd264b4b40f900d79178ca63e7ffc971f',
          KNAPSACK_PRO_LOG_LEVEL: 'debug',
          KNAPSACK_PRO_TEST_QUEUE_ID: randomBytes(32).toString('base64'),
          KNAPSACK_PRO_CI_NODE_TOTAL: '1',
          KNAPSACK_PRO_CI_NODE_INDEX: '0',
          KNAPSACK_PRO_BRANCH: randomBytes(32).toString('base64'),
          ...env,
        },
      },
    );

    if (result.error) throw result.error;
    return result;
  }

  it('runs', async () => {
    await writeFile(
      join(root, 'tests', 'passing.test.ts'),
      `import { test, expect } from 'vitest';
        test('first', () => {
          expect(1).toEqual(1);
        });
        test('second', () => {
          expect(1).toEqual(1);
        });`,
    );

    const result = runKnapsackPro();

    // Knapsack Pro
    const stdout = stripVTControlCharacters(result.stdout);
    expect(stdout).toContain('Running @knapsack-pro/vitest'); // Start
    expect(stdout).toContain('CLIOptions:');

    // Vitest test runner
    expect(stdout).toMatch(/✓.*first/);
    expect(stdout).toMatch(/✓.*second/);
    expect(stdout).toContain('2 passed');

    expect(stdout).toContain('failed_paths: []'); // Acknowledge

    expect(stdout).toMatch(
      /test_files: \[ \{ path: 'tests\/passing\.test\.ts', time_execution: \d+(?:\.\d+)? \} \]/,
    ); // Subset
    expect(stdout).toContain('[@knapsack-pro/core] info: 201 Created'); // Subset

    expect(result.status).toEqual(0);
  });

  it('runs one of two test files with KNAPSACK_PRO_TEST_FILE_LIST_SOURCE_FILE', async () => {
    await Promise.all([writePassingTest(), writeFailingTest()]);
    await writeFile(join(root, 'list.txt'), `tests/passing.test.ts`);

    const result = runKnapsackPro([], {
      KNAPSACK_PRO_TEST_FILE_LIST_SOURCE_FILE: 'list.txt',
    });

    const stdout = stripVTControlCharacters(result.stdout);
    expect(
      stdout
        .split('\n')
        .filter((line) => !line.includes('Tests to run:'))
        .join('\n'),
    ).not.toContain('tests/failing.test.ts');
    expect(stdout).toContain('tests/passing.test.ts');
    expect(stdout).toContain('1 passed');

    expect(result.status).toEqual(0);
  });

  it('handles failed tests', async () => {
    await writePassingTest();
    await writeFailingTest();

    const result = runKnapsackPro();

    const stdout = stripVTControlCharacters(result.stdout);
    expect(stdout).toContain("failed_paths: [ 'tests/failing.test.ts' ]"); // Acknowledge

    // Subset
    expect(stdout).toMatch(
      /\{ path: 'tests\/failing\.test\.ts', time_execution: \d+(?:\.\d+)? \}/,
    );
    // Subset
    expect(stdout).toMatch(
      /\{ path: 'tests\/passing\.test\.ts', time_execution: \d+(?:\.\d+)? \}/,
    );

    expect(stdout).toContain('1 passed');
    expect(stdout).toContain('1 failed');

    expect(result.status).toEqual(1);
  });

  it('handles errors', async () => {
    await writeFile(
      join(root, 'tests', 'failing.test.ts'),
      `import { test, expect } from 'vitest';
        xxx
        test('passes', () => {
          expect(1).toEqual(1);
        });`,
    );

    const result = runKnapsackPro();

    const stderr = stripVTControlCharacters(result.stderr);
    expect(stderr).toContain('ReferenceError: xxx is not defined');

    expect(result.status).toEqual(1);
  });

  it('records the duration', async () => {
    await writeFile(
      join(root, 'tests', 'example1.test.ts'),
      `import { test, expect } from 'vitest';
        test('waits 100 ms', async () => {
          await new Promise((resolve) => setTimeout(resolve, 100));
          expect(1).toEqual(1);
        });`,
    );

    await writeFile(
      join(root, 'tests', 'example2.test.ts'),
      `import { test, expect } from 'vitest';
        test('waits 200 ms', async () => {
          await new Promise((resolve) => setTimeout(resolve, 200));
          expect(1).toEqual(1);
        });`,
    );

    const result = runKnapsackPro();

    const stdout = stripVTControlCharacters(result.stdout);
    for (const [file, minimumMilliseconds] of [
      ['example1.test.ts', 100],
      ['example2.test.ts', 200],
    ] as const) {
      const recorded = stdout.match(
        new RegExp(
          `path: 'tests/${file.replaceAll('.', '\\.')}', time_execution: ([^ }]+)`,
        ),
      );
      const recordedSeconds = Number(recorded?.[1]); // Includes loading the file.
      expect(recordedSeconds).toBeGreaterThan(minimumMilliseconds / 1000);
      expect(recordedSeconds).toBeLessThan((minimumMilliseconds + 200) / 1000);
    }

    expect(result.status).toEqual(0);
  });

  it('handles an error in a before hook', async () => {
    await writeFile(
      join(root, 'tests', 'failing.test.ts'),
      `import { test, expect, beforeAll } from 'vitest';
        beforeAll(() => {
          throw new Error('in the hook');
        });
        test('passes', () => {
          expect(1).toEqual(1);
        });`,
    );

    const result = runKnapsackPro();

    const stdout = stripVTControlCharacters(result.stdout);
    expect(stdout).toContain("failed_paths: [ 'tests/failing.test.ts' ]"); // Acknowledge
    expect(stdout).toMatch(
      /\{ path: 'tests\/failing\.test\.ts', time_execution: \d+(?:\.\d+)? \}/, // Subset
    );

    expect(result.status).toEqual(1);
  });

  it('handles an error in an after hook', async () => {
    await writeFile(
      join(root, 'tests', 'failing.test.ts'),
      `import { test, expect, afterAll } from 'vitest';
        afterAll(() => {
          throw new Error('in the hook');
        });
        test('passes', () => {
          expect(1).toEqual(1);
        });`,
    );

    const result = runKnapsackPro();

    const stdout = stripVTControlCharacters(result.stdout);
    expect(stdout).toContain("failed_paths: [ 'tests/failing.test.ts' ]"); // Acknowledge
    expect(stdout).toMatch(
      /\{ path: 'tests\/failing\.test\.ts', time_execution: \d+(?:\.\d+)? \}/, // Subset
    );

    expect(result.status).toEqual(1);
  });

  it('marks the path as failed with an import error', async () => {
    await writeFile(
      join(root, 'tests', 'failing.test.ts'),
      `import { test, expect } from 'vitest';
        import './missing.ts';
        test('passes', () => {
          expect(1).toEqual(1);
        });`,
    );

    const result = runKnapsackPro();

    const stderr = stripVTControlCharacters(result.stderr);
    expect(stderr).toContain('Error: Cannot find module');

    expect(result.status).toEqual(1);
  });

  it('fails with a missing scheduled file (marked incomplete)', async () => {
    await writeFile(join(root, 'list.txt'), 'tests/missing.test.ts');

    const result = runKnapsackPro([], {
      KNAPSACK_PRO_TEST_FILE_LIST_SOURCE_FILE: 'list.txt',
    });

    const stderr = stripVTControlCharacters(result.stderr);
    expect(stderr).toContain('No test files found');

    expect(result.status).toEqual(1);
  });

  it('skips todo tests', async () => {
    await writeFile(
      join(root, 'tests', 'todo.test.ts'),
      `import { test } from 'vitest';
        test.skip('todo', () => {
          throw new Error('not implemented yet');
        });`,
    );

    const result = runKnapsackPro();

    const stdout = stripVTControlCharacters(result.stdout);
    expect(stdout).toContain('failed_paths: []'); // Acknowledge
    expect(stdout).toMatch(
      /\{ path: 'tests\/todo\.test\.ts', time_execution: \d+(?:\.\d+)? \}/, // Subset
    );

    expect(result.status).toEqual(0);
  });

  it('marks a scheduled path as failed with a startup error (marked incomplete)', async () => {
    await writePassingTest('example.test.ts');
    await writeFile(
      join(root, 'global-setup.js'),
      `export default () => { throw new Error('startup'); };`,
    );

    const result = runKnapsackPro(['--globalSetup=./global-setup.js']);

    const stdout = stripVTControlCharacters(result.stdout);
    const stderr = stripVTControlCharacters(result.stderr);
    expect(stdout).toContain("failed_paths: [ 'tests/example.test.ts' ]");
    expect(stderr).toContain('Error: startup');

    expect(result.status).toEqual(1);
  });

  it('marks every scheduled path as failed with an unhandled error (because it may come from any scheduled path)', async () => {
    await writePassingTest('example.test.ts');
    await writeFile(
      join(root, 'tests', 'unhandled.test.ts'),
      `import { test } from 'vitest';
        test('passes', async () => {
          void Promise.reject(new Error('unhandled'));
          await new Promise((resolve) => setTimeout(resolve, 10));
        });`,
    );

    const result = runKnapsackPro([], { KNAPSACK_PRO_SINGLE_BATCH: 'true' });

    const stdout = stripVTControlCharacters(result.stdout);
    const stderr = stripVTControlCharacters(result.stderr);
    const failedPaths = stdout.match(/failed_paths: \[([^\]]*)\]/)?.[1];
    expect(failedPaths?.match(/'[^']+'/g)?.sort()).toEqual([
      "'tests/example.test.ts'",
      "'tests/unhandled.test.ts'",
    ]);
    expect(stdout).toContain('2 passed');
    expect(stdout).toContain('1 error');
    expect(stderr).toContain('Error: unhandled');

    expect(result.status).toEqual(1);
  });

  it('passes with an ignored unhandled error', async () => {
    await writeFile(
      join(root, 'tests', 'unhandled.test.ts'),
      `import { test } from 'vitest';
        test('passes', async () => {
          void Promise.reject(new Error('unhandled'));
          await new Promise((resolve) => setTimeout(resolve, 10));
        });`,
    );

    const result = runKnapsackPro(['--dangerouslyIgnoreUnhandledErrors']);

    const stdout = stripVTControlCharacters(result.stdout);
    const stderr = stripVTControlCharacters(result.stderr);
    expect(stdout).toContain('1 passed');
    expect(stdout).toContain('failed_paths: []');
    expect(stderr).toContain('Error: unhandled');

    expect(result.status).toEqual(0);
  });

  it('resolves a line path from the working directory with a custom root', async () => {
    await mkdir(join(root, 'app'));
    await writeFile(
      join(root, 'app', 'example.test.ts'),
      `import { test, expect } from 'vitest';
        test('passes', () => {});
        test('fails', () => { expect(1).toBe(2); });`,
    );
    await writeFile(join(root, 'list.txt'), 'app/example.test.ts:2');

    const result = runKnapsackPro(['--root=app', '--includeTaskLocation'], {
      KNAPSACK_PRO_TEST_FILE_LIST_SOURCE_FILE: 'list.txt',
    });

    const stdout = stripVTControlCharacters(result.stdout);
    expect(stdout).toContain('1 passed');
    expect(stdout).toContain('1 skipped');
    expect(stdout).toContain('failed_paths: []');
    expect(stdout).toContain("path: 'app/example.test.ts:2'");

    expect(result.status).toEqual(0);
  });
});
