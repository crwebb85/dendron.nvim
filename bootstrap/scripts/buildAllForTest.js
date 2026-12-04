/* eslint-disable no-console */

/**
 * Compiles all code for Dendron Plugin
 */

const execa = require("execa");

const $ = (cmd) => {
  console.log(`$ ${cmd}`);
  return execa.commandSync(cmd, { stdout: process.stdout, buffer: false });
};

const TEST_NEXT_TEMPLATE = process.env.TEST_NEXT_TEMPLATE;

console.log("build all...");
$(`npm run buildCI --workspace=@dendronhq/common-all`);
$(
  `npm run build --workspace=@dendronhq/unified --workspace=@dendronhq/common-server`
);
$(`npm run buildCI --workspace=@dendronhq/dendron-viz`);
$(`npm run buildCI --workspace=@dendronhq/engine-server`);
$(`npm run buildCI --workspace=@dendronhq/pods-core`);
if (TEST_NEXT_TEMPLATE) {
  $(
    `npm run buildCI --workspace=@dendronhq/common-test-utils --workspace=@dendronhq/api-server --workspace=@dendronhq/common-assets`
  );
} else {
  $(
    `npm run buildCI --workspace=@dendronhq/common-test-utils --workspace=@dendronhq/api-server`
  );
}
$(
  `npm run buildCI --workspace=@dendronhq/common-frontend --workspace=@dendronhq/dendron-cli`
);

$(`npm run buildCI --workspace=@dendronhq/engine-test-utils`);

$(`npm run buildCI --workspace=@dendronhq/plugin-core`);

if (TEST_NEXT_TEMPLATE) {
  $(`npm run build --workspace=@dendronhq/dendron-plugin-views`);
  $(`npm run dendron -- dev sync_assets --fast`);
}
console.log("done");
