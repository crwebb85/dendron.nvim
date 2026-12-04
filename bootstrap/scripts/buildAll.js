/* eslint-disable no-console */

/**
 * Compiles all code for Dendron Plugin
 */

const execa = require("execa");

const $ = (cmd) => {
  console.log(`$ ${cmd}`);
  return execa.commandSync(cmd, { stdout: process.stdout, buffer: false });
};

console.log("building all...");
$(`npm run build --workspace=@dendronhq/common-all`);
$(
  `npm run build --workspace=@dendronhq/unified --workspace=@dendronhq/common-server`
);
$(`npm run build --workspace=@dendronhq/dendron-viz`);
$(`npm run build --workspace=@dendronhq/engine-server`);
$(`npm run build --workspace=@dendronhq/pods-core`);
$(
  `npm run build --workspace=@dendronhq/common-test-utils --workspace=@dendronhq/api-server --workspace=@dendronhq/common-assets`
);
$(
  `npm run build --workspace=@dendronhq/common-frontend --workspace=@dendronhq/dendron-cli`
);
$(`npm run build --workspace=@dendronhq/engine-test-utils`);
$(`npm run build --workspace=@dendronhq/dendron-plugin-views`);
$(`npm run build --workspace=@dendronhq/plugin-core`);
$(`npm run dendron -- dev sync_assets --fast`);
console.log("done");
