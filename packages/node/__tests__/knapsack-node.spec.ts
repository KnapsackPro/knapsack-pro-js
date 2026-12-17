import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { finished } from 'node:stream/promises';
import { run, type EventData } from 'node:test';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

import { extractState, normalizePaths } from '../src/utils';

const runTests = async (
  root: string,
  paths: string[],
  scheduledPaths = paths,
) => {
  const testsCompleted: EventData.TestComplete[] = [];
  const stream = run({ files: paths.map((path) => join(root, path)) });
  stream.on('test:complete', (data) => testsCompleted.push(data));
  await finished(stream.resume());

  return extractState(scheduledPaths, testsCompleted, new Set(), root);
};

describe('#extractState', () => {
  it('marks scheduled paths without a report as failed and unreported', () => {
    const { reportedPaths, failedPaths, unreportedPaths, unexpectedPaths } =
      extractState(['example.test.ts'], [], new Set(), process.cwd());

    expect(reportedPaths).toEqual({});
    expect(failedPaths).toEqual(new Set(['example.test.ts']));
    expect(unreportedPaths).toEqual(new Set(['example.test.ts']));
    expect(unexpectedPaths).toEqual(new Set());
  });

  let root: string;

  beforeEach(async () => {
    root = await realpath(await mkdtemp(join(tmpdir(), 'knapsack-node-')));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('marks the path as unexpectedPath when run but not scheduled ', async () => {
    const { reportedPaths, failedPaths, unreportedPaths, unexpectedPaths } =
      await runTests(root, ['unexpected.test.ts'], []);

    expect(reportedPaths).toEqual({});
    expect(failedPaths).toEqual(new Set());
    expect(unreportedPaths).toEqual(new Set([]));
    expect(unexpectedPaths).toEqual(new Set(['unexpected.test.ts']));
  });
});

describe('#normalizePaths', () => {
  it('concatenates the recorded paths assigning 0 seconds to the scheduled ones', () => {
    const scheduledPaths = [
      'x.spec.js',
      'y.spec.js',
      'z.spec.js',
      'c.spec.js',
      'd.spec.js',
    ];

    const reportedPaths = {
      'c.spec.js': 4,
      'd.spec.js': 3,
    };

    const actual = normalizePaths(scheduledPaths, reportedPaths);
    const expected = {
      'x.spec.js': 0,
      'y.spec.js': 0,
      'z.spec.js': 0,
      'c.spec.js': 4,
      'd.spec.js': 3,
    };

    expect(actual).toEqual(expected);
  });
});
