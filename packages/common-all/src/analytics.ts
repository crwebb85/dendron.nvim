// For all new additions to the telemetry events, follow UpperCamelCasing and
// use noun+verb for the event name.

export type RefactoringCommandUsedPayload = {
  command: string;
  numVaults: number;
  traits: string[];
  numChildren: number;
  numLinks: number;
  numChars: number;
  noteDepth: number;
};

export enum ContextualUIEvents {
  ContextualUIRename = "ContextualUI_Rename",
  ContextualUICreateNewFile = "ContextualUI_CreateNewFile",
  ContextualUIDelete = "ContextualUI_Delete",
  ContextualUICodeAction = "ContextualUI_CodeAction",
}
