import type { SeedSite } from "./seed.js";

export type SeedEntry = {
  /**
   * Specific branch to pull from
   */
  branch?: string;
  /**
   * When in this seed, what url to use
   */
  site?: SeedSite;
};
