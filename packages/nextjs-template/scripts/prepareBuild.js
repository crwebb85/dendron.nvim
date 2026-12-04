const fs = require("fs-extra");
const path = require("path");

const templateRoot = path.resolve(__dirname, "..");
const commonAssetsRoot = path.resolve(templateRoot, "..", "common-assets");

const templatePublic = path.join(templateRoot, "public");
const templateAssets = path.join(templatePublic, "assets-dendron");

fs.ensureDirSync(templateAssets);
fs.emptyDirSync(templateAssets);
fs.copySync(path.join(commonAssetsRoot, "build", "assets"), templateAssets);
fs.copySync(path.join(commonAssetsRoot, "build", "top"), templatePublic);
fs.copySync(
  path.join(commonAssetsRoot, "styles", "scss"),
  path.join(templateRoot, "styles", "scss"),
);
