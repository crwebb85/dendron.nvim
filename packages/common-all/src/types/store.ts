import type { NoteProps, NotePropsMeta } from "./foundation.js";
import type { SchemaModuleProps } from "./typesv2.js";

// Types used on the store layer

export type WriteNoteOpts<K> = {
  key: K;
  note: NoteProps;
};

export type WriteNoteMetaOpts<K> = {
  key: K;
  noteMeta: NotePropsMeta;
};

export type WriteSchemaOpts<K> = {
  key: K;
  schema: SchemaModuleProps;
};
