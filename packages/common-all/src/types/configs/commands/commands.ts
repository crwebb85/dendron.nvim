import { type CopyNoteLinkConfig, genDefaultCopyNoteLinkConfig } from "./index.js";
import {
  genDefaultInsertNoteIndexConfig,
  type InsertNoteIndexConfig,
} from "./insertNoteIndex.js";
import {
  genDefaultInsertNoteLinkConfig,
  type InsertNoteLinkConfig,
} from "./insertNoteLink.js";
import { genDefaultLookupConfig, type LookupConfig } from "./lookup.js";
import {
  genDefaultRandomNoteConfig,
  type RandomNoteConfig,
} from "./randomNote.js";

/**
 * Namespace for all command related configurations
 */
export type DendronCommandConfig = {
  lookup: LookupConfig;
  randomNote: RandomNoteConfig;
  insertNoteLink: InsertNoteLinkConfig;
  insertNoteIndex: InsertNoteIndexConfig;
  copyNoteLink: CopyNoteLinkConfig;
  /**
   * Default template hiearchy used when running commands like `Apply template`
   */
  templateHierarchy?: string;
};

/**
 * Generates default {@link DendronCommandConfig} using
 * respective default config generators that each command config implements.
 * @returns DendronCommandConfig
 */
export function genDefaultCommandConfig(): DendronCommandConfig {
  return {
    lookup: genDefaultLookupConfig(),
    randomNote: genDefaultRandomNoteConfig(),
    insertNoteLink: genDefaultInsertNoteLinkConfig(),
    insertNoteIndex: genDefaultInsertNoteIndexConfig(),
    copyNoteLink: genDefaultCopyNoteLinkConfig(),
    templateHierarchy: "template",
  };
}
