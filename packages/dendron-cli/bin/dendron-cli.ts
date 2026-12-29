#!/usr/bin/env node

import { env } from "@dendronhq/common-all";
import _ from "lodash";
import yargs from "yargs";
import { PublishCLICommand } from "../src/commands/index.js";
import { DevCLICommand } from "../src/commands/devCLICommand.js";
import { DoctorCLICommand } from "../src/commands/doctor.js";
import { ExportPodCLICommand } from "../src/commands/exportPod.js";
import { ExportPodV2CLICommand } from "../src/commands/exportPodV2.js";
import { ImportPodCLICommand } from "../src/commands/importPod.js";
import { LaunchEngineServerCommand } from "../src/commands/launchEngineServer.js";
import { NoteCLICommand } from "../src/commands/notes.js";
import { PublishPodCLICommand } from "../src/commands/publishPod.js";
import { SeedCLICommand } from "../src/commands/seedCLICommand.js";
import { VaultCLICommand } from "../src/commands/vaultCLICommand.js";
import { WorkspaceCLICommand } from "../src/commands/workspaceCLICommand.js";
import { VisualizeCLICommand } from "../src/commands/visualizeCLICommand.js";
import { LanguageServerCLICommand } from "../src/commands/languageServer.js";
// import { WorkspaceCLICommand } from "../src/commands/workspace";

if (_.isUndefined(env("LOG_LEVEL", { shouldThrow: false }))) {
  process.env.LOG_LEVEL = "error";
}
if (process.argv[2] === "lsp") {
  process.env.LOG_LEVEL = "silent";
}

const buildYargs = yargs;

new ExportPodCLICommand().buildCmd(buildYargs);
new LaunchEngineServerCommand().buildCmd(buildYargs);
new ImportPodCLICommand().buildCmd(buildYargs);
new PublishPodCLICommand().buildCmd(buildYargs);
new DoctorCLICommand().buildCmd(buildYargs);
new NoteCLICommand().buildCmd(buildYargs);
new VaultCLICommand().buildCmd(buildYargs);
new WorkspaceCLICommand().buildCmd(buildYargs);
new SeedCLICommand().buildCmd(buildYargs);
new DevCLICommand().buildCmd(buildYargs);
new PublishCLICommand().buildCmd(buildYargs);
new ExportPodV2CLICommand().buildCmd(buildYargs);
new VisualizeCLICommand().buildCmd(buildYargs);
new LanguageServerCLICommand().buildCmd(buildYargs);

buildYargs.strictCommands().demandCommand(1).help().argv;
