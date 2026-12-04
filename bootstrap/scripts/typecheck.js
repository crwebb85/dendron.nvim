const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "../..");
const rootPackage = require(path.join(root, "package.json"));
const tsc = require.resolve("typescript/bin/tsc", { paths: [root] });
const ignored = new Set([
  "@dendronhq/common-assets",
  "@dendronhq/dendron-plugin-views",
]);

for (const workspace of rootPackage.workspaces) {
  const packagePath = path.join(root, workspace);
  const packageJsonPath = path.join(packagePath, "package.json");
  if (!fs.existsSync(packageJsonPath)) {
    continue;
  }
  const { name } = require(packageJsonPath);
  if (ignored.has(name)) {
    continue;
  }
  console.log(`Typechecking ${name}`);
  execFileSync(
    process.execPath,
    [tsc, "-p", "tsconfig.build.json", "--noEmit"],
    { cwd: packagePath, stdio: "inherit" }
  );
}
