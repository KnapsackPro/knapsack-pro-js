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

    const buildBunResult = spawnSync('npm', ['run', 'build']);
    if (buildBunResult.status !== 0) throw '@knapsack-pro/bun build failed';
    if (buildBunResult.error) throw buildBunResult.error;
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
      `import { test, expect } from 'bun:test';
        test('passes', () => {
          expect(1).toEqual(1);
        });`,
    );
  }

  function writeFailingTest() {
    return writeFile(
      join(root, 'tests', 'failing.test.ts'),
      `import { test, expect } from 'bun:test';
        test('passes', () => {
          expect(1).toEqual(2);
        });`,
    );
  }

  function runKnapsackPro(args: string[] = [], env: NodeJS.ProcessEnv = {}) {
    const cli = fileURLToPath(
      new URL('../lib/knapsack-bun.js', import.meta.url),
    );
    const result = spawnSync('bun', ['run', cli, ...args], {
      cwd: root,
      stdio: ['inherit', 'pipe', 'pipe'],
      encoding: 'utf8',
      env: {
        ...process.env,
        KNAPSACK_PRO_ENDPOINT: 'https://api-staging.knapsackpro.com',
        KNAPSACK_PRO_TEST_SUITE_TOKEN_BUN: '47105a3818823e62886ad8662b446f94',
        KNAPSACK_PRO_LOG_LEVEL: 'debug',
        KNAPSACK_PRO_TEST_QUEUE_ID: randomBytes(32).toString('base64'),
        KNAPSACK_PRO_CI_NODE_TOTAL: '1',
        KNAPSACK_PRO_CI_NODE_INDEX: '0',
        KNAPSACK_PRO_BRANCH: randomBytes(32).toString('base64'),
        ...env,
      },
    });

    if (result.error) throw result.error;
    return result;
  }

  it('runs', async () => {
    await writeFile(
      join(root, 'tests', 'passing.test.ts'),
      `import { test, expect } from 'bun:test';
        test('first', () => {
          expect(1).toBe(1);
        });
        test('second', () => {
          expect(1).toBe(1);
        });`,
    );

    const result = runKnapsackPro();

    // Knapsack Pro
    const stdout = stripVTControlCharacters(result.stdout);
    expect(stdout).toContain('[@knapsack-pro/bun] Running @knapsack-pro/bun'); // Start

    // Bun test
    const stderr = stripVTControlCharacters(result.stderr);
    expect(stderr).toContain('(pass) first');
    expect(stderr).toContain('(pass) second');
    expect(stderr).toContain('2 pass');
    expect(stderr).toContain('0 fail');
    expect(stderr).toMatch(/Ran 2 tests across 1 file\. \[\d+(?:\.\d+)?ms\]/);

    expect(stdout).toContain('failed_paths: []'); // Acknowledge

    expect(stdout).toMatch(
      /test_files: \[ \{ path: 'tests\/passing\.test\.ts', time_execution: \d+(?:\.\d+)? \} \]/,
    ); // Subset
    expect(stdout).toContain('[@knapsack-pro/core] info: 201 Created'); // Subset

    expect(result.status).toEqual(0);
  });

  it('sets KNAPSACK_PRO_SINGLE_BATCH=true with --coverage', async () => {
    await writeFile(join(root, 'value.ts'), 'export const value = 1;');
    await writeFile(
      join(root, 'tests', 'passing.test.ts'),
      `import { test, expect } from 'bun:test';
        import { value } from '../value';
        test('passes', () => {
          expect(value).toEqual(1);
        });`,
    );

    const result = runKnapsackPro(['--coverage']);

    const stderr = stripVTControlCharacters(result.stderr);
    expect(stderr).toMatch(/value\.ts\s*\|\s*100\.00\s*\|/);

    const stdout = stripVTControlCharacters(result.stdout);
    expect(stdout).toContain(
      '[@knapsack-pro/bun] Detected --coverage. Setting KNAPSACK_PRO_SINGLE_BATCH=true',
    );

    expect(stdout).toContain('single_batch: true');
    expect(result.status).toEqual(0);
  });

  it('finds all test suffixes', async () => {
    await Promise.all(
      ['.test', '_test', '.spec', '_spec'].map((suffix) =>
        writePassingTest(`example${suffix}.ts`),
      ),
    );

    const result = runKnapsackPro();

    const stderr = stripVTControlCharacters(result.stderr);
    expect(stderr).toContain('4 pass');
    expect(stderr).toContain('Ran 4 tests across 4 files.');

    expect(result.status).toEqual(0);
  });

  it.each([
    ['KNAPSACK_PRO_TEST_FILE_EXCLUDE_PATTERN', '**/failing.test.ts'],
    ['KNAPSACK_PRO_TEST_FILE_PATTERN', '**/passing.test.ts'],
  ])('runs one of two test files with %s', async (variable, pattern) => {
    await Promise.all([writePassingTest(), writeFailingTest()]);

    const result = runKnapsackPro([], { [variable]: pattern });

    const stderr = stripVTControlCharacters(result.stderr);
    expect(stderr).not.toContain('tests/failing.test.ts');
    expect(stderr).toContain('tests/passing.test.ts');
    expect(stderr).toContain('Ran 1 test across 1 file.');
    expect(result.status).toEqual(0);
  });

  it('runs one of two test files with KNAPSACK_PRO_TEST_FILE_LIST_SOURCE_FILE', async () => {
    await Promise.all([writePassingTest(), writeFailingTest()]);
    await writeFile(join(root, 'list.txt'), `tests/passing.test.ts`);

    const result = runKnapsackPro([], {
      KNAPSACK_PRO_TEST_FILE_LIST_SOURCE_FILE: 'list.txt',
    });

    const stderr = stripVTControlCharacters(result.stderr);
    expect(stderr).toContain('tests/passing.test.ts');
    expect(stderr).toContain('Ran 1 test across 1 file.');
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

    const stderr = stripVTControlCharacters(result.stderr);
    expect(stderr).toContain('1 pass');
    expect(stderr).toContain('1 fail');
    expect(stderr).toContain('Ran 2 tests across 2 files.');

    expect(result.status).toEqual(1);
  });

  it('handles errors outside a test case', async () => {
    await writeFile(
      join(root, 'tests', 'failing.test.ts'),
      `import { test, expect } from 'bun:test';
        xxx
        test('passes', () => {
          expect(1).toEqual(1);
        });`,
    );

    const result = runKnapsackPro();

    const stdout = stripVTControlCharacters(result.stdout);
    expect(stdout).toContain(
      `[@knapsack-pro/bun] Bun did not report the duration of the following paths: tests/failing.test.ts`,
    );
    expect(stdout).toContain("failed_paths: [ 'tests/failing.test.ts' ]"); // Acknowledge

    // Subset
    expect(stdout).toMatch(
      /\{ path: 'tests\/failing\.test\.ts', time_execution: \d+(?:\.\d+)? \}/,
    );

    expect(result.status).toEqual(1);
  });

  it('records the duration', async () => {
    await writeFile(
      join(root, 'tests', 'example1.test.ts'),
      `import { test, expect } from 'bun:test';
        test('waits 10 ms', async () => {
          await new Promise((resolve) => setTimeout(resolve, 10));
          expect(1).toEqual(1);
        });`,
    );

    await writeFile(
      join(root, 'tests', 'example2.test.ts'),
      `import { test, expect } from 'bun:test';
        test('waits 20 ms', async () => {
          await new Promise((resolve) => setTimeout(resolve, 20));
          expect(1).toEqual(1);
        });`,
    );

    const result = runKnapsackPro();

    const stdout = stripVTControlCharacters(result.stdout);
    for (const [file, minimumMilliseconds] of [
      ['example1.test.ts', 10],
      ['example2.test.ts', 20],
    ] as const) {
      const recorded = stdout.match(
        new RegExp(
          `path: 'tests/${file.replaceAll('.', '\\.')}', time_execution: ([^ }]+)`,
        ),
      );
      const recordedSeconds = Number(recorded?.[1]);
      expect(recordedSeconds).toBeGreaterThan(minimumMilliseconds / 1000);
      expect(recordedSeconds).toBeLessThan((minimumMilliseconds + 10) / 1000);
    }

    expect(result.status).toEqual(0);
  });

  it('records the import duration', async () => {
    await writeFile(
      join(root, 'tests', 'example.test.ts'),
      `import { test } from 'bun:test';
        await new Promise((resolve) => setTimeout(resolve, 10));
        test('passes', () => {});`,
    );

    const result = runKnapsackPro();

    const stdout = stripVTControlCharacters(result.stdout);
    const recorded = stdout.match(
      /path: 'tests\/example\.test\.ts', time_execution: ([^ }]+)/,
    );

    expect(Number(recorded?.[1])).toBeGreaterThan(0.01);
    expect(Number(recorded?.[1])).toBeLessThan(0.02);
    expect(result.status).toEqual(0);
  });

  it('handles an error in a beforeAll hook', async () => {
    await writeFile(
      join(root, 'tests', 'failing.test.ts'),
      `import { beforeAll, test } from 'bun:test';
          beforeAll(() => {
            throw new Error('in the hook');
          });
          test('passes', () => {});`,
    );

    const result = runKnapsackPro();

    const stdout = stripVTControlCharacters(result.stdout);
    expect(stdout).toContain("failed_paths: [ 'tests/failing.test.ts' ]"); // Acknowledge
    expect(stdout).toMatch(
      /\{ path: 'tests\/failing\.test\.ts', time_execution: \d+(?:\.\d+)? \}/, // Subset
    );

    expect(result.status).toEqual(1);
  });

  it('handles an error in an afterAll hook', async () => {
    await writeFile(
      join(root, 'tests', 'failing.test.ts'),
      `import { afterAll, test } from 'bun:test';
          afterAll(() => {
            throw new Error('in the hook');
          });
          test('passes', () => {});`,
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
      `import { afterAll, test } from 'bun:test';
          import './missing.ts';
          test('passes', () => {});`,
    );

    const result = runKnapsackPro();

    const stdout = stripVTControlCharacters(result.stdout);
    expect(stdout).toContain(
      'Bun did not report the duration of the following paths: tests/failing.test.ts',
    );
    expect(stdout).toContain("failed_paths: [ 'tests/failing.test.ts' ]"); // Acknowledge
    expect(stdout).toMatch(
      /\{ path: 'tests\/failing\.test\.ts', time_execution: \d+(?:\.\d+)? \}/, // Subset
    );

    expect(result.status).toEqual(1);
  });

  it('marks a missing scheduled file as failed', async () => {
    await writeFile(join(root, 'list.txt'), 'tests/missing.test.ts');

    const result = runKnapsackPro([], {
      KNAPSACK_PRO_TEST_FILE_LIST_SOURCE_FILE: 'list.txt',
    });

    const stdout = stripVTControlCharacters(result.stdout);
    expect(stdout).toContain(
      'Bun did not report the duration of the following paths: tests/missing.test.ts',
    );
    expect(stdout).toContain("failed_paths: [ 'tests/missing.test.ts' ]"); // Acknowledge
    expect(stdout).toMatch(
      /\{ path: 'tests\/missing\.test\.ts', time_execution: \d+(?:\.\d+)? \}/, // Subset
    );

    expect(result.status).toEqual(1);
  });

  it('skips todo and skipped tests', async () => {
    await writeFile(
      join(root, 'tests', 'example.test.ts'),
      `import { test } from 'bun:test';
        test.todo('todo', () => {
          throw new Error('not implemented yet');
        });
        test.skip('skipped', () => {
          throw new Error('skipped');
        });
        test('passes', () => {});`,
    );

    const result = runKnapsackPro();

    const stdout = stripVTControlCharacters(result.stdout);
    expect(stdout).toContain('failed_paths: []'); // Acknowledge
    expect(stdout).toMatch(
      /\{ path: 'tests\/example\.test\.ts', time_execution: \d+(?:\.\d+)? \}/, // Subset
    );

    expect(result.status).toEqual(0);
  });
});
