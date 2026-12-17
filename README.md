# Knapsack Pro JS

<p align="center">
  <a href="https://knapsackpro.com?utm_source=github&utm_medium=readme&utm_campaign=knapsack-pro-js&utm_content=hero_logo">
    <img alt="Knapsack Pro" src="./.github/assets/knapsack.png" width="300" height="300" style="max-width: 100%;" />
  </a>
</p>

<h3 align="center">Speed up your tests</h3>
<p align="center">Run your 1-hour test suite in 2 minutes with optimal parallelisation on your existing CI infrastructure</p>

---

<div align="center">
  <a href="https://circleci.com/gh/KnapsackPro/knapsack-pro-js">
    <img alt="Circle CI" src="https://circleci.com/gh/KnapsackPro/knapsack-pro-js.svg?style=svg" />
  </a>
</div>

<br />
<br />

Knapsack Pro wraps your [current test runner(s)](https://docs.knapsackpro.com/) and works with your existing CI infrastructure to parallelize tests optimally:

- Dynamically splits your tests based on up-to-date test execution data
- Is designed from the ground up for CI and supports all of them
- Tracks your CI builds to detect bottlenecks
- Does not have access to your source code and collects minimal test data
- Enables you to export historical metrics about your CI builds
- Replaces local dependencies like Redis with an API and runs your tests regardless of network problems

## Installation

See the [docs](https://docs.knapsackpro.com/) to get started:

<div align="center">
  <a href="https://docs.knapsackpro.com/">
    <img alt="Install button" src="./.github/assets/install-button.png" width="116" height="50" />
  </a>
</div>

## Contributing

### Requirements

```
>= Node v20.19.5
```

You can use [NVM](https://github.com/nvm-sh/nvm) to manage Node versions in development.

### Setup

```bash
npm install
npm run build
# Need a second install to run:
#   - npx @knapsack-pro/jest
#   - npx @knapsack-pro/vitest
#   - npx @knapsack-pro/node
#   - npx @knapsack-pro/bun
#   - npx @knapsack-pro/cypress
#   - npx @knapsack-pro/playwright
# See https://github.com/npm/cli/issues/4591#issuecomment-1111557730
npm install
```

### Testing

Run `npm run` to see what test scripts are available.

You can find more example scripts in the nested `packages/`.

### IDE (VSCode)

Install the following plugins:

- [Prettier - Code formatter](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode)
- [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint)
- [EditorConfig for VS Code](https://marketplace.visualstudio.com/items?itemName=EditorConfig.EditorConfig)

In `File > Preferences > Settings > Text Editor > Formatting`, enable the `Format On Save` checkbox.

### Publishing

For each PR with a publishable change, run `npm run changeset`. Select the packages affected by the change, choose their version bumps, and commit the generated Markdown file with the PR.

For nvim:

```sh
LAUNCH_EDITOR=scripts/nvim.sh npm run changeset
```

Run `npm run release:version` to apply pending changesets and update package versions, changelogs, dependency ranges, and the lockfile. Core patch and minor bumps cascade to all six adapters at the same level. A core major gives adapters on `0.x` a minor bump and adapters on `1.x` or higher a major bump. Any larger bump requested by an adapter's own changeset still applies.

Review and commit the generated release changes. Check the `files` array in each releasing package if it has new files to include.

```bash
git push origin main
```

Build and publish each releasing package from its workspace, starting with `core` when it is included. Sign in to npm if needed.

```bash
npm adduser # sign in to npm

for package in core jest cypress vitest playwright node bun; do
    (
        cd "packages/$package" &&
        npm run build &&
        npm publish
    )
done
```

Remember to update `TestSuiteClientVersionChecker` for the Knapsack Pro API repository.

## Packages

Read the READMEs inside the nested `packages/`:

- [core](https://github.com/KnapsackPro/knapsack-pro-js/tree/main/packages/core)
- [jest](https://github.com/KnapsackPro/knapsack-pro-js/tree/main/packages/jest)
- [vitest](https://github.com/KnapsackPro/knapsack-pro-js/tree/main/packages/vitest)
- [node](https://github.com/KnapsackPro/knapsack-pro-js/tree/main/packages/node)
- [bun](https://github.com/KnapsackPro/knapsack-pro-js/tree/main/packages/bun)
- [cypress](https://github.com/KnapsackPro/knapsack-pro-js/tree/main/packages/cypress)
- [playwright](https://github.com/KnapsackPro/knapsack-pro-js/tree/main/packages/playwright)
- [jest-example-test-suite](https://github.com/KnapsackPro/knapsack-pro-js/tree/main/packages/jest-example-test-suite)
- [vitest-example-test-suite](https://github.com/KnapsackPro/knapsack-pro-js/tree/main/packages/vitest-example-test-suite)
- [node-example-test-suite](https://github.com/KnapsackPro/knapsack-pro-js/tree/main/packages/node-example-test-suite)
- [bun-example-test-suite](https://github.com/KnapsackPro/knapsack-pro-js/tree/main/packages/bun-example-test-suite)
- [cypress-example-test-suite](https://github.com/KnapsackPro/knapsack-pro-js/tree/main/packages/cypress-example-test-suite)
- [playwright-example-test-suite](https://github.com/KnapsackPro/knapsack-pro-js/tree/main/packages/playwright-example-test-suite)
- [create-react-app-example](https://github.com/KnapsackPro/knapsack-pro-js/tree/main/packages/create-react-app-example)

## Legacy Repositories

Before merging the Knapsack Pro packages into this monorepo, each one was hosted in a separate repository:

- [core](https://github.com/KnapsackPro/knapsack-pro-core-js)
- [jest](https://github.com/KnapsackPro/knapsack-pro-jest)
- [cypress](https://github.com/KnapsackPro/knapsack-pro-cypress)
- [jest-example-test-suite](https://github.com/KnapsackPro/jest-example-test-suite)
- [cypress-example-test-suite](https://github.com/KnapsackPro/cypress-example-test-suite)
