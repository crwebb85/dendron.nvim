export * from "./compat.js";
export * from "./foundation.js";
export * from "./hooks.js";
export * from "./noteTrait.js";
export * from "./seed.js";
export * from "./typesv2.js";
export * from "./DWorkspaceV2.js";
export * from "./seed.js";
export * from "./compat.js";
export * from "./editor.js";
export * from "./lookup.js";
export * from "./unified.js";
export * from "./events.js";
export * from "./cacheData.js";
export * from "./errorTypes.js";
export * from "./store.js";
export * from "./ReducedDEngine.js";
export * from "./DVault.js";
export * from "./DWorkspace.js";
export * from "./FindNoteOpts.js";
export * from "./SeedEntry.js";
export * from "./configs/index.js";

export type Stage = "dev" | "prod" | "test";

export type DEngineMode = "exact" | "fuzzy";

export type DendronSiteFM = {
  published?: boolean;
  noindex?: boolean;
  /**
   * Specify canonical url for content
   */
  canonicalUrl?: string;
  nav_order?: number;
  nav_exclude?: boolean;
  /**
   * Should exclude children from nav
   */
  nav_exclude_children?: boolean;
  permalink?: string;
  /**
   * If collection, don't show in nav
   * and have custom sorting rules
   */
  has_collection?: boolean;
  /**
   * Default: created
   */
  sort_by?: "created" | "title";
  sort_order?: "reverse" | "normal";
  skipLevels?: number;
};

export enum DendronUserSpecial {
  "everyone" = "everyone",
  "anonymous" = "anonymous",
}
