import * as vscode from "vscode";
import { Logger } from "./logger.js";
import { DWorkspace } from "./workspacev2.js";
import { activate as _activate, deactivate as _deactivate } from "./_extension.js";

export function activate(context: vscode.ExtensionContext) {
  Logger.configure(context, "debug");
  _activate(context);
  return {
    DWorkspace,
    Logger,
  };
}

export function deactivate() {
  _deactivate();
}
