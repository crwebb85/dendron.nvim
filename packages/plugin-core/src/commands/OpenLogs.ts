import { Uri, window, workspace } from "vscode";
import { DENDRON_COMMANDS } from "../constants.js";
import { Logger } from "../logger.js";
import { BasicCommand } from "./base.js";

const L = Logger;

type OpenLogsCommandOpts = {};

export class OpenLogsCommand extends BasicCommand<OpenLogsCommandOpts, void> {
  key = DENDRON_COMMANDS.OPEN_LOGS.key;
  async execute(opts?: OpenLogsCommandOpts) {
    const ctx = "execute";
    L.info({ ctx, opts });
    const logPath = Logger.logPath;
    if (!logPath) {
      throw Error("logPath not defined");
    }
    const doc = await workspace.openTextDocument(Uri.file(logPath));
    window.showTextDocument(doc);
    return;
  }
}
