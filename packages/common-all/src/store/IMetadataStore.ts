import type { NotePropsMeta } from "../types/index.js";
import type { IDataStore } from "./IDataStore.js";

export type INoteMetadataStore = IDataStore<string, NotePropsMeta>;
