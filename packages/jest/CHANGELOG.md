# Changelog

## 10.2.2

### Patch Changes

- Update the dependency on `@knapsack-pro/core`.
- Updated dependencies [93a0f72]
  - @knapsack-pro/core@11.2.2

## 10.2.1

### Patch Changes

- Updated dependencies (including `glob`, `minimatch`, `uuid`)
- Updated dependencies [32387d0]
  - @knapsack-pro/core@11.2.1

## 10.2.0

- Set `KNAPSACK_PRO_SINGLE_BATCH=true` to get only one batch of tests per node

## 10.1.0

- Mark test path as failed when an obsolete snapshot causes Jest to fail. Otherwise, [Retry only Failures](https://docs.knapsackpro.com/jest/retry-only-failures/) does not rerun that path on a retry.

## 10.0.0

- [Retry only Failures](https://docs.knapsackpro.com/jest/retry-only-failures/): When you retry one (or all the) nodes, Knapsack Pro only executes the tests that failed last time on that node.
  - Introduces `KNAPSACK_PRO_TEST_QUEUE_ID`, a unique ID that identifies a test queue (Knapsack Pro sets it for you)
    - If you are overriding `KNAPSACK_PRO_BRANCH` to share a test-suite with multiple Knapsack Pro commands (e.g., appending a suffix), you will need to do the same for `KNAPSACK_PRO_TEST_QUEUE_ID` (e.g., on [Buildkite](/packages/core/src/ci-providers/buildkite.ts), use `KNAPSACK_PRO_TEST_QUEUE_ID=$BUILDKITE_BUILD_NUMBER-custom-suffix` to match `KNAPSACK_PRO_BRANCH=$MY_BRANCH-custom-suffix`)
    - Whenever possible, create a separate test-suite on the Knapsack Pro dashboard to avoid the above
  - If you are on CircleCI, you need to expose `CIRCLE_PIPELINE_NUMBER`, see [Retry only Failures](https://docs.knapsackpro.com/jest/retry-only-failures/)
- Update dependencies (including `typescript`, `glob`, `minimatch`, `uuid`, `@knapsack-pro/core`)

## 9.0.0

- Update dependencies (including `typescript`, `@knapsack-pro/core`)
- (Internal) Import `package.json`

## 9.0.0-rc.1

- Switch to ESM
- Require `jest` version `>=23.0.0`
- Bump `@knapsack-pro/core` from `^7.1.0` to `^9.0.0-rc.1`
- Bump `glob` from `^10.3.4` to `^11.0.3`,
- Bump `minimatch` from `^9.0.3` to `^10.0.3`
- Bump `minimist` from `^1.2.6` to `^1.2.8`
- Bump `uuid` from `^9.0.1` to `^13.0.0`
- Bump `typescript` from `^5.2.2` to `^5.9.2`

## 8.1.0

- Warn when `KNAPSACK_PRO_*` environment variables are set manually if their values could be automatically determined from supported CI environments.

## 8.0.1

- Replace `gulp` (and `babel`) with `tsc`
- Update `tsconfig` to target node 18
- Bump `glob` from `^8.0.3` to `^10.3.4`
- Bump `minimatch` from `^5.1.0` to `^9.0.3`
- Bump `typescript` from `^4.7.3` to `^5.2.2`
- Bump `@knapsack-pro/core` from `^6.4.0` to `^7.0.0`

## 8.0.0 (YANKED)

- Replace `gulp` (and `babel`) with `tsc`
- Update `tsconfig` to target node 18
- Bump `glob` from `^8.0.3` to `^10.3.4`
- Bump `minimatch` from `^5.1.0` to `^9.0.3`
- Bump `typescript` from `^4.7.3` to `^5.2.2`

## 7.4.0

- Update @knapsack-pro/core to 6.4.0

## 7.3.0

### Minor Changes

- 77b8104: Update @knapsack-pro/core to 6.3.0

## 7.2.1

### Patch Changes

- 933fadd: Update @knapsack-pro/core to 6.2.1

## 7.2.0

### Minor Changes

- e2141dd: Update @knapsack-pro/core to 6.2.0

## Unreleased

### Minor

- 05e7276: bump @babel/core from 7.22.1 to 7.22.5
- 5734c9f: bump @babel/register from 7.21.0 to 7.22.5
- 7a747d2: bump uuid from 8.3.2 to 9.0.0

## 7.1.1

### Patch Changes

- e756c5a: Update @knapsack-pro/core to 6.1.1

## [@knapsack-pro/jest@7.1.0](https://github.com/KnapsackPro/knapsack-pro-js/tree/@knapsack-pro/jest@7.1.0) (2023-06-12)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-js/compare/@knapsack-pro/jest@7.0.0...@knapsack-pro/jest@7.1.0)

**Merged pull requests:**

- deps\(jest\): update @knapsack-pro/core to 6.1.0 [\#7](https://github.com/KnapsackPro/knapsack-pro-js/pull/7) ([shadre](https://github.com/shadre))

## [@knapsack-pro/jest@7.0.0](https://github.com/KnapsackPro/knapsack-pro-js/tree/@knapsack-pro/jest@7.0.0) (2023-06-12)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-js/compare/@knapsack-pro/jest@6.2.0...@knapsack-pro/jest@7.0.0)

**Merged pull requests:**

- \[breaking change\] Update @knapsack-pro/core to 6.0.0 [\#4](https://github.com/KnapsackPro/knapsack-pro-js/pull/4) ([3v0k4](https://github.com/3v0k4))

## [@knapsack-pro/jest@6.2.0](https://github.com/KnapsackPro/knapsack-pro-js/tree/@knapsack-pro/jest@6.2.0) (2023-06-05)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-js/compare/@knapsack-pro/jest@6.1.0...@knapsack-pro/jest@6.2.0)

- Update @knapsack-pro/core to 5.2.0 ([3v0k4](https://github.com/3v0k4))
- Monorepo ([3v0k4](https://github.com/3v0k4))

## [v6.1.0](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v6.1.0) (2023-05-23)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v6.0.0...v6.1.0)

**Merged pull requests:**

- Update @knapsack-pro/core to 5.1.0 [\#70](https://github.com/KnapsackPro/knapsack-pro-jest/pull/70) ([ArturT](https://github.com/ArturT))

## [v6.0.0](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v6.0.0) (2023-05-22)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v5.8.0...v6.0.0)

**Merged pull requests:**

- Update @knapsack-pro/core to 5.0.0 [\#69](https://github.com/KnapsackPro/knapsack-pro-jest/pull/69) ([3v0k4](https://github.com/3v0k4))

## [v5.8.0](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v5.8.0) (2023-05-04)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v5.7.0...v5.8.0)

**Merged pull requests:**

- Update @knapsack-pro/core to 4.1.0 [\#68](https://github.com/KnapsackPro/knapsack-pro-jest/pull/68) ([ArturT](https://github.com/ArturT))

## [v5.7.0](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v5.7.0) (2023-03-01)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v5.6.0...v5.7.0)

**Merged pull requests:**

- Permalinks [\#67](https://github.com/KnapsackPro/knapsack-pro-jest/pull/67) ([3v0k4](https://github.com/3v0k4))

## [v5.6.0](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v5.6.0) (2023-02-21)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v5.5.0...v5.6.0)

**Merged pull requests:**

- Update devDependencies: jest and ts-jest to 29.x [\#66](https://github.com/KnapsackPro/knapsack-pro-jest/pull/66) ([ArturT](https://github.com/ArturT))

## [v5.5.0](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v5.5.0) (2023-02-21)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v5.4.1...v5.5.0)

**Closed issues:**

- Jest 29 support [\#63](https://github.com/KnapsackPro/knapsack-pro-jest/issues/63)

**Merged pull requests:**

- Update peerDependencies to allow Jest 29.x [\#65](https://github.com/KnapsackPro/knapsack-pro-jest/pull/65) ([ArturT](https://github.com/ArturT))
- Tweak readme [\#64](https://github.com/KnapsackPro/knapsack-pro-jest/pull/64) ([3v0k4](https://github.com/3v0k4))

## [v5.4.1](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v5.4.1) (2023-01-31)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v5.4.0...v5.4.1)

**Implemented enhancements:**

- Support KNAPSACK_PRO_TEST_FILE_LIST_SOURCE_FILE to specify the set of files to run [\#58](https://github.com/KnapsackPro/knapsack-pro-jest/issues/58)

**Fixed bugs:**

- Search for test files on the disk only if needed by the `@knapsack-pro/core` [\#61](https://github.com/KnapsackPro/knapsack-pro-jest/pull/61) ([ArturT](https://github.com/ArturT))

## [v5.4.0](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v5.4.0) (2023-01-30)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v5.3.0...v5.4.0)

**Closed issues:**

- Jest 28 Breaks Npm Install [\#50](https://github.com/KnapsackPro/knapsack-pro-jest/issues/50)

**Merged pull requests:**

- Update @knapsack-pro/core to 3.3.1 [\#60](https://github.com/KnapsackPro/knapsack-pro-jest/pull/60) ([ArturT](https://github.com/ArturT))
- Update @knapsack-pro/core to 3.3.0 [\#59](https://github.com/KnapsackPro/knapsack-pro-jest/pull/59) ([ArturT](https://github.com/ArturT))
- Bump json5 from 1.0.1 to 1.0.2 [\#57](https://github.com/KnapsackPro/knapsack-pro-jest/pull/57) ([dependabot[bot]](https://github.com/apps/dependabot))
- Point installation to docs on knapsackspro.com [\#56](https://github.com/KnapsackPro/knapsack-pro-jest/pull/56) ([3v0k4](https://github.com/3v0k4))
- Bump decode-uri-component from 0.2.0 to 0.2.2 [\#55](https://github.com/KnapsackPro/knapsack-pro-jest/pull/55) ([dependabot[bot]](https://github.com/apps/dependabot))

## [v5.3.0](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v5.3.0) (2022-06-09)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v5.2.0...v5.3.0)

**Closed issues:**

- knapsack-pro-jest not respecting "testFailureExitCode" Jest configuration option [\#43](https://github.com/KnapsackPro/knapsack-pro-jest/issues/43)

**Merged pull requests:**

- Add code highlighting in README [\#54](https://github.com/KnapsackPro/knapsack-pro-jest/pull/54) ([ArturT](https://github.com/ArturT))
- Update dependencies in the package-lock.json [\#53](https://github.com/KnapsackPro/knapsack-pro-jest/pull/53) ([ArturT](https://github.com/ArturT))
- Bump copy-props from 2.0.4 to 2.0.5 [\#52](https://github.com/KnapsackPro/knapsack-pro-jest/pull/52) ([dependabot[bot]](https://github.com/apps/dependabot))
- Update dependencies and development ESLint config [\#51](https://github.com/KnapsackPro/knapsack-pro-jest/pull/51) ([ArturT](https://github.com/ArturT))
- Update documentation for users of ts-jest [\#39](https://github.com/KnapsackPro/knapsack-pro-jest/pull/39) ([geoffharcourt](https://github.com/geoffharcourt))

## [v5.2.0](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v5.2.0) (2021-04-18)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v5.1.1...v5.2.0)

**Implemented enhancements:**

- Use 0 seconds as a default test file time execution [\#36](https://github.com/KnapsackPro/knapsack-pro-jest/pull/36) ([ArturT](https://github.com/ArturT))

**Closed issues:**

- Force exit doesn't work [\#31](https://github.com/KnapsackPro/knapsack-pro-jest/issues/31)

**Merged pull requests:**

- Remove FAQ questions from readme [\#35](https://github.com/KnapsackPro/knapsack-pro-jest/pull/35) ([ArturT](https://github.com/ArturT))
- Add links to FAQ answers [\#34](https://github.com/KnapsackPro/knapsack-pro-jest/pull/34) ([ArturT](https://github.com/ArturT))
- Bump y18n from 3.2.1 to 3.2.2 [\#33](https://github.com/KnapsackPro/knapsack-pro-jest/pull/33) ([dependabot[bot]](https://github.com/apps/dependabot))

## [v5.1.1](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v5.1.1) (2021-01-07)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v5.1.0...v5.1.1)

**Merged pull requests:**

- Bump ini from 1.3.5 to 1.3.8 [\#30](https://github.com/KnapsackPro/knapsack-pro-jest/pull/30) ([dependabot[bot]](https://github.com/apps/dependabot))
- Update @knapsack-pro/core to 3.1.1 [\#29](https://github.com/KnapsackPro/knapsack-pro-jest/pull/29) ([ArturT](https://github.com/ArturT))
- Bump node-notifier from 8.0.0 to 8.0.1 [\#28](https://github.com/KnapsackPro/knapsack-pro-jest/pull/28) ([dependabot[bot]](https://github.com/apps/dependabot))
- Bump ini from 1.3.5 to 1.3.7 [\#27](https://github.com/KnapsackPro/knapsack-pro-jest/pull/27) ([dependabot[bot]](https://github.com/apps/dependabot))

## [v5.1.0](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v5.1.0) (2020-11-28)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v5.0.0...v5.1.0)

**Implemented enhancements:**

- Update @knapsack-pro/core 3.1.0 - Add support for an attempt to connect to existing Queue on API side to reduce slow requests number [\#26](https://github.com/KnapsackPro/knapsack-pro-jest/pull/26) ([ArturT](https://github.com/ArturT))

**Closed issues:**

- Recommend runInBand [\#24](https://github.com/KnapsackPro/knapsack-pro-jest/issues/24)

**Merged pull requests:**

- Recommend option --runInBand to run tests faster \(update installation steps\) [\#25](https://github.com/KnapsackPro/knapsack-pro-jest/pull/25) ([ArturT](https://github.com/ArturT))

## [v5.0.0](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v5.0.0) (2020-10-30)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v4.0.1...v5.0.0)

**Merged pull requests:**

- Default NODE_ENV to 'test' [\#23](https://github.com/KnapsackPro/knapsack-pro-jest/pull/23) ([haines](https://github.com/haines))

## [v4.0.1](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v4.0.1) (2020-09-18)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v4.0.0...v4.0.1)

**Merged pull requests:**

- Update @knapsack-pro/core 3.0.1 [\#22](https://github.com/KnapsackPro/knapsack-pro-jest/pull/22) ([ArturT](https://github.com/ArturT))

## [v4.0.0](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v4.0.0) (2020-08-26)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v3.0.0...v4.0.0)

**Implemented enhancements:**

- Add jest \>=22.0.0 \<27.0.0 to peerDependencies [\#21](https://github.com/KnapsackPro/knapsack-pro-jest/pull/21) ([ArturT](https://github.com/ArturT))

**Merged pull requests:**

- Update packages [\#20](https://github.com/KnapsackPro/knapsack-pro-jest/pull/20) ([ArturT](https://github.com/ArturT))
- Update formatting related configs \(prettier etc\) [\#19](https://github.com/KnapsackPro/knapsack-pro-jest/pull/19) ([ArturT](https://github.com/ArturT))
- Use @knapsack-pro/core 3.0.0 [\#18](https://github.com/KnapsackPro/knapsack-pro-jest/pull/18) ([ArturT](https://github.com/ArturT))
- Use Node 12.18.3 LTS in development and update README requirements [\#17](https://github.com/KnapsackPro/knapsack-pro-jest/pull/17) ([ArturT](https://github.com/ArturT))
- Bump lodash from 4.17.15 to 4.17.19 [\#16](https://github.com/KnapsackPro/knapsack-pro-jest/pull/16) ([dependabot[bot]](https://github.com/apps/dependabot))

## [v3.0.0](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v3.0.0) (2020-06-27)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v2.7.0...v3.0.0)

**Implemented enhancements:**

- \[breaking change\] Update to @knapsack-pro/core 2.0.0 - read PR description how to migrate for Github Actions [\#15](https://github.com/KnapsackPro/knapsack-pro-jest/pull/15) ([ArturT](https://github.com/ArturT))

**Closed issues:**

- Saving coverage data [\#12](https://github.com/KnapsackPro/knapsack-pro-jest/issues/12)

**Merged pull requests:**

- Bump minimist from 1.2.0 to 1.2.3 [\#14](https://github.com/KnapsackPro/knapsack-pro-jest/pull/14) ([dependabot[bot]](https://github.com/apps/dependabot))

## [v2.7.0](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v2.7.0) (2020-01-31)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v2.6.0...v2.7.0)

**Implemented enhancements:**

- Add KNAPSACK_PRO_COVERAGE_DIRECTORY to generate unique directory name with code coverage reports for each batch of tests fetched from Queue [\#13](https://github.com/KnapsackPro/knapsack-pro-jest/pull/13) ([ArturT](https://github.com/ArturT))

## [v2.6.0](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v2.6.0) (2019-11-22)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v2.5.0...v2.6.0)

**Implemented enhancements:**

- Run tests only when they are detected on the disk. Do not run tests when the test file pattern is invalid. Require to set KNAPSACK_PRO_TEST_FILE_PATTERN [\#11](https://github.com/KnapsackPro/knapsack-pro-jest/pull/11) ([ArturT](https://github.com/ArturT))

## [v2.5.0](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v2.5.0) (2019-10-25)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v2.4.0...v2.5.0)

**Implemented enhancements:**

- Add separate parameter for ignored file pattern [\#10](https://github.com/KnapsackPro/knapsack-pro-jest/pull/10) ([andrcuns](https://github.com/andrcuns))

## [v2.4.0](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v2.4.0) (2019-10-18)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v2.3.0...v2.4.0)

**Implemented enhancements:**

- Add support for Codefresh.io CI provider [\#9](https://github.com/KnapsackPro/knapsack-pro-jest/pull/9) ([ArturT](https://github.com/ArturT))

## [v2.3.0](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v2.3.0) (2019-09-15)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v2.2.1...v2.3.0)

**Implemented enhancements:**

- Update @knapsack-pro/core 1.5.0 to add support for GitHub Actions [\#8](https://github.com/KnapsackPro/knapsack-pro-jest/pull/8) ([ArturT](https://github.com/ArturT))

## [v2.2.1](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v2.2.1) (2019-09-04)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v2.2.0...v2.2.1)

**Fixed bugs:**

- Update @knapsack-pro/core 1.4.1 [\#7](https://github.com/KnapsackPro/knapsack-pro-jest/pull/7) ([ArturT](https://github.com/ArturT))

## [v2.2.0](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v2.2.0) (2019-08-23)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v2.1.0...v2.2.0)

**Implemented enhancements:**

- Add support for Jest CLI options [\#6](https://github.com/KnapsackPro/knapsack-pro-jest/pull/6) ([ArturT](https://github.com/ArturT))

## [v2.1.0](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v2.1.0) (2019-08-23)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v2.0.0...v2.1.0)

**Implemented enhancements:**

- Update @knapsack-pro/core 1.4.0 and update docs for Semaphore 2.0 [\#5](https://github.com/KnapsackPro/knapsack-pro-jest/pull/5) ([ArturT](https://github.com/ArturT))

## [v2.0.0](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v2.0.0) (2019-07-06)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v1.2.0...v2.0.0)

**Implemented enhancements:**

- Security update Jest dependency from ^23.6 to ^24.8 [\#4](https://github.com/KnapsackPro/knapsack-pro-jest/pull/4) ([ArturT](https://github.com/ArturT))

**Fixed bugs:**

- Update @knapsack-pro/core 1.3.1 [\#3](https://github.com/KnapsackPro/knapsack-pro-jest/pull/3) ([ArturT](https://github.com/ArturT))

## [v1.2.0](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v1.2.0) (2019-04-14)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v1.1.0...v1.2.0)

**Implemented enhancements:**

- Reduce data transfer and speed up usage of Knapsack Pro API for Queue Mode [\#2](https://github.com/KnapsackPro/knapsack-pro-jest/pull/2) ([ArturT](https://github.com/ArturT))

## [v1.1.0](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v1.1.0) (2019-03-15)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v1.0.0...v1.1.0)

**Implemented enhancements:**

- Add support for Semaphore CI 2.0 [\#1](https://github.com/KnapsackPro/knapsack-pro-jest/pull/1) ([ArturT](https://github.com/ArturT))

## [v1.0.0](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v1.0.0) (2019-01-10)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/v0.1.0...v1.0.0)

## [v0.1.0](https://github.com/KnapsackPro/knapsack-pro-jest/tree/v0.1.0) (2019-01-06)

[Full Changelog](https://github.com/KnapsackPro/knapsack-pro-jest/compare/2b61b43cfe89059e8ac93eaebffc7918989c09af...v0.1.0)
