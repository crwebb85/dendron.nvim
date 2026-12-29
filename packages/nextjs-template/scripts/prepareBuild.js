import fs from "fs-extra";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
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
