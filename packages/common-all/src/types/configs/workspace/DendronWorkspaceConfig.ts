import { genDefaultJournalConfig, type JournalConfig } from "./journal.js";
import { genDefaultScratchConfig, type ScratchConfig } from "./scratch.js";
import { genDefaultGraphConfig, type DendronGraphConfig } from "./graph.js";
import type { SeedSite } from "../../seed.js";
import type { DHookDict } from "../../hooks.js";
import { type VaultSyncMode, VaultSyncModeEnum } from "../base.js";
import { genDefaultTaskConfig, type TaskConfig } from "./task.js";
import type { DVault } from "../../DVault.js";
import type { DendronWorkspaceEntry } from "../../DendronWorkspaceEntry.js";

/**
 * Namespace for configurations that affect the workspace
 */
export type DendronWorkspaceConfig = {
  // general
  dendronVersion?: string;
  workspaces?: { [key: string]: DendronWorkspaceEntry | undefined };
  seeds?: { [key: string]: DendronSeedEntry | undefined };
  vaults: DVault[];
  hooks?: DHookDict;
  // features
  journal: JournalConfig;
  scratch: ScratchConfig;
  task: TaskConfig;
  graph: DendronGraphConfig;
  enableAutoCreateOnDefinition: boolean;
  enableXVaultWikiLink: boolean;
  enableRemoteVaultInit: boolean;
  workspaceVaultSyncMode: VaultSyncMode;
  enableAutoFoldFrontmatter: boolean;
  enableUserTags: boolean;
  enableHashTags: boolean;
  enableFullHierarchyNoteTitle: boolean;
  // performance related
  maxPreviewsCached: number;
  maxNoteLength: number;
  enableEditorDecorations: boolean;
  //
  feedback?: boolean;
  apiEndpoint?: string;
  metadataStore?: "sqlite" | "json";
  enablePersistentHistory?: boolean;
  mainVault?: string;
  enablePerfMode?: boolean;
};

export type DendronSeedEntry = {
  branch?: string;
  site?: SeedSite;
};

/**
 * Generates default {@link DendronWorkspaceConfig}
 * @returns DendronWorkspaceConfig
 */
export function genDefaultWorkspaceConfig(): DendronWorkspaceConfig {
  return {
    vaults: [],
    journal: genDefaultJournalConfig(),
    scratch: genDefaultScratchConfig(),
    task: genDefaultTaskConfig(),
    graph: genDefaultGraphConfig(),
    enableAutoCreateOnDefinition: false,
    enableXVaultWikiLink: false,
    enableRemoteVaultInit: true,
    enableUserTags: true,
    enableHashTags: true,
    workspaceVaultSyncMode: VaultSyncModeEnum.noCommit,
    enableAutoFoldFrontmatter: false,
    enableEditorDecorations: true,
    maxPreviewsCached: 10,
    maxNoteLength: 204800,
    enableFullHierarchyNoteTitle: false,
    enablePersistentHistory: false,
  };
}
