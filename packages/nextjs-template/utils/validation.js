import fs from "fs-extra";
import path from "path";
import { parse, treeMenuSchema } from "@dendronhq/common-all";
import { env } from "../env/server.js";

const dataDir = env.DATA_DIR
if (!dataDir) {
  throw new Error("DATA_DIR not set");
}

// check if `tree.json` is formated correctly
const treePath = path.join(dataDir, "tree.json");
if (fs.existsSync(treePath)) {
  const treeInput = fs.readJSONSync(treePath);
  const treeMenuResp = parse(treeMenuSchema, treeInput);
  if (treeMenuResp.error) {
    throw new Error(
      "The version of `dendron-cli` you have is out of date and not compatible with the latest nextjs-template. Please upgrade you `dendron-cli` by running `npm install @dendron-cli@latest` in the root of your workspace (where your dendron.yml file is located)."
    );
  }
}
