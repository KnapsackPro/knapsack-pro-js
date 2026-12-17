const path = require("node:path");
const getReleasePlan = require("@changesets/get-release-plan").default;
const writeChangeset = require("@changesets/write").default;

const root = path.resolve(__dirname, "..");
const adapters = ["bun", "cypress", "jest", "node", "playwright", "vitest"];
const bumpLevels = ["none", "patch", "minor", "major"];

async function addCoreAdapterChangeset() {
  const { releases } = await getReleasePlan(root);
  const plannedBumps = new Map(releases.map(({ name, type }) => [name, type]));
  const coreBump = plannedBumps.get("@knapsack-pro/core") ?? "none";

  if (coreBump === "none") return;

  const adapterReleases = [];
  for (const adapter of adapters) {
    const { name, version } = require(
      path.join(root, "packages", adapter, "package.json"),
    );
    const requiredBump =
      coreBump === "major" && version.startsWith("0.") ? "minor" : coreBump;
    const plannedBump = plannedBumps.get(name) ?? "none";

    if (bumpLevels.indexOf(plannedBump) < bumpLevels.indexOf(requiredBump)) {
      adapterReleases.push({ name, type: requiredBump });
    }
  }

  if (adapterReleases.length === 0) return;

  await writeChangeset(
    {
      releases: adapterReleases,
      summary: "Update the dependency on `@knapsack-pro/core`.",
    },
    root,
  );
}

addCoreAdapterChangeset().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
