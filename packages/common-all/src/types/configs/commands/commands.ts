import { type CopyNoteLinkConfig, genDefaultCopyNoteLinkConfig } from ".";
import {
  genDefaultInsertNoteIndexConfig,
  type InsertNoteIndexConfig,
} from "./insertNoteIndex";
import {
  genDefaultInsertNoteLinkConfig,
  type InsertNoteLinkConfig,
} from "./insertNoteLink";
import { genDefaultLookupConfig, type LookupConfig } from "./lookup";
import {
  genDefaultRandomNoteConfig,
  type RandomNoteConfig,
} from "./randomNote";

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
