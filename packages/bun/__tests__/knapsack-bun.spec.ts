import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';

import {
  extractState,
  extractReportedTests,
  normalizePaths,
} from '../src/utils';

describe('#extractState', () => {
  it('marks scheduled paths without a report as failed and unreported', () => {
    const { reportedPaths, failedPaths, unreportedPaths, unexpectedPaths } =
      extractState(['example.test.ts'], []);

    expect(reportedPaths).toEqual({});
    expect(failedPaths).toEqual(new Set(['example.test.ts']));
    expect(unreportedPaths).toEqual(new Set(['example.test.ts']));
    expect(unexpectedPaths).toEqual(new Set());
  });

  it('marks the path as unexpectedPath when run but not scheduled ', () => {
    const { reportedPaths, failedPaths, unreportedPaths, unexpectedPaths } =
      extractState(
        [],
        [{ file: 'unexpected.test.ts', failures: 1, time: 2000 }],
      );

    expect(reportedPaths).toEqual({});
    expect(failedPaths).toEqual(new Set());
    expect(unreportedPaths).toEqual(new Set([]));
    expect(unexpectedPaths).toEqual(new Set(['unexpected.test.ts']));
  });
});

describe('#readTestSuites', () => {
  it('returns no test suites without a report', () => {
    expect(extractReportedTests(join(tmpdir(), 'missing-junit.xml'))).toEqual(
      [],
    );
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
