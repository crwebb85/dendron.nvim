import type { DEngine } from "./typesv2.js";

/**
 * Subset of DEngine capabilities designed to support Dendron as a Web Extension
 */
export type ReducedDEngine = Pick<
  DEngine,
  | "wsRoot"
  | "getNote"
  | "getNoteMeta"
  | "bulkGetNotes"
  | "bulkGetNotesMeta"
  | "findNotes"
  | "findNotesMeta"
  | "deleteNote"
  | "bulkWriteNotes"
  | "writeNote"
  | "renameNote"
  | "queryNotes"
>;
