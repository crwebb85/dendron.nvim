import type { DendronConfigEntryCollection } from "../../types/configs/base.js";
import type { DendronConfig } from "../../types/configs/dendronConfig.js";
import { GLOBAL } from "./global.js";
import { COMMANDS } from "./commands.js";
import { WORKSPACE } from "./workspace.js";
import { PREVIEW } from "./preview.js";
import { PUBLISHING } from "./publishing.js";
import { DEV } from "./dev.js";

export const DENDRON_CONFIG: DendronConfigEntryCollection<DendronConfig> = {
  version: {
    label: "Version",
    desc: "Version number for configuration. Automatically set up by plugin during migration.",
  },
  global: GLOBAL,
  commands: COMMANDS,
  workspace: WORKSPACE,
  preview: PREVIEW,
  publishing: PUBLISHING,
  dev: DEV,
};
