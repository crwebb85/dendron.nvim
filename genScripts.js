/* eslint-disable no-console */
/* eslint-disable no-use-before-define */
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

const backendDependencies = [
  DEPENDENCIES.COMMON_TEST_UTILS,
  DEPENDENCIES.SERVER_API,
  DEPENDENCIES.COMMON_ALL,
  DEPENDENCIES.HTTP_AWS_ES,
  DEPENDENCIES.SCRAPER_COMMON,
  DEPENDENCIES.CDK_CONSTANTS,
];

const backendDependenciesv2 = [
  { name: DEPENDENCIES.COMMON_ALL, phase: 0 },
  { name: DEPENDENCIES.CDK_CONSTANTS, phase: 0 },
  { name: DEPENDENCIES.HTTP_AWS_ES, phase: 0 },
  { name: DEPENDENCIES.SCRAPER_COMMON, phase: 1 },
  { name: DEPENDENCIES.COMMON_TEST_UTILS, phase: 2, dev: true },
  { name: DEPENDENCIES.SERVER_API, phase: 2 },
];

const scraperDependencies = [
  DEPENDENCIES.COMMON_TEST_UTILS,
  DEPENDENCIES.SCRAPERS,
  DEPENDENCIES.COMMON_ALL,
  DEPENDENCIES.HTTP_AWS_ES,
  DEPENDENCIES.CDK_CONSTANTS,
];

const frontendDependencies = [
  DEPENDENCIES.CLIENT_WEB,
  DEPENDENCIES.REACT_AUTOSUGGEST,
  DEPENDENCIES.HTTP_AWS_ES,
  DEPENDENCIES.COMMON_ALL,
];

const frontendStandaloneDependencies = [
  DEPENDENCIES.HTTP_AWS_ES,
  DEPENDENCIES.COMMON_ALL,
];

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

function generateScript({
  prefix,
  suffix,
  scope,
  ignorePhase,
  appendPast,
  skipDev,
}) {
  const lines = [];
  suffix = suffix || "";
  let lvl = 0;
  if (skipDev) {
    scope = _.reject(scope, { dev: true });
  }
  const left = [...scope];
  let pushed = [];
  if (ignorePhase) {
    lines.push(scope);
  } else {
    while (!_.isEmpty(left)) {
      const current = _.remove(left, { phase: lvl });
      pushed = pushed.concat(current);
      lvl += 1;
      if (appendPast) {
        lines.push(current.concat(pushed));
      } else {
        lines.push(current);
      }
      // _.remove(left, ent => current.includes(ent));
    }
  }
  console.log(lines);
  const scripts = `
#!/usr/bin/env sh
${lines
  .map(
    // eslint-disable-next-line prefer-template
    (l) =>
      prefix +
      l.map((ent) => ent.name).join(" --workspace=") +
      ` ${suffix}`
  )
  .join("\n")}
`;
  return scripts;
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

// === Main

function generateScraperScripts() {
  const scope = scraperDependencies.join(" --scope ");
  const group = "scraper";
  const workspaceArgs = scope
    .split(" --scope ")
    .map((name) => `--workspace=${name}`)
    .join(" ");
  const bootstrapScript = `
#!/usr/bin/env sh

# need to use production version, otherwise file size exceeds zip limit of lambda
npm install ${workspaceArgs} --omit=dev
`;
  writeScript(`./scripts/bootstrap-${group}.sh`, bootstrapScript);

  const buildScript = `
#!/usr/bin/env sh

npm run build ${workspaceArgs}
`;
  writeScript(`./scripts/build-${group}.sh`, buildScript);

  const watchScript = `
#!/usr/bin/env sh
npm run watch ${workspaceArgs}`;

  writeScript(`./scripts/watch-${group}.sh`, watchScript);
}

function generateBackendFrontendScripts() {
  const scope = backendDependencies
    .concat(frontendDependencies)
    .join(" --scope ");
  const group = "front_back";
  generateBootstrapScript({ scope, group });
  generateBuildScript({ scope, group });
  generateWatchScript({ scope, group });
}

function generateFrontendScripts() {
  const scope = frontendDependencies.join(" --scope ");
  const standalone = frontendStandaloneDependencies.join(" --scope ");
  const group = "frontend";
  generateBootstrapScript({ scope, group });
  generateBuildScript({ scope, group, standalone });
}

function generateBackendScripts() {
  let prefix;
  const scope = backendDependencies.join(" --scope ");

  // bootstrap prod
  prefix = "npm install --workspace=";
  const bootstrapScriptProd = generateScript({
    prefix,
    suffix: " --omit=dev",
    scope: backendDependenciesv2,
    ignorePhase: true,
    appendPast: false,
  });
  writeScript("./scripts/bootstrap-backend-prod.sh", bootstrapScriptProd);

  // bootstrap init
  prefix = "npm install --workspace=";
  const bootstrapScript = generateScript({
    prefix,
    scope: backendDependenciesv2,
    ignorePhase: false,
    appendPast: true,
  });
  writeScript("./scripts/bootstrap-backend.sh", bootstrapScript);

  // build dev
  prefix = "npm run build --workspace=";
  const buildBackendScript = generateScript({
    prefix,
    scope: backendDependenciesv2,
    ignorePhase: false,
  });
  writeScript("./scripts/build-backend.sh", buildBackendScript);

  // watch script
  prefix = "npm run watch --workspace=";
  const watchBackendScript = generateScript({
    prefix,
    scope: backendDependenciesv2,
    ignorePhase: false,
  });
  writeScript("./scripts/watch-backend.sh", watchBackendScript);
}
