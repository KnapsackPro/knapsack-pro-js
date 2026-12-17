import { spawnSync, type StdioOptions } from 'child_process';
import { readFileSync, rmSync } from 'fs';
import { XMLParser } from 'fast-xml-parser';

export type ReportedTest = { file: string; time: number; failures: number };

// `failures`: how many test cases failed in the `file`.
type JUnitReport = {
  testsuites?: {
    testsuite?: { file: string; time: string; failures: string }[];
  };
};

// If the report is missing (e.g., all test files have a syntax error), Bun does not create a JUnit report.
export const extractReportedTests = (junitPath: string): ReportedTest[] => {
  let xml: string;
  try {
    xml = readFileSync(junitPath, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }

  const report: JUnitReport = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '',
    isArray: (tagName) => tagName === 'testsuite', // Return as array, even if it appears once.
  }).parse(xml);

  return (report.testsuites?.testsuite ?? []).map((testSuite) => ({
    file: testSuite.file,
    time: Number(testSuite.time),
    failures: Number(testSuite.failures),
  }));
};

// Runs `bun test` on the given files and reads the results from its JUnit
// report. Prefix project-relative paths with `./` so Bun treats them as
// explicit file paths.
export const runBunTest = ({
  paths,
  options,
  projectPath,
  junitPath,
  stdio = 'inherit',
}: {
  paths: string[];
  options: string[];
  projectPath: string;
  junitPath: string;
  stdio?: StdioOptions;
}) => {
  rmSync(junitPath, { force: true });

  const result = spawnSync(
    'bun',
    [
      'test',
      ...options,
      '--reporter=junit',
      `--reporter-outfile=${junitPath}`,
      ...paths.map((path) => `./${path}`),
    ],
    { cwd: projectPath, stdio },
  );
  if (result.error) throw result.error;

  const reportedTests = extractReportedTests(junitPath);
  rmSync(junitPath, { force: true });

  return { status: result.status, reportedTests };
};

export const extractState = (
  scheduledPaths: string[],
  reportedTests: ReportedTest[],
) => {
  const scheduledPathsSet = new Set(scheduledPaths);
  const reportedPaths: Record<string, number> = {};
  const failedPaths: Set<string> = new Set();
  const unexpectedPaths: Set<string> = new Set();

  for (const reportedTest of reportedTests) {
    const path = reportedTest.file;
    if (!scheduledPathsSet.has(path)) {
      unexpectedPaths.add(path);
      continue;
    }

    reportedPaths[path] = reportedTest.time;

    if (reportedTest.failures > 0) {
      failedPaths.add(path);
    }
  }

  const unreportedPaths = new Set(
    scheduledPaths.filter((path) => !(path in reportedPaths)),
  );
  unreportedPaths.forEach((path) => failedPaths.add(path));

  return {
    reportedPaths,
    failedPaths,
    unreportedPaths,
    unexpectedPaths,
  };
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
