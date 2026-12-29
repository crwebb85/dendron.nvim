import {
  type DendronCommandConfig,
  genDefaultCommandConfig,
} from "./commands/commands.js";
import {
  type DendronWorkspaceConfig,
  genDefaultWorkspaceConfig,
} from "./workspace/DendronWorkspaceConfig.js";
import {
  type DendronPreviewConfig,
  genDefaultPreviewConfig,
} from "./preview/preview.js";
import {
  type DendronPublishingConfig,
  genDefaultPublishingConfig,
} from "./publishing/publishing.js";
import { type DendronGlobalConfig } from "./global/global.js";
import {
  type DendronDevConfig,
  genDefaultDevConfig,
} from "./dev/DendronDevConfig.js";

/**
 * DendronConfig
 * This is the top level config that will hold everything.
 */
export type DendronConfig = {
  version: number;
  global?: DendronGlobalConfig;
  commands: DendronCommandConfig;
  workspace: DendronWorkspaceConfig;
  preview: DendronPreviewConfig;
  publishing: DendronPublishingConfig;
  dev?: DendronDevConfig;
};

export type TopLevelDendronConfig = keyof DendronConfig;

/**
 * Generates a default DendronConfig using
 * respective default config generators of each sub config groups.
 * @returns DendronConfig
 */
export function genDefaultDendronConfig(): DendronConfig {
  return {
    version: 5,
    commands: genDefaultCommandConfig(),
    workspace: genDefaultWorkspaceConfig(),
    preview: genDefaultPreviewConfig(),
    publishing: genDefaultPublishingConfig(),
    dev: genDefaultDevConfig(),
  };
}
