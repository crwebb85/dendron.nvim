const fs = require("fs");
const _ = require("lodash");

const DEPENDENCIES = {
  CLIENT_WEB: "@dendronhq/web-client",
  CLIENT_ELECTRON: "@dendronhq/electron-client",
  COMMON_ALL: "@dendronhq/common-all",
  COMMON_CLIENT: "@dendronhq/common-client",
  COMMON_SERVER: "@dendronhq/common-server",
  ENGINE_SERVER: "@dendronhq/engine-server",
  PLUGIN_CORE: "@dendronhq/plugin-core",
};

const frontCommonDeps = [DEPENDENCIES.COMMON_ALL];
const electronClientDeps = [
  DEPENDENCIES.CLIENT_ELECTRON,
  DEPENDENCIES.COMMON_CLIENT,
];
const webClientDeps = [
  DEPENDENCIES.CLIENT_WEB,
  DEPENDENCIES.COMMON_ALL,
  DEPENDENCIES.COMMON_CLIENT,
];

const codePluginDeps = [
  DEPENDENCIES.COMMON_ALL,
  DEPENDENCIES.COMMON_SERVER,
  DEPENDENCIES.ENGINE_SERVER,
  DEPENDENCIES.PLUGIN_CORE,
];

const packages = {
  "electron-client": electronClientDeps,
  "web-client": webClientDeps,
  "code-plugin": codePluginDeps,
};

function generateFrontCommonScripts() {
  const scope = frontCommonDeps.join(" --scope ");
  const group = "front-common";
  generateBootstrapScript({ scope, group });
  //generateBuildScript({ scope, group, standalone });
}

function generateClientScripts() {
  _.each(packages, (deps, pkg) => {
    const scope = deps.join(" --scope ");
    const group = pkg;
    generateBootstrapScript({ scope, group });
    generateBuildScript({ scope, group });
    generateWatchScript({ scope, group });
  });
}

// --- Lib

// --- Main
async function main() {
  // generateBackendScripts();
  // generateScraperScripts();
  // generateBackendFrontendScripts();
  // generateFrontendScripts();
  generateFrontCommonScripts();
  generateClientScripts();
  console.log("done");
}

main();

// === Rest

function generateBootstrapScript({ group }) {
  const script = `
#!/usr/bin/env sh

npm install
`;
  writeScript(`./scripts/bootstrap-${group}.sh`, script);
}

function generateBuildScript({ scope, group, standalone }) {
  const workspaceArgs = scope
    .split(" --scope ")
    .map((name) => `--workspace=${name}`)
    .join(" ");
  const standaloneArgs = standalone
    ? standalone
        .split(" --scope ")
        .map((name) => `--workspace=${name}`)
        .join(" ")
    : undefined;

  const script = `
#!/usr/bin/env sh

${standaloneArgs ? `npm run build ${standaloneArgs}\n` : ""}
npm run build ${workspaceArgs}
`;
  writeScript(`./scripts/build-${group}.sh`, script);
}

function generateWatchScript({ scope, group }) {
  const workspaceArgs = scope
    .split(" --scope ")
    .map((name) => `--workspace=${name}`)
    .join(" ");
  const script = `
#!/usr/bin/env sh
npm run watch ${workspaceArgs}
  `;
  writeScript(`./scripts/watch-${group}.sh`, script);
}

function writeScript(scriptPath, script) {
  console.log(script);
  fs.writeFileSync(scriptPath, script, "utf8");
  fs.chmodSync(scriptPath, "700");
}
