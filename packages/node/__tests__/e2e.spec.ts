import { mkdir, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { describe, it, expect, beforeEach, afterEach, beforeAll } from 'vitest';
import { copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

describe('#e2e', () => {
  beforeAll(() => {
    const buildCoreResult = spawnSync('npm', ['run', 'build'], {
      cwd: join(process.cwd(), '..', 'core'),
    });
    if (buildCoreResult.status !== 0) throw '@knapsack-pro/core build failed';
    if (buildCoreResult.error) throw buildCoreResult.error;

    const buildNodeResult = spawnSync('npm', ['run', 'build']);
    if (buildNodeResult.status !== 0) throw '@knapsack-pro/node build failed';
    if (buildNodeResult.error) throw buildNodeResult.error;
  });

  let root: string;

  beforeEach(async () => {
    root = await realpath(
      await mkdir(join(process.cwd(), tmpdir()), { recursive: true }),
    );
    // Node test reports paths relative to package.json (not process.cwd)
    await copyFile(
      join(root, '..', 'package.json'),
      join(root, 'package.json'),
    );
    await mkdir(join(root, 'tests'));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  function writePassingTest(filename = 'passing.test.ts') {
    return writeFile(
      join(root, 'tests', filename),
      `import { test } from 'node:test';
        import { strictEqual } from 'node:assert';
        test('passes', () => {
          strictEqual(1, 1);
        });`,
    );
  }

  function writeFailingTest() {
    return writeFile(
      join(root, 'tests', 'failing.test.ts'),
      `import { test } from 'node:test';
        import { strictEqual } from 'node:assert';
        test('fails', () => {
          strictEqual(1, 2);
        });`,
    );
  }

  function runKnapsackPro(args: string[] = [], env: NodeJS.ProcessEnv = {}) {
    const cli = fileURLToPath(
      new URL('../lib/knapsack-node.js', import.meta.url),
    );
    const result = spawnSync(process.execPath, [cli, ...args], {
      cwd: root,
      stdio: ['inherit', 'pipe', 'pipe'],
      encoding: 'utf8',
      env: {
        ...process.env,
        KNAPSACK_PRO_ENDPOINT: 'https://api-staging.knapsackpro.com',
        KNAPSACK_PRO_TEST_SUITE_TOKEN_NODE: '23e13bceebf1bbedfbb72a2cedbaa428',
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
      `import { test } from 'node:test';
        import { strictEqual } from 'node:assert';
        test('first', () => {
          strictEqual(1, 1);
        });
        test('second', () => {
          strictEqual(1, 1);
        });`,
    );

    const result = runKnapsackPro();

    // Knapsack Pro
    const stdout = stripVTControlCharacters(result.stdout);
    expect(stdout).toContain('[@knapsack-pro/node] Running @knapsack-pro/node'); // Start
    expect(stdout).toContain('options: {}');

    // Node.js test runner
    expect(stdout).toMatch(/✔ first \(\d+(?:\.\d+)?ms\)/);
    expect(stdout).toMatch(/✔ second \(\d+(?:\.\d+)?ms\)/);
    expect(stdout).toContain('ℹ tests 2');
    expect(stdout).toContain('ℹ pass 2');
    expect(stdout).toContain('ℹ fail 0');

    expect(stdout).toContain('failed_paths: []'); // Acknowledge

    expect(stdout).toMatch(
      /test_files: \[ \{ path: 'tests\/passing\.test\.ts', time_execution: \d+(?:\.\d+)? \} \]/,
    ); // Subset
    expect(stdout).toContain('[@knapsack-pro/core] info: 201 Created'); // Subset

    expect(result.status).toEqual(0);
  });

  it('warns about unsupported args like --test-name-pattern', async () => {
    await writePassingTest();

    const result = runKnapsackPro(['--test-name-pattern=does-not-match']);

    const stdout = stripVTControlCharacters(result.stdout);
    expect(stdout).toContain(
      '[@knapsack-pro/node] Ignoring unsupported option --test-name-pattern',
    );
    expect(stdout).toContain('ℹ pass 1');
    expect(result.status).toEqual(0);
  });

  it('warns about ignored positional argument', async () => {
    await writePassingTest();

    const result = runKnapsackPro(['tests/missing.test.ts']);

    const stdout = stripVTControlCharacters(result.stdout);
    expect(stdout).toContain(
      '[@knapsack-pro/node] Ignoring unsupported positional argument "tests/missing.test.ts"',
    );
    expect(stdout).toContain('ℹ pass 1');
    expect(result.status).toEqual(0);
  });

  it('sets KNAPSACK_PRO_SINGLE_BATCH=true with --experimental-test-coverage', async () => {
    await writePassingTest();

    const result = runKnapsackPro(['--experimental-test-coverage']);

    const stdout = stripVTControlCharacters(result.stdout);
    expect(stdout).toContain('options: {"coverage":true}');
    expect(stdout).toContain(
      '[@knapsack-pro/node] Detected --experimental-test-coverage. Setting KNAPSACK_PRO_SINGLE_BATCH=true',
    );

    expect(stdout).toContain('single_batch: true');

    expect(stdout).toContain('ℹ start of coverage report');

    expect(result.status).toEqual(0);
  });

  it('finds all test suffixes', async () => {
    await Promise.all(
      [
        'example.test',
        'example_test',
        'example-test',
        'test-example',
        'test',
      ].map((name) => writePassingTest(`${name}.ts`)),
    );

    const result = runKnapsackPro();

    const stdout = stripVTControlCharacters(result.stdout);
    expect(stdout).toContain('ℹ pass 5');
    expect(stdout).toContain('ℹ tests 5');

    expect(result.status).toEqual(0);
  });

  it.each([
    ['KNAPSACK_PRO_TEST_FILE_EXCLUDE_PATTERN', '**/failing.test.ts'],
    ['KNAPSACK_PRO_TEST_FILE_PATTERN', '**/passing.test.ts'],
  ])('runs one of two test files with %s', async (variable, pattern) => {
    await Promise.all([writePassingTest(), writeFailingTest()]);

    const result = runKnapsackPro([], { [variable]: pattern });

    const stdout = stripVTControlCharacters(result.stdout);
    expect(stdout).not.toContain('tests/failing.test.ts');
    expect(stdout).toContain('tests/passing.test.ts');
    expect(stdout).toContain('ℹ tests 1');
    expect(result.status).toEqual(0);
  });

  it('runs one of two test files with KNAPSACK_PRO_TEST_FILE_LIST_SOURCE_FILE', async () => {
    await Promise.all([writePassingTest(), writeFailingTest()]);
    await writeFile(join(root, 'list.txt'), `tests/passing.test.ts`);

    const result = runKnapsackPro([], {
      KNAPSACK_PRO_TEST_FILE_LIST_SOURCE_FILE: 'list.txt',
    });

    const stdout = stripVTControlCharacters(result.stdout);
    expect(stdout).not.toContain('tests/failing.test.ts');
    expect(stdout).toContain('tests/passing.test.ts');
    expect(stdout).toContain('ℹ tests 1');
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

    expect(stdout).toContain('ℹ pass 1');
    expect(stdout).toContain('ℹ fail 1');
    expect(stdout).toContain('ℹ tests 2');

    expect(result.status).toEqual(1);
  });

  it('handles errors', async () => {
    await writeFile(
      join(root, 'tests', 'failing.test.ts'),
      `import { test } from 'node:test';
        import { strictEqual } from 'node:assert';
        xxx
        test('passes', () => {
          strictEqual(1, 1);
        });`,
    );

    const result = runKnapsackPro();

    const stdout = stripVTControlCharacters(result.stdout);
    expect(stdout).toContain('ReferenceError: xxx is not defined');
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
      `import { test } from 'node:test';
        import { strictEqual } from 'node:assert';
        test('waits 100 ms', async () => {
          await new Promise((resolve) => setTimeout(resolve, 100));
          strictEqual(1, 1);
        });`,
    );

    await writeFile(
      join(root, 'tests', 'example2.test.ts'),
      `import { test } from 'node:test';
        import { strictEqual } from 'node:assert';
        test('waits 200 ms', async () => {
          await new Promise((resolve) => setTimeout(resolve, 200));
          strictEqual(1, 1);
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

  it('records the import duration', async () => {
    await writeFile(
      join(root, 'tests', 'example.test.ts'),
      `import { test } from 'node:test';
        import { strictEqual } from 'node:assert';
        await new Promise((resolve) => setTimeout(resolve, 100));
        test('passes', async () => {
          strictEqual(1, 1);
        });`,
    );

    const result = runKnapsackPro();

    const stdout = stripVTControlCharacters(result.stdout);
    const recorded = stdout.match(
      /path: 'tests\/example\.test\.ts', time_execution: ([^ }]+)/,
    );

    expect(Number(recorded?.[1])).toBeGreaterThan(0.1);
    expect(Number(recorded?.[1])).toBeLessThan(0.3);

    expect(result.status).toEqual(0);
  });

  it('handles an error in a before hook', async () => {
    await writeFile(
      join(root, 'tests', 'failing.test.ts'),
      `import { before, test } from 'node:test';
        import { strictEqual } from 'node:assert';
        before(() => {
          throw new Error('in the hook');
        });
        test('passes', () => {
          strictEqual(1, 1);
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
      `import { after, test } from 'node:test';
        import { strictEqual } from 'node:assert';
        after(() => {
          throw new Error('in the hook');
        });
        test('passes', () => {
          strictEqual(1, 1);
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
      `import { test } from 'node:test';
        import './missing.ts';
        test('passes', () => {
          strictEqual(1, 1);
        });`,
    );

    const result = runKnapsackPro();

    const stdout = stripVTControlCharacters(result.stdout);
    expect(stdout).toMatch(/✖ .*tests\/failing\.test\.ts \(\d+(?:\.\d+)?ms\)/);
    expect(stdout).toContain('Cannot find module');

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
    expect(stdout).toContain("failed_paths: [ 'tests/missing.test.ts' ]");
    expect(stdout).toMatch(
      /\{ path: 'tests\/missing\.test\.ts', time_execution: \d+(?:\.\d+)? \}/, // Subset
    );

    expect(result.status).toEqual(1);
  });

  it('skips todo tests', async () => {
    await writeFile(
      join(root, 'tests', 'todo.test.ts'),
      `import { test } from 'node:test';
        test('todo', { todo: true }, () => {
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
});
